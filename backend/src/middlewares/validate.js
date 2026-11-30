/**
 * Validate and replace req.body / req.params / req.query with Zod-parsed data.
 * Errors answer 400 with `errors: { "field.path": "message" }` (first message per field).
 * @param {{ body?: import('zod').ZodType, params?: import('zod').ZodType, query?: import('zod').ZodType }} schemas
 */
export const validate = (schemas) => (req, res, next) => {
    const errors = {};
    const parsed = {};
    for (const part of ["params", "query", "body"]) {
        if (!schemas[part]) continue;
        const result = schemas[part].safeParse(req[part] ?? {});
        if (result.success) parsed[part] = result.data;
        else for (const issue of result.error.issues) errors[issue.path.join(".") || "root"] ??= issue.message;
    }
    if (Object.keys(errors).length) {
        return res.status(400).json({ message: Object.values(errors)[0], errors });
    }
    // Express 5 makes req.query (and req.params) getters, so redefine them.
    for (const part of Object.keys(parsed)) {
        Object.defineProperty(req, part, { value: parsed[part], writable: true, configurable: true, enumerable: true });
    }
    next();
};
