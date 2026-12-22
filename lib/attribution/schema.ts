import { z } from "zod"

// Comes from the address the visitor opened: a strange value is cut, never a
// reason to refuse the Lead.
const utm = z
    .string()
    .catch("")
    .transform((value) => value.slice(0, 200))

/** Apart from `utm.ts`, which every page loads and must not bring zod along. */
export const utmFields = {
    utm_source: utm,
    utm_medium: utm,
    utm_campaign: utm,
}
