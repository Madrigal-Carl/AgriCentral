import { permissionsFor } from "../services/permission.service.js";

const forbid = (res) => res.status(403).json({ message: "You don't have permission to do that." });

/** Does the user hold every one of these permissions (their role's, from the `roles` collection)? */
export const userCan = async (user, ...slugs) => {
    const held = await permissionsFor(user?.role);
    return slugs.every((slug) => held.includes(slug));
};

const check = (test) => async (req, res, next) => {
    try {
        return test(await permissionsFor(req.user?.role)) ? next() : forbid(res);
    } catch (err) {
        next(err);
    }
};

/** Require every one of these permissions. Use after `authenticated`. */
export const can = (...slugs) => check((held) => slugs.every((slug) => held.includes(slug)));

/** Require at least one of these permissions. */
export const canAny = (...slugs) => check((held) => slugs.some((slug) => held.includes(slug)));
