import cloudflare from "@astrojs/cloudflare"
import react from "@astrojs/react"
import { defineConfig, envField, fontProviders } from "astro/config"
import { edgeRules } from "./site/integrations/edge-rules"
import { publishCheck } from "./site/integrations/publish-check"
import { rootFiles } from "./site/integrations/root-files"

// Production takes its key from the environment of the build. Everything else
// uses the official test key, which goes with the test secret of the Preview.
// https://developers.cloudflare.com/turnstile/troubleshooting/testing/
const isProductionBuild =
    process.argv.includes("build") &&
    process.env.CLOUDFLARE_PREVIEW_BUILD !== "true"

/** The site lives in `site/`. See AGENTS.md. */
export default defineConfig({
    site: "https://www.wizecode.com.br",
    srcDir: "./site",
    output: "static",
    // `contato.html`, not `contato/index.html`: the Worker serves it at `/contato`
    // without redirecting. Must agree with `htmlHandling` in cloudflare.config.ts.
    trailingSlash: "never",
    build: { format: "file" },
    redirects: {
        // Old links to the retired AI chat.
        "/chat": { status: 308, destination: "/contato" },
        // Temporary: the page comes back if there are full Cases to tell.
        "/cases": { status: 307, destination: "/#cases" },
    },
    // For `astro dev` in workerd. Dependencies found only on the first request
    // are bundled again midway, which loads React twice; the CommonJS one the
    // React renderer pulls in fails with "require is not defined".
    vite: {
        ssr: {
            optimizeDeps: {
                include: [
                    "@astrojs/react > @astrojs/internal-helpers > picomatch",
                    "react-icons/fa",
                ],
            },
        },
    },
    // Images are optimized by Sharp during the build, not by the Worker.
    adapter: cloudflare({ imageService: "compile" }),
    // Not used; without this the adapter creates a KV namespace on deploy.
    session: false,
    integrations: [react(), edgeRules(), rootFiles(), publishCheck()],
    env: {
        schema: {
            TURNSTILE_SITE_KEY: envField.string({
                context: "client",
                access: "public",
                default: isProductionBuild ? "" : "1x00000000000000000000AA",
            }),
        },
    },
    fonts: [
        {
            provider: fontProviders.google(),
            name: "Geom",
            cssVariable: "--font-geom",
            weights: ["300 900"],
            styles: ["normal"],
            subsets: ["latin"],
            fallbacks: ["system-ui", "sans-serif"],
        },
    ],
})
