import { appendFile, copyFile, writeFile } from "node:fs/promises"
import type { AstroIntegration } from "astro"
import { siteMetadata } from "../data/site.data"
import { renderSharingImage } from "../lib/sharing-image"

/**
 * Publishes the binary files search engines and social networks ask for at
 * fixed addresses. Pages are prerendered inside `workerd`, which cannot draw
 * the sharing image or read a file, so this runs after the build, in Node.
 * The favicon is not the one in `public/ico/`: browsers ask for this one at
 * `/favicon.ico`.
 */
export function rootFiles(): AstroIntegration {
    return {
        name: "root-files",
        hooks: {
            "astro:build:done": async ({ dir }) => {
                await copyFile(
                    new URL("../assets/favicon.ico", import.meta.url),
                    new URL("favicon.ico", dir)
                )
                const { path } = siteMetadata.sharing.image
                await writeFile(
                    new URL(`.${path}`, dir),
                    await renderSharingImage()
                )
                // No extension to guess the type from: the address is the one
                // already shared.
                await appendFile(
                    new URL("_headers", dir),
                    `\n${path}\n  Content-Type: image/png\n`
                )
                // Cloudflare serves .txt without a charset, and readers may then
                // break the accents.
                await appendFile(
                    new URL("_headers", dir),
                    ["/llms.txt", "/llms-full.txt"]
                        .map(
                            (file) =>
                                `\n${file}\n  Content-Type: text/plain; charset=utf-8\n`
                        )
                        .join("")
                )
            },
        },
    }
}
