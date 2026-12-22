import { bindings, defineConfig } from "cf/config"

// The sender is a subdomain of its own: the mail records of the main domain
// belong to Titan and are never touched.
const BACKUP_EMAIL_FROM = "site@envios.wizecode.com.br"
const BACKUP_EMAIL_TO = "contato@wizecode.com.br"

/**
 * One Worker. Staging is its Preview, built by `npm run build:preview`.
 * The CLI refuses to deploy a Preview build to production, and the reverse.
 *
 * A Preview never inherits variables or secrets from production: each one has
 * its own values for the secrets below, set outside this file. When this file
 * gets values that differ, return them by `isPreview`, never the real
 * destinations in a Preview. See docs/FORMS.md.
 *
 * Domains stay out of this file on purpose. With them here, every automatic
 * deploy rewrites the domain and replaces an existing DNS record without asking,
 * which also needs a token with access to the zone. Production will answer
 * through a route on `www`, created in the dashboard and declared here only
 * after the cutover: declaring it earlier would switch `www` on the next
 * deploy. See docs/CUTOVER.md.
 */
export default defineConfig(({ isPreview, mode }) => ({
    worker: {
        name: "wizecode-institucional",
        compatibilityDate: "2026-12-17",
        // No public copies in workers.dev. Previews answer in subdomains of
        // `site.wizecode.com.br`, connected to this Worker outside this file.
        workersDev: false,
        previewUrls: false,
        assets: {
            htmlHandling: "drop-trailing-slash",
            notFoundHandling: "404-page",
        },
        env: {
            // Decides which webhook is acceptable: `astro dev` counts as Preview.
            SITE_ENVIRONMENT: bindings.text(
                isPreview || mode === "development" ? "preview" : "production"
            ),
            N8N_WEBHOOK_URL: bindings.secret(),
            N8N_WEBHOOK_SECRET: bindings.secret(),
            TURNSTILE_SECRET_KEY: bindings.secret(),
            BACKUP_EMAIL_FROM: bindings.text(BACKUP_EMAIL_FROM),
            BACKUP_EMAIL_TO: bindings.text(BACKUP_EMAIL_TO),
            EMAIL: bindings.sendEmail({
                destinationAddress: BACKUP_EMAIL_TO,
                allowedSenderAddresses: [BACKUP_EMAIL_FROM],
            }),
        },
        // The forms log codes when a delivery fails. Invocation logs stay off:
        // they keep the address and the headers of every visitor.
        observability: {
            logs: { enabled: true, invocationLogs: false },
        },
    },
}))
