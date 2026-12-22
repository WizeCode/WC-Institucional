import { appendFile } from "node:fs/promises"
import type { AstroIntegration } from "astro"

const SECURITY_HEADERS = {
    "X-Frame-Options": "DENY",
    "Strict-Transport-Security": "max-age=63072000; includeSubDomains",
    "Cross-Origin-Opener-Policy": "same-origin",
}

/**
 * Writes the `_headers` and `_redirects` files the Worker applies to static
 * files. They are not in `public/` because Next would serve them as pages, and
 * because the rules depend on the environment and on the pages built.
 *
 * `_headers` does not reach responses produced by code: a route rendered on
 * demand must set these headers itself.
 */
export function edgeRules(): AstroIntegration {
    let isProduction = false

    return {
        name: "edge-rules",
        hooks: {
            "astro:config:setup": ({ updateConfig }) => {
                updateConfig({
                    vite: {
                        plugins: [
                            {
                                name: "edge-rules:mode",
                                // Only Vite knows the `--mode` of the build.
                                configResolved: ({ mode }) => {
                                    isProduction = mode === "production"
                                },
                            },
                        ],
                    },
                })
            },
            "astro:build:done": async ({ dir, pages }) => {
                const headers = {
                    ...SECURITY_HEADERS,
                    // Only production may be indexed.
                    ...(isProduction
                        ? {}
                        : { "X-Robots-Tag": "noindex, nofollow" }),
                }
                const lines = Object.entries(headers).map(
                    ([name, value]) => `  ${name}: ${value}`
                )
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
