import { readFile } from "node:fs/promises";
import User from "../models/user.model.js";
import { TERMS_UPDATED_AT, TERMS_VERSION } from "../constants/legal.js";

const LEGAL_DIR = new URL("../legal/", import.meta.url);

/** "## Heading\n\nParagraph…" → [{ heading, paragraphs }]. Comments (the draft note) are dropped. */
export function parseSections(markdown) {
    return markdown
        .replace(/<!--[\s\S]*?-->/g, "")
        .split(/^## /m)
        .map((chunk) => chunk.trim())
        .filter(Boolean)
        .map((chunk) => {
            const [heading, ...rest] = chunk.split("\n");
            return { heading: heading.trim(), paragraphs: rest.join("\n").split(/\n\s*\n/).map((p) => p.trim()).filter(Boolean) };
        });
}

let cached;
/** The current Terms and Conditions and Privacy Policy, read once from src/legal/*.v<TERMS_VERSION>.md. */
export function getCurrentLegal() {
    cached ??= Promise.all(["terms", "privacy"].map((name) => readFile(new URL(`${name}.v${TERMS_VERSION}.md`, LEGAL_DIR), "utf8"))).then(([terms, privacy]) => ({
        version: TERMS_VERSION,
        updatedAt: TERMS_UPDATED_AT,
        terms: parseSections(terms),
        privacy: parseSections(privacy),
    }));
    return cached;
}

/** Store that the user agreed to `version`; refused when the terms changed meanwhile. */
export async function acceptTerms(userId, version) {
    if (version !== TERMS_VERSION) {
        const error = new Error("The terms were updated. Read the new version and agree again.");
        error.statusCode = 409;
        throw error;
    }
    await User.updateOne({ _id: userId }, { $set: { termsVersion: TERMS_VERSION } });
}
