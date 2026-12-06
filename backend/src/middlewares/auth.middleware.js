import jwt from "jsonwebtoken";
import User from "../models/user.model.js";
import Association from "../models/association.model.js";

import { generateAccessToken } from "../utils/generateToken.js";
import { mustAcceptTerms } from "../constants/legal.js";

// Until a user agrees to the current terms, only these calls work (the app shows the terms over the dashboard).
const TERMS_FREE = [/^\/api\/auth\/(me|logout)(\/|\?|$)/, /^\/api\/legal\//];
const termsBlocked = (req, user) =>
  mustAcceptTerms(user) && !TERMS_FREE.some((pattern) => pattern.test(req.originalUrl));
const termsRequired = (res) =>
  res.status(403).json({ code: "TERMS_REQUIRED", message: "Please agree to the current Terms and Conditions first." });

export const authenticated = async (req, res, next) => {
  try {
    const accessToken = req.cookies.accessToken;

    if (accessToken) {
      try {
        const decoded = jwt.verify(accessToken, process.env.JWT_ACCESS_SECRET);
        const user = await User.findById(decoded.userId);

        if (!user || user.deletedAt) {
          return res.status(401).json({ message: "User not found" });
        }

        req.user = user;
        if (termsBlocked(req, user)) return termsRequired(res);
        return next();
      } catch (err) {
        // access token expired
      }
    }

    const refreshToken = req.cookies.refreshToken;

    if (!refreshToken) {
      return res.status(401).json({ message: "Session expired" });
    }

    const payload = jwt.verify(refreshToken, process.env.JWT_REFRESH_SECRET);
    const user = await User.findById(payload.userId);

    if (!user || user.deletedAt) {
      return res.status(401).json({ message: "User not found" });
    }

    const newAccessToken = generateAccessToken(user._id);
    const isProduction = process.env.NODE_ENV === "production";

    res.cookie("accessToken", newAccessToken, {
      httpOnly: true,
      secure: isProduction,
      sameSite: isProduction ? "none" : "lax", // same as sendTokenCookies; "strict" is dropped cross-site
      maxAge: 15 * 60 * 1000,
    });

    req.user = user;
    if (termsBlocked(req, user)) return termsRequired(res);
    next();
  } catch (err) {
    return res.status(401).json({ message: "Session expired" });
  }
};

export const guestOnly = async (req, res, next) => {
  try {
    const accessToken = req.cookies.accessToken;
    const refreshToken = req.cookies.refreshToken;

    let decoded = null;

    if (accessToken) {
      try {
        decoded = jwt.verify(accessToken, process.env.JWT_ACCESS_SECRET);
      } catch (err) {
        // ignore expired/invalid access token
      }
    }

    if (!decoded && refreshToken) {
      try {
        decoded = jwt.verify(refreshToken, process.env.JWT_REFRESH_SECRET);
      } catch (err) {
        // ignore invalid refresh token
      }
    }

    if (decoded) {
      const user = await User.findById(decoded.userId);
      if (user && !user.deletedAt) {
        return res.status(403).json({ message: "You are already logged in" });
      }
    }

    next();
  } catch (err) {
    next();
  }
};

// Admins may act on any user; everyone else may only act on their own
// record (used for profile updates from the Settings page).
export const selfOrAdmin = (req, res, next) => {
  const { role, _id } = req.user || {};

  if (role !== "admin" && String(_id) !== String(req.params.id)) {
    return res.status(403).json({ message: "Forbidden: insufficient permissions" });
  }

  next();
};

// A FAR's association id; a never-matching id when they have none. null for every other role.
const NO_ASSOCIATION = "000000000000000000000000";
export const farAssociationId = async (user) => {
  if (user?.role !== "far") return null;
  const association = await Association.findOne({ user: user._id, deletedAt: null }).select("_id").lean();
  return association ? String(association._id) : NO_ASSOCIATION;
};

const forbid = (res) => res.status(403).json({ message: "You don't have permission to do that." });

/**
 * FAR users may only act on records (`:id`, archived ones included) of their own association.
 * Other roles pass through. Use after `validate({ params })`.
 */
export const farOwns = (Model) => async (req, res, next) => {
  try {
    const own = await farAssociationId(req.user);
    if (own === null) return next();
    const record = await Model.findById(req.params.id).select("association").lean();
    if (!record) return next(); // the handler answers 404
    return String(record.association ?? "") === own ? next() : forbid(res);
  } catch (err) {
    next(err);
  }
};

/** FAR users can't name another association: `:associationId` must be theirs. */
export const farOwnsAssociationParam = async (req, res, next) => {
  try {
    const own = await farAssociationId(req.user);
    return own === null || req.params.associationId === own ? next() : forbid(res);
  } catch (err) {
    next(err);
  }
};

/**
 * FAR users can't create into or move records to another association: a create always gets
 * theirs, and an update that sends associationId gets theirs. Use after `validate({ body })`.
 */
export const pinFarAssociation = async (req, res, next) => {
  try {
    const own = await farAssociationId(req.user);
    if (own === NO_ASSOCIATION) return forbid(res);
    if (own !== null && (req.method === "POST" || req.body?.associationId !== undefined)) {
      req.body = { ...req.body, associationId: own };
    }
    next();
  } catch (err) {
    next(err);
  }
};

export const scopeByAssociationId = async (req, res, next) => {
  try {
    const query = { ...req.query };

    // far users are pinned to their own association and cannot override
    // this via query params, regardless of what they pass in.
    const own = await farAssociationId(req.user);
    if (own !== null) query.associationId = own;
    // Every other role (admin, aew, coordinator, etc.) is left free to pass
    // associationId as an optional filter, or omit it to see everything.

    Object.defineProperty(req, "query", {
      value: query,
      writable: true,
      configurable: true,
      enumerable: true,
    });

    next();
  } catch (err) {
    next(err);
  }
};

// Restricts list visibility for stage-reviewer roles: a coordinator sees
// every request (the coordinator subdoc always exists, set at creation),
// a governor only sees requests that reached the governor stage (never
// livestock ones, since that stage is skipped for those), and head only
// sees requests that reached the head stage. far and admin are never
// stage-scoped — they see every request at every stage. Mirrors
// scopeByAssociationId's pattern of injecting a query param based on the
// authenticated user rather than trusting the client to supply it.
export const scopeByApprovalStage = (req, res, next) => {
  const stageRoles = ["coordinator", "governor", "head"];
  const query = { ...req.query };

  if (stageRoles.includes(req.user?.role)) {
    query.stage = req.user.role;
  } else {
    delete query.stage;
  }

  Object.defineProperty(req, "query", {
    value: query,
    writable: true,
    configurable: true,
    enumerable: true,
  });

  next();
};

// Crop reports use AEW -> Coordinator; other reports keep one reviewer.
// "stage" supports both submitter visibility and the Coordinator queue:
//   far         -> pinned to their own association AND to far-submitted
//                  reports only (an aew report can share that same
//                  association, so association alone can't isolate
//                  far's own report -- the stage="far" filter does that).
//   aew         -> sees every far-submitted report (any association, any
//                  status, reviewable or already decided) plus every
//                  aew-submitted report. No association restriction.
//   coordinator -> sees crop reports already approved by AEW, plus
//                  non-crop reports assigned to Coordinator, across associations.
//
// Note: there is no `association` field on the User model — a far
// user's association has to be looked up from the Association
// collection (Association.user -> User), same as scopeByAssociationId
// above. This must be async for that reason.
export const scopeReportsByRole = async (req, res, next) => {
  try {
    const query = { ...req.query };
    const role = req.user?.role;

    if (role === "far") {
      const association = await Association.findOne({
        user: req.user._id,
        deletedAt: null,
      }).select("_id");

      query.associationId = association
        ? String(association._id)
        : "000000000000000000000000";
      query.stage = "far";
    } else if (role === "aew") {
      delete query.associationId;
      delete query.stage;
    } else if (role === "coordinator") {
      delete query.associationId;
      query.stage = "coordinator";
    } else {
      delete query.associationId;
      delete query.stage;
    }

    Object.defineProperty(req, "query", {
      value: query,
      writable: true,
      configurable: true,
      enumerable: true,
    });

    next();
  } catch (err) {
    next(err);
  }
};
