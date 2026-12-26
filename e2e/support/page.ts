import type { Locator, Page, Request } from "@playwright/test"
import { expect } from "./test"

/** How long the site must stay quiet before the page counts as ready. */
const QUIET_MS = 200

/**
 * Runs a navigation and waits until the site's own files have loaded and run,
 * so a click is never lost because the page was not interactive yet. Third
 * parties are ignored: the Turnstile widget may never go quiet.
 */
async function ready(page: Page, navigate: () => Promise<unknown>) {
    const pending = new Set<Request>()
    let lastChange = Date.now()
    const isOwn = (request: Request) =>
        new URL(request.url()).origin === new URL(page.url()).origin
    const started = (request: Request) => {
        // Before the first response the page still has the previous address.
        if (page.url() !== "about:blank" && !isOwn(request)) return
        pending.add(request)
        lastChange = Date.now()
    }
    const ended = (request: Request) => {
        if (pending.delete(request)) lastChange = Date.now()
    }
    page.on("request", started)
    page.on("requestfinished", ended)
    page.on("requestfailed", ended)

    await navigate()
    await expect
        .poll(
            () =>
                ![...pending].some(isOwn) && Date.now() - lastChange > QUIET_MS,
            { intervals: [50], timeout: 20_000 }
        )
        .toBe(true)
    // Let scripts that just arrived finish running.
    await page.evaluate(
        () =>
            new Promise((done) => requestIdleCallback(done, { timeout: 2000 }))
    )

    page.off("request", started)
    page.off("requestfinished", ended)
    page.off("requestfailed", ended)
}

export const open = (page: Page, path: string) =>
    ready(page, () => page.goto(path))

export const reload = (page: Page) => ready(page, () => page.reload())

/** Theme the visitor sees, read from the painted background colour. */
export function visibleTheme(page: Page): Promise<"dark" | "light"> {
    return page.evaluate(() => {
        const canvas = document.createElement("canvas")
        canvas.width = canvas.height = 1
        const context = canvas.getContext("2d")!
        context.fillStyle = getComputedStyle(document.body).backgroundColor
        context.fillRect(0, 0, 1, 1)
        const [red, green, blue] = context.getImageData(0, 0, 1, 1).data
        return (red + green + blue) / 3 < 128 ? "dark" : "light"
    })
}

export async function expectTheme(page: Page, theme: "dark" | "light") {
    await expect.poll(() => visibleTheme(page)).toBe(theme)
}

/** The choice visitors already have saved; the site must honour it. */
export async function saveTheme(page: Page, theme: "dark" | "light") {
    await page.addInitScript(
        (value) => window.localStorage.setItem("theme", value),
        theme
    )
}

/** Whether any part of the element is inside the given container. */
export async function overlaps(element: Locator, container: Locator) {
    const [a, b] = await Promise.all([
        element.boundingBox(),
        container.boundingBox(),
    ])
    if (!a || !b) return false
    return a.x < b.x + b.width && a.x + a.width > b.x
}
