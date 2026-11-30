import bcrypt from "bcrypt";
import User from "../models/user.model.js";
import Association from "../models/association.model.js";
import emailQueue from "../queues/email.queue.js";
import { EMAIL_JOBS } from "../queues/email.jobs.js";
import { notifyAdminsOfNewFar } from "./notification.service.js";
import { isEmailUnverified, sendVerificationEmail } from "./emailVerification.service.js";

const SALT_ROUNDS = 10;

const resolveAssociation = async (role, associationId, userId) => {
    if (role !== "far" || !associationId) {
        return null;
    }

    const association = await Association.findOne({
        _id: associationId,
        deletedAt: null,
    }).select("_id user");

    if (!association) {
        const err = new Error("Association not found");
        err.statusCode = 404;
        throw err;
    }

    if (association.user && String(association.user) !== String(userId ?? "")) {
        const err = new Error("This association is already assigned to another user");
        err.statusCode = 409;
        throw err;
    }

    return associationId;
};

export const createUser = async (data, actorId = null) => {
    const { password, association, ...rest } = data;

    const existing = await User.findOne({ email: rest.email });

    if (existing) {
        throw new Error("A user with this email already exists");
    }

    const hashedPassword = await bcrypt.hash(password, SALT_ROUNDS);
    const role = rest.role ?? "far";
    const resolvedAssociationId = await resolveAssociation(role, association, null);

    // Admin-made accounts verify their email too before the first sign-in.
    const user = await User.create({
        ...rest,
        password: hashedPassword,
        emailVerifiedAt: null,
    });

    if (resolvedAssociationId) {
        await Association.findByIdAndUpdate(resolvedAssociationId, { $set: { user: user._id } });
    }

    await notifyAdminsOfNewFar(user, actorId).catch((error) => console.error("New FAR notification failed:", error));
    await sendVerificationEmail(user, { adminCreated: true })
        .catch((error) => console.error("Verification email failed to queue:", error));

    return user;
};

export const updateUser = async (id, data, actor) => {
    let { password, currentPassword, association, ...rest } = data;

    const isAdmin = actor?.role === "admin";
    const isSelf = String(actor?._id) === String(id);

    // Non-admins may only touch their own record, and only their own
    // non-privileged fields — role, verification, and association are
    // admin-only concerns.
    if (!isAdmin) {
        if (!isSelf) {
            const forbidden = new Error("Forbidden: insufficient permissions");
            forbidden.statusCode = 403;
            throw forbidden;
        }
        delete rest.role;
        delete rest.isVerified;
        association = undefined;
    }

    if (rest.email) {
        const existing = await User.findOne({
            email: rest.email,
            _id: { $ne: id },
        });

        if (existing) {
            throw new Error("A user with this email already exists");
        }
    }

    const existingUser = await User.findById(id).select("role isVerified email fullname emailVerifiedAt");

    if (!existingUser) {
        const notFoundError = new Error("User not found");
        notFoundError.statusCode = 404;
        throw notFoundError;
    }

    const updateData = { ...rest };

    // Approving a FAR is only possible once they've proven the email is theirs.
    if (isAdmin && rest.isVerified === true && !existingUser.isVerified && isEmailUnverified(existingUser)) {
        const unverified = new Error("This user hasn't verified their email yet");
        unverified.statusCode = 400;
        throw unverified;
    }

    // A new email address has to be verified again before the next sign-in.
    const emailChanged = Boolean(rest.email) && rest.email !== existingUser.email;
    if (emailChanged) updateData.emailVerifiedAt = null;

    // Changing your own password needs the current one; an admin resetting someone else's doesn't.
    if (password && isSelf) {
        const { password: storedHash } = await User.findById(id).select("+password").lean();
        if (!currentPassword || !(await bcrypt.compare(currentPassword, storedHash ?? ""))) {
            const wrongPassword = new Error(currentPassword ? "Current password is incorrect" : "Enter your current password");
            wrongPassword.statusCode = 400;
            wrongPassword.field = "currentPassword";
            throw wrongPassword;
        }
    }

    if (password) {
        updateData.password = await bcrypt.hash(password, SALT_ROUNDS);
    }

    const touchesAssociation =
        isAdmin &&
        (Object.prototype.hasOwnProperty.call(data, "association") || rest.role);

    let resolvedAssociationId;
    if (touchesAssociation) {
        const role = rest.role ?? existingUser.role;
        resolvedAssociationId = await resolveAssociation(role, association, id);
    }

    const user = await User.findByIdAndUpdate(
        id,
        { $set: updateData },
        { returnDocument: "after", runValidators: true }
    );

    if (!user) {
        const notFoundError = new Error("User not found");
        notFoundError.statusCode = 404;
        throw notFoundError;
    }

    if (touchesAssociation) {
        await Association.updateMany(
            {
                user: id,
                ...(resolvedAssociationId ? { _id: { $ne: resolvedAssociationId } } : {}),
            },
            { $unset: { user: "" } },
        );

        if (resolvedAssociationId) {
            await Association.findByIdAndUpdate(resolvedAssociationId, { $set: { user: id } });
        }
    }

    if (emailChanged) {
        await sendVerificationEmail(user).catch((error) => console.error("Verification email failed to queue:", error));
    }

    const resolvedRole = rest.role ?? existingUser.role;
    const justVerified =
        isAdmin && data.isVerified === true && existingUser.isVerified !== true;

    if (justVerified && resolvedRole === "far") {
        await emailQueue.add(EMAIL_JOBS.ACCOUNT_APPROVED, {
            type: EMAIL_JOBS.ACCOUNT_APPROVED,
            data: {
                to: user.email,
                name: user.fullname,
            },
        });
    }

    return user;
};

