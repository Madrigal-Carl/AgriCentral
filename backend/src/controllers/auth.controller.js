import {
  registerUser,
  loginUser,
  logoutUser,
  requestPasswordReset,
  verifyPasswordResetOtp,
  resetPasswordWithToken,
} from "../services/auth.service.js";
import { sendTokenCookies } from "../utils/sendTokenCookies.js";
import { clearTokenCookies } from "../utils/clearTokenCookies.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import Association from "../models/association.model.js";
import { permissionsFor } from "../services/permission.service.js";
import { mustAcceptTerms } from "../constants/legal.js";
import { verifyEmailToken } from "../services/emailVerification.service.js";

export const register = asyncHandler(async (req, res) => {
  await registerUser(req.body);

  return res.status(201).json({
    message: "Account created. Check your email for the verification link.",
  });
});

// The emailed link opens the frontend's /verify-email page, which posts the token here.
export const verifyEmail = asyncHandler(async (req, res) => {
  const { pendingApproval } = await verifyEmailToken(req.body.token);
  return res.json({ message: "Email verified", pendingApproval });
});

export const login = asyncHandler(async (req, res) => {
  const { accessToken, refreshToken, rememberMe, user } = await loginUser(req.body);

  sendTokenCookies({
    res,
    accessToken,
    refreshToken,
    rememberMe,
  });

  return res.json({
    message: "Login successful",
    user: {
      id: user._id,
      email: user.email,
      role: user.role,
    },
  });
});

export const logout = asyncHandler(async (req, res) => {
  await logoutUser();

  clearTokenCookies(res);

  return res.json({
    message: "Logged out successfully",
  });
});

// The session: the user, the permission slugs their role holds (frontend `useCan`), and
// a FAR's association (avatar label, locked farm municipality).
export const getMe = asyncHandler(async (req, res) => {
  const association = req.user.role === "far"
    ? await Association.findOne({ user: req.user._id, deletedAt: null })
      .select("name municipality")
      .populate("municipality", "name")
      .lean()
    : null;

  return res.json({
    user: req.user,
    permissions: await permissionsFor(req.user.role),
    association,
    mustAcceptTerms: mustAcceptTerms(req.user),
  });
});

export const forgotPassword = asyncHandler(async (req, res) => {
  const { message } = await requestPasswordReset(req.body);

  return res.status(200).json({ message });
});

export const verifyOtp = asyncHandler(async (req, res) => {
  const { resetToken, expiresInSeconds } = await verifyPasswordResetOtp(req.body);

  return res.json({
    message: "Code verified",
    resetToken,
    expiresInSeconds,
  });
});

export const resetPassword = asyncHandler(async (req, res) => {
  const { message } = await resetPasswordWithToken(req.body);

  return res.json({ message });
});
