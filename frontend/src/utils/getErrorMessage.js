// Validation errors arrive as { message, errors: { "field.path": "message" } } (backend middlewares/validate.js).
export function getErrorMessage(error, fallback = "Something went wrong") {
  const errors = error.response?.data?.errors;
  const first = errors && Object.values(errors)[0];

  return first || error.response?.data?.message || fallback;
}

/** Puts each server field error on its react-hook-form field; returns true when any were set. */
export function applyServerErrors(error, setError) {
  const errors = error.response?.data?.errors;
  if (!errors || typeof errors !== "object") return false;
  for (const [field, message] of Object.entries(errors)) setError(field, { type: "server", message });
  return Object.keys(errors).length > 0;
}