const httpError = (statusCode, message) => Object.assign(new Error(message), { statusCode });

/** Archive (soft delete): the user can't sign in, and a FAR's association is freed for someone else. */
export const deleteUser = async (id, actorId) => {
    if (String(id) === String(actorId)) throw httpError(400, "You can't archive your own account");
    const user = await User.findOne({ _id: id, deletedAt: null });
    if (!user) throw httpError(404, "User not found");

    const association = await Association.findOne({ user: id, deletedAt: null }).select("_id");
    await Association.updateMany({ user: id }, { $unset: { user: "" } });
    user.deletedAt = new Date();
    user.previousAssociation = association?._id ?? null;
    await user.save();
    return user;
};

/** Restore an archived user, relinking a FAR's old association when nobody has taken it since. */
export const restoreUser = async (id) => {
    const user = await User.findOne({ _id: id, deletedAt: { $ne: null } });
    if (!user) throw httpError(404, "Archived user not found");

    if (user.previousAssociation) {
        await Association.updateOne(
            { _id: user.previousAssociation, deletedAt: null, user: null },
            { $set: { user: user._id } },
        );
    }
    user.deletedAt = null;
    user.previousAssociation = null;
    await user.save();
    return user;
};

/** Deny a pending FAR sign-up: removed for good, so they can register again with the same email. */
export const denyUser = async (id, reason) => {
    const user = await User.findOneAndDelete({ _id: id, role: "far", isVerified: false, deletedAt: null });
    if (!user) throw httpError(404, "Pending registration not found");
    await Association.updateMany({ user: id }, { $unset: { user: "" } });
    // Only a verified address hears back; an unverified one may not belong to whoever signed up.
    if (!isEmailUnverified(user)) {
        await emailQueue
            .add(EMAIL_JOBS.ACCOUNT_DENIED, { type: EMAIL_JOBS.ACCOUNT_DENIED, data: { to: user.email, name: user.fullname, reason } })
            .catch((error) => console.error("Denial email failed to queue:", error));
    }
    return user;
};

export const getUsers = async ({ id, role, search, all, page, limit, archived = false }) => {
    const filter = { role: { $ne: "admin" }, deletedAt: archived ? { $ne: null } : null };

    if (id) filter._id = id;
    if (role) filter.role = role;

    if (search) {
        filter.$or = [
            { fullname: new RegExp(escapeRegex(search), "i") },
            { email: new RegExp(escapeRegex(search), "i") },
        ];
    }

    if (all) {
        const users = await User.find(filter).sort({ createdAt: -1 });
        return {
            users: await attachAssociations(users),
            pagination: null,
        };
    }

    const skip = (page - 1) * limit;

    const [users, total] = await Promise.all([
        User.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit),
        User.countDocuments(filter),
    ]);

    return {
        users: await attachAssociations(users),
        pagination: {
            page,
            limit,
            total,
            totalPages: Math.ceil(total / limit) || 1,
        },
    };
};

const attachAssociations = async (users) => {
    const userIds = users.map((u) => u._id);

    const associations = await Association.find({
        user: { $in: userIds },
        deletedAt: null,
    }).select("_id name user");

    const associationByUserId = new Map();
    for (const a of associations) {
        associationByUserId.set(a.user.toString(), a);
    }

    return users.map((u) => {
        const obj = u.toObject();
        const key = obj._id.toString();
        const association = associationByUserId.get(key);
        return {
            ...obj,
            association: association?._id ?? null,
            associationName: association?.name ?? null,
        };
    });
};

function formatUser(u) {
    const obj = u.toObject();
    const { association, ...rest } = obj;
    return {
        ...rest,
        association: association?._id ?? null,
        associationName: association?.name ?? null,
    };
}

function escapeRegex(str) {
    return str.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}