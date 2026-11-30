// Shared field rules. frontend/src/schemas/rules.js is an identical copy — change both together.
import { z } from "zod";

// Forms take the 10 digits after +63 (9XXXXXXXXX). Stored as 09XXXXXXXXX, so 09… and +639… still parse.
export const PHONE_MESSAGE = "Enter 10 digits starting with 9";
export const phoneRule = z
    .string(PHONE_MESSAGE)
    .transform((v) => v.replace(/[\s-]+/g, ""))
    .pipe(z.string().regex(/^(?:\+63|0)?9\d{9}$/, PHONE_MESSAGE))
    .transform((v) => `0${v.slice(-10)}`);

// A birth date must be strictly before today in the Philippines (the server runs in UTC).
// Date inputs send "YYYY-MM-DD", which coerces to UTC midnight, so the ISO day is the day picked.
export const BIRTH_DATE_MESSAGE = "Birth date must be before today";
const todayInManila = () => new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Manila" });
/** Yesterday in the Philippines as "YYYY-MM-DD" (a birth-date input's `max`). */
export const latestBirthDate = () => {
    const d = new Date(`${todayInManila()}T00:00:00Z`);
    d.setUTCDate(d.getUTCDate() - 1);
    return d.toISOString().slice(0, 10);
};
export const isPastDay = (value) =>
    value instanceof Date && !Number.isNaN(value.getTime()) && value.toISOString().slice(0, 10) < todayInManila();
