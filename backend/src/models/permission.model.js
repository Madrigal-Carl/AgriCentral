import mongoose from "mongoose";

// One document per permission slug in constants/permissions.js (kept in sync on every start).
const permissionSchema = new mongoose.Schema(
    {
        name: { type: String, required: true },
        slug: { type: String, required: true, unique: true },
        group: { type: String, required: true },
    },
    { timestamps: true },
);

export default mongoose.model("Permission", permissionSchema);
