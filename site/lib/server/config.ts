import { env } from "cloudflare:workers"
import { createEmailSender, type EmailBinding } from "@/lib/email"
import type { Destinations } from "@/lib/delivery"

/** Declared in `cloudflare.config.ts`. Anything may be missing at runtime. */
interface FormsEnv {
    SITE_ENVIRONMENT?: string
    N8N_WEBHOOK_URL?: string
    N8N_WEBHOOK_SECRET?: string
    TURNSTILE_SECRET_KEY?: string
    BACKUP_EMAIL_FROM?: string
    BACKUP_EMAIL_TO?: string
    EMAIL?: EmailBinding
}

const bindings = env as unknown as FormsEnv

/** Anything that is not declared as production is treated as a Preview. */
export const isPreview = bindings.SITE_ENVIRONMENT !== "production"

/** Codes only: never pass visitor data, addresses or secrets. */
export function log(event: string, details: Record<string, string> = {}) {
    console.error(JSON.stringify({ event, ...details }))
}

/**
 * Everything a form needs to be delivered, or `null` when something is missing
 * or the webhook belongs to the other environment. The caller then refuses the
 * submission: nothing is sent to a half-configured destination.
 */
export function readFormsConfig(): {
    turnstileSecret: string
    destinations: Destinations
} | null {
    const {
        N8N_WEBHOOK_URL: url,
        N8N_WEBHOOK_SECRET: secret,
        TURNSTILE_SECRET_KEY: turnstileSecret,
        BACKUP_EMAIL_FROM: from,
        BACKUP_EMAIL_TO: to,
        EMAIL: binding,
    } = bindings
    if (!url || !secret || !turnstileSecret || !from || !to || !binding) {
        const missing = Object.entries({
            N8N_WEBHOOK_URL: url,
            N8N_WEBHOOK_SECRET: secret,
            TURNSTILE_SECRET_KEY: turnstileSecret,
            BACKUP_EMAIL_FROM: from,
            BACKUP_EMAIL_TO: to,
            EMAIL: binding,
        })
            .filter(([, value]) => !value)
            .map(([name]) => name)
        log("config_missing", { names: missing.join(",") })
        return null
    }
    // The staging flow has "staging" in its address. This refuses the real one
    // in a Preview and, in production, the one that discards what it receives.
    if (url.includes("staging") !== isPreview) {
        log("config_wrong_environment", { names: "N8N_WEBHOOK_URL" })
        return null
    }
    const name = isPreview ? "Site WizeCode (staging)" : "Site WizeCode"
    return {
        turnstileSecret,
        destinations: {
            webhook: { url, secret },
            email: createEmailSender(binding, {
                from: { email: from, name },
                to,
            }),
            log,
        },
    }
}
