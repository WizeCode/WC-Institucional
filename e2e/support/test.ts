import { test as base, expect } from "@playwright/test"
import { baseURL, noEmailURL, rejectURL, stubURL } from "./env"
import { submissionBlock } from "./submission-guard"

const TURNSTILE = "https://challenges.cloudflare.com"
const siteOrigins = [baseURL, rejectURL, noEmailURL]
    .filter((url) => url !== undefined)
    .map((url) => new URL(url).origin)
const reachable = [
    ...siteOrigins,
    TURNSTILE,
    ...(stubURL ? [new URL(stubURL).origin] : []),
]

/**
 * Every spec imports `test` from here. The browser only reaches the site, the
 * stub and Turnstile, so no real analytics event leaves a test run. Writes to
 * an address that may not receive submissions are cut at the network, no matter
 * what the spec does.
 */
export const test = base.extend<{ isolation: void }>({
    isolation: [
        async ({ context }, provide) => {
            await context.route(
                (url) =>
                    url.protocol.startsWith("http") &&
                    !reachable.includes(url.origin),
                (route) => route.abort()
            )
            await context.route(
                (url) =>
                    siteOrigins.includes(url.origin) &&
                    submissionBlock(url.href) !== null,
                (route) =>
                    ["GET", "HEAD"].includes(route.request().method())
                        ? route.fallback()
                        : route.abort()
            )
            await provide()
        },
        { auto: true },
    ],
})

export { expect }
