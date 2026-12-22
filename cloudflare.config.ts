import { defineConfig } from "cf/config"

/**
 * One Worker per environment, chosen by `astro build --mode <mode>`.
 * Production has no address yet: the domain is connected in #100.
 */
export default defineConfig(({ mode }) => {
    const isProduction = mode === "production"

    return {
        worker: {
            name: isProduction ? "wizecode-site" : "wizecode-site-staging",
            compatibilityDate: "2026-12-17",
            domains: isProduction ? [] : ["staging.wizecode.com.br"],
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
