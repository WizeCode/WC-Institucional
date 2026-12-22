import { appendFile } from "node:fs/promises"
import type { AstroIntegration } from "astro"
import { securityHeaders } from "../lib/security-headers"

/**
 * Writes the `_headers` and `_redirects` files the Worker applies to static
 * files. They are not in `public/` because Next would serve them as pages, and
 * because the rules depend on the environment and on the pages built.
 *
 * `_headers` does not reach responses produced by code: a route rendered on
 * demand must set these headers itself, with `securityHeaders()`.
 */
export function edgeRules(): AstroIntegration {
    // Set by `cf` and by `site:build:preview`; the CLI reads the same variable to
    // decide whether the build may go to production.
    const isPreview = process.env.CLOUDFLARE_PREVIEW_BUILD === "true"

    return {
        name: "edge-rules",
        hooks: {
            "astro:build:done": async ({ dir, pages }) => {
                const lines = Object.entries(
                    securityHeaders({ isPreview })
                ).map(([name, value]) => `  ${name}: ${value}`)
                await appendFile(
                    new URL("_headers", dir),
                    `\n/*\n${lines.join("\n")}\n`
                )

                // The Worker drops the slash with a temporary 307; search
                // engines need the permanent redirect the site always had.
                const paths = [
                    "/chat",
                    ...pages
                        .map(({ pathname }) => `/${pathname}`)
                        .filter((path) => path !== "/" && path !== "/404"),
                ]
                const redirects = paths.map((path) => `${path}/ ${path} 308`)
                await appendFile(
                    new URL("_redirects", dir),
                    `\n${redirects.join("\n")}\n`
                )
            },
        },
    }
}
