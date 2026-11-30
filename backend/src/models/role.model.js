import mongoose from "mongoose";

// A role's permission slugs. Seeded from constants/permissions.js, then edited by admins (Roles & Permissions page).
const roleSchema = new mongoose.Schema(
    {
        name: { type: String, required: true },
        slug: { type: String, required: true, unique: true },
        permissions: { type: [String], default: [] },
    },
    { timestamps: true },
);

export default mongoose.model("Role", roleSchema);
