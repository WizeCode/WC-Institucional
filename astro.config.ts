import cloudflare from "@astrojs/cloudflare"
import react from "@astrojs/react"
import { defineConfig, fontProviders } from "astro/config"
import { edgeRules } from "./site/integrations/edge-rules"
import { publishCheck } from "./site/integrations/publish-check"

/** The Astro site lives in `site/` until #99 removes Next. See AGENTS.md. */
export default defineConfig({
    site: "https://www.wizecode.com.br",
    srcDir: "./site",
    output: "static",
    // `cases.html`, not `cases/index.html`: the Worker serves it at `/cases`
    // without redirecting. Must agree with `htmlHandling` in cloudflare.config.ts.
    trailingSlash: "never",
    build: { format: "file" },
    redirects: {
        // Old links to the retired AI chat.
        "/chat": { status: 308, destination: "/contato" },
    },
    // Images are optimized by Sharp during the build, not by the Worker.
    adapter: cloudflare({ imageService: "compile" }),
    // Not used; without this the adapter creates a KV namespace on deploy.
    session: false,
    integrations: [react(), edgeRules(), publishCheck()],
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
