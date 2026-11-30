import { z } from "zod";

// `?archived=true` lists only archived (soft-deleted) records; anything else lists active ones.
export const archivedQuery = z
    .enum(["true", "false"])
    .optional()
    .transform((v) => v === "true");
