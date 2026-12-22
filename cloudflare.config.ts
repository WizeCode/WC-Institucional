import { defineConfig } from "cf/config"

/**
 * One Worker. Staging is its Preview, built by `npm run site:build:preview`.
 * The CLI refuses to deploy a Preview build to production, and the reverse.
 *
 * A Preview never inherits variables or secrets from production. When this file
 * gets any, return its values by `isPreview`, never the real destinations.
 *
 * Domains stay out of this file on purpose. With them here, every automatic
 * deploy rewrites the domain and replaces an existing DNS record without asking,
 * which also needs a token with access to the zone. Production gets its own
 * in #100.
 */
export default defineConfig({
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
    },
})
