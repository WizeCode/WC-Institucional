import type { Page } from "@playwright/test"

export const TURNSTILE_SCRIPT =
    "https://challenges.cloudflare.com/turnstile/v0/api.js*"

/** What the real widget reports to the page, by the name of its option. */
type Report =
    | "callback"
    | "before-interactive-callback"
    | "expired-callback"
    | "error-callback"

/**
 * Puts a widget controlled by the test in place of Cloudflare's. The tokens are
 * false and no server accepts them.
 */
async function replaceWidget(page: Page, onRender: string) {
    await page.route(TURNSTILE_SCRIPT, (route) => {
        const onload = new URL(route.request().url()).searchParams.get("onload")
        return route.fulfill({
            contentType: "text/javascript",
            body: `
                window.turnstile = {
                    render(container, options) {
                        window.reportTurnstile = (name, value) =>
                            options[name](value)
                        ${onRender}
                        return "teste"
                    },
                    ready: (callback) => callback(),
                    execute() {}, remove() {}, reset() {},
                    getResponse: () => "teste",
                    isExpired: () => false,
                }
                window[${JSON.stringify(onload)}]?.()
            `,
        })
    })
}

/**
 * Passes the security check. Production has a real key, which asks an automated
 * browser for a click; its warnings would then be part of the text of the page.
 */
export const passTurnstile = (page: Page) =>
    replaceWidget(page, `setTimeout(() => options.callback("teste"))`)

/** The widget loads and stays silent until `reportTurnstile()`. */
export const holdTurnstile = (page: Page) => replaceWidget(page, "")

export const blockTurnstile = (page: Page) =>
    page.route("https://challenges.cloudflare.com/**", (route) => route.abort())

export async function reportTurnstile(page: Page, name: Report, value = "") {
    await page.waitForFunction(() => "reportTurnstile" in window)
    await page.evaluate(
        ([name, value]) =>
            (
                window as unknown as {
                    reportTurnstile(name: string, value: string): void
                }
            ).reportTurnstile(name, value),
        [name, value]
    )
}
