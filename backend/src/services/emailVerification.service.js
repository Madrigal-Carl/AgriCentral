import crypto from "node:crypto";
import User from "../models/user.model.js";
import emailQueue from "../queues/email.queue.js";
import { EMAIL_JOBS } from "../queues/email.jobs.js";
import { sealOtp } from "../utils/passwordReset.js";
import { notifyAdminsOfNewFar } from "./notification.service.js";

// Verification links (KapeKonek style): a random token is emailed, only its sha256 is stored, and it is single-use.
const LINK_TTL_MS = 24 * 60 * 60 * 1000;
const RESEND_COOLDOWN_MS = 2 * 60 * 1000;

const sha256 = (token) => crypto.createHash("sha256").update(token).digest("hex");
const clientUrl = () => String(process.env.CLIENT_URL ?? "").split(",")[0].trim().replace(/\/$/, "");
const httpError = (statusCode, message) => Object.assign(new Error(message), { statusCode });

/** null means "must verify"; a missing value (older accounts) counts as verified. */
export const isEmailUnverified = (user) => user?.emailVerifiedAt === null;

/**
 * Email a fresh verification link (older links stop working).
 * `adminCreated`: the account was made by an admin, so the email explains that.
 */
export async function sendVerificationEmail(user, { adminCreated = false } = {}) {
    const token = crypto.randomBytes(32).toString("hex");
    const now = Date.now();
    await User.updateOne(
        { _id: user._id },
        {
            $set: {
                emailVerifyTokenHash: sha256(token),
                emailVerifyExpiresAt: new Date(now + LINK_TTL_MS),
                emailVerifySentAt: new Date(now),
            },
        },
    );
    const link = `${clientUrl()}/verify-email?token=${token}`;
    await emailQueue.add(
        EMAIL_JOBS.VERIFY_EMAIL,
        {
            type: EMAIL_JOBS.VERIFY_EMAIL,
            // The link verifies the account, so it is encrypted while it waits in the queue.
            data: { to: user.email, name: user.fullname, sealedLink: sealOtp(link), adminCreated, expiresInHours: LINK_TTL_MS / 3_600_000 },
        },
        { removeOnComplete: true, removeOnFail: true },
    );
}

/** Send a new link unless one went out in the last couple of minutes (signing in again resends). */
export async function resendVerificationIfDue(user) {
    const { emailVerifySentAt } = (await User.findById(user._id).select("+emailVerifySentAt").lean()) ?? {};
    if (emailVerifySentAt && Date.now() - new Date(emailVerifySentAt).getTime() < RESEND_COOLDOWN_MS) return;
    await sendVerificationEmail(user);
}

/**
 * Use a link's token: mark the email verified. A self-registered FAR is only now announced to admins and
 * told to wait for approval, so admins never review an address nobody owns.
 * @returns {{ pendingApproval: boolean }}
 */
export async function verifyEmailToken(token) {
    const user = await User.findOneAndUpdate(
        { emailVerifyTokenHash: sha256(token), emailVerifyExpiresAt: { $gt: new Date() }, deletedAt: null },
        {
            $set: { emailVerifiedAt: new Date() },
            $unset: { emailVerifyTokenHash: 1, emailVerifyExpiresAt: 1, emailVerifySentAt: 1 },
        },
        { new: true },
    );
    if (!user) {
        throw httpError(400, "This verification link has expired or was already used. Sign in to get a new one.");
    }

    const pendingApproval = user.role === "far" && !user.isVerified;
    if (pendingApproval) {
        await notifyAdminsOfNewFar(user).catch((error) => console.error("New FAR notification failed:", error));
        await emailQueue
            .add(EMAIL_JOBS.ACCOUNT_PENDING, { type: EMAIL_JOBS.ACCOUNT_PENDING, data: { to: user.email, name: user.fullname } })
            .catch((error) => console.error("Welcome email failed to queue:", error));
    }
    return { pendingApproval };
}
