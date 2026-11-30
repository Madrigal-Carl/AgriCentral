import api from "@/api/axios";

/** The current Terms and Conditions and Privacy Policy: { version, updatedAt, terms: [{ heading, paragraphs }], privacy }. */
export const getCurrentLegal = () => api.get("/legal/current").then((r) => r.data.legal);
/** Agree to `version` (signed-in users who haven't agreed to the current terms yet). */
export const acceptTerms = (version) => api.post("/legal/accept", { version }).then((r) => r.data);
