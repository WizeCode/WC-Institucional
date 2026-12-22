import { NO_EMAIL_URL, REJECT_URL, SITE_URL, STUB_URL } from "../site/ports.mjs"

export type Target = "current" | "new"

function readTarget(): Target {
    const value = process.env.E2E_TARGET ?? "current"
    if (value !== "current" && value !== "new")
        throw new Error(`E2E_TARGET inválido: "${value}" (use current ou new)`)
    return value
}

/** Which side of the migration is under test; see contract/differences.ts. */
export const target = readTarget()

export const baseURL = process.env.E2E_BASE_URL ?? SITE_URL
const isOwnSite = new URL(baseURL).origin === SITE_URL

/** Same site with a Turnstile secret that always fails. */
export const rejectURL =
    process.env.E2E_REJECT_URL ?? (isOwnSite ? REJECT_URL : undefined)

/** Same new site, unable to send the backup e-mail. */
export const noEmailURL =
    target === "new" && isOwnSite ? NO_EMAIL_URL : undefined

/** Control address of the simulated n8n/backup used by the site under test. */
export const stubURL =
    process.env.E2E_STUB_URL ?? (isOwnSite ? STUB_URL : undefined)
