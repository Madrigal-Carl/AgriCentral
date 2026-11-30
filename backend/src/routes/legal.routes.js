import express from "express";
import { z } from "zod";
import { authenticated } from "../middlewares/auth.middleware.js";
import { validate } from "../middlewares/validate.js";
import { acceptTerms, getCurrentLegal } from "../services/legal.service.js";
import { asyncHandler } from "../utils/asyncHandler.js";

const acceptSchema = z.object({ version: z.number("Agree to the current version").int().positive() });

const router = express.Router();

router.get("/current", asyncHandler(async (_req, res) => res.json({ legal: await getCurrentLegal() })));
router.post("/accept", authenticated, validate({ body: acceptSchema }), asyncHandler(async (req, res) => {
    await acceptTerms(req.user._id, req.body.version);
    res.json({ message: "Thanks for agreeing." });
}));

export default router;
