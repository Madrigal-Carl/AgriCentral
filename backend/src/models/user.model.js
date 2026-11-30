import mongoose from "mongoose";

const userSchema = new mongoose.Schema(
    {
        fullname: {
            type: String,
            trim: true,
            minlength: 2,
            maxlength: 100,
        },
        email: {
            type: String,
            required: true,
            unique: true,
            lowercase: true,
            trim: true,
        },
        password: {
            type: String,
            minlength: 6,
            select: false,
        },
        isVerified: {
            type: Boolean,
            default: true,
        },
        // 09XXXXXXXXX (schemas/rules.js phoneRule); older accounts may have none.
        contactNumber: {
            type: String,
            trim: true,
            match: /^09\d{9}$/,
        },
        // Version of the Terms and Conditions the user agreed to (constants/legal.js).
        termsVersion: {
            type: Number,
            default: 0,
        },
        role: {
            type: String,
            enum: ["far", "aew", "coordinator", "governor", "head", "admin"],
            default: "far",
        },
        // Set when the user opens the emailed verification link. null = must verify before signing in;
        // missing (accounts from before email verification existed) counts as verified. No default on purpose.
        emailVerifiedAt: {
            type: Date,
        },
        // sha256 of the pending verification link's token, its expiry, and when it was last sent (resend cooldown).
        emailVerifyTokenHash: { type: String, select: false },
        emailVerifyExpiresAt: { type: Date, select: false },
        emailVerifySentAt: { type: Date, select: false },
        // Archived (soft-deleted) users can't sign in; an admin can restore them.
        deletedAt: {
            type: Date,
            default: null,
        },
        // The association a FAR led when archived, relinked on restore if it's still free.
        previousAssociation: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Association",
            default: null,
        },
    },
    {
        timestamps: true,
    },
);

export default mongoose.model("User", userSchema);