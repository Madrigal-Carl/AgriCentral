import express from "express";
import {
    register,
    login,
    logout,
    getMe,
    forgotPassword,
    verifyOtp,
    resetPassword,
    verifyEmail,
} from "../controllers/auth.controller.js";
import {
    registerSchema,
    loginSchema,
    forgotPasswordSchema,
    verifyOtpSchema,
    resetPasswordSchema,
    verifyEmailSchema,
} from "../schemas/auth.schema.js";
import { authenticated, guestOnly } from "../middlewares/auth.middleware.js";
import { validate } from "../middlewares/validate.js";

const router = express.Router();

router.post("/register", guestOnly, validate({ body: registerSchema }), register);
router.post("/login", guestOnly, validate({ body: loginSchema }), login);
router.post("/logout", authenticated, logout);
router.get("/me", authenticated, getMe);
// No session needed: the link's single-use token is the proof.
router.post("/email/verify", validate({ body: verifyEmailSchema }), verifyEmail);
router.post("/forgot-password", validate({ body: forgotPasswordSchema }), forgotPassword);
router.post("/verify-otp", validate({ body: verifyOtpSchema }), verifyOtp);
router.post("/reset-password", validate({ body: resetPasswordSchema }), resetPassword);

export default router;
