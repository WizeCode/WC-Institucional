import type { AstroIntegration } from "astro"
import { content as privacyPolicy } from "../data/privacy-policy.data"

/**
 * Stops the production build while the privacy policy has no valid review date,
 * or without the Turnstile key: the forms would be published unable to send.
 *
 * GitHub Actions also builds for production, but only to test: publishing is
 * done by Workers Builds, where this check applies.
 */
export function publishCheck(): AstroIntegration {
    return {
        name: "publish-check",
        hooks: {
            "astro:build:start": () => {
                const { CLOUDFLARE_PREVIEW_BUILD, GITHUB_ACTIONS } = process.env
                if (CLOUDFLARE_PREVIEW_BUILD === "true" || GITHUB_ACTIONS)
                    return
                if (!isDate(privacyPolicy.review.date))
                    throw new Error(
                        "Falta a data da última revisão da política de privacidade. Preencha `review.date` em site/data/privacy-policy.data.ts, no formato AAAA-MM-DD."
                    )
                if (!process.env.TURNSTILE_SITE_KEY)
                    throw new Error(
                        "Falta a variável de build TURNSTILE_SITE_KEY, a chave pública do Turnstile de produção. Ver docs/FORMS.md."
                    )
            },
        },
    }
}

/** A real calendar day: `2027-02-30` is refused. */
function isDate(value: string | null) {
    if (!value || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false
    const date = new Date(`${value}T00:00:00Z`)
    return !Number.isNaN(+date) && date.toISOString().startsWith(value)
}
