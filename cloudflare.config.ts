import { defineConfig } from "cf/config"

/**
 * One Worker per environment, chosen by `astro build --mode <mode>`.
 *
 * Domains stay out of this file on purpose. With them here, every deploy from CI
 * rewrites the domain and replaces an existing DNS record without asking, which
 * also needs a token with access to the zone. The address of staging is already
 * connected to its Worker; production gets its own in #100.
 */
export default defineConfig(({ mode }) => {
    const isProduction = mode === "production"

    return {
        worker: {
            name: isProduction ? "wizecode-site" : "wizecode-site-staging",
            compatibilityDate: "2026-12-17",
            // No public copies of the site outside its own address.
            workersDev: false,
            previewUrls: false,
            assets: {
                htmlHandling: "drop-trailing-slash",
                notFoundHandling: "404-page",
            },
        },
    }
})
