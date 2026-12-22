import type { Locator, Page, Request } from "@playwright/test"
import { differences, expected } from "../contract/differences"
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

/**
 * Answers the security check in place of Cloudflare. Production has a real key,
 * which asks an automated browser for a click; its warnings would then be part
 * of the text of the page. The token is false and no server accepts it.
 */
export async function passTurnstile(page: Page) {
    await page.route(
        "https://challenges.cloudflare.com/turnstile/v0/api.js*",
        (route) => {
            const onload = new URL(route.request().url()).searchParams.get(
                "onload"
            )
            return route.fulfill({
                contentType: "text/javascript",
                body: `
                    window.turnstile = {
                        render(container, options) {
                            setTimeout(() => options.callback("teste"))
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
        }
    )
}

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

/**
 * Leaves the page as the visitor sees it once everything has loaded and every
 * entrance animation has ended.
 */
export async function settle(
    page: Page,
    { settledText, submit }: { settledText?: string; submit?: string }
) {
    // The text is in the page from the start, transparent until its turn.
    if (settledText)
        await expect
            .poll(
                () =>
                    page.getByText(settledText).evaluate((element) => {
                        let opacity = 1
                        for (
                            let node: Element | null = element;
                            node;
                            node = node.parentElement
                        )
                            opacity *= Number(getComputedStyle(node).opacity)
                        return opacity
                    }),
                { timeout: 25_000 }
            )
            .toBe(1)
    // The button is only enabled after the security check answers.
    // The form may only load when it is about to be seen.
    if (submit) {
        const button = page.getByRole("button", { name: submit })
        await button.scrollIntoViewIfNeeded()
        await expect(button).toBeEnabled({ timeout: 25_000 })
    }

    // Walk the page so lazy images load, then return to the top.
    await page.evaluate(async () => {
        const frame = () => new Promise((done) => requestAnimationFrame(done))
        for (let y = 0; y < document.body.scrollHeight; y += 400) {
            window.scrollTo(0, y)
            await frame()
            await frame()
        }
        window.scrollTo(0, 0)
        await document.fonts.ready
    })
    // The footer shows the current year; references must survive New Year.
    // The policy only gets its review date on the day it is published (#100).
    await page.evaluate(() => {
        const walker = document.createTreeWalker(
            document.body,
            NodeFilter.SHOW_TEXT
        )
        while (walker.nextNode()) {
            const node = walker.currentNode
            node.nodeValue = node
                .nodeValue!.replace(/© \d{4}/, "© 2026")
                .replace(
                    /Última revisão: .+/,
                    "Última revisão: 1 de janeiro de 2026"
                )
        }
    })
    await expect
        .poll(() =>
            page.evaluate(
                () =>
                    [...document.images].filter(
                        (image) => image.checkVisibility() && !image.complete
                    ).length
            )
        )
        .toBe(0)
}

/**
 * Checks the text of the consent, then shows the old site's: the page can be
 * compared with the references, whose text is shorter.
 */
export async function restoreConsent(page: Page) {
    const { before, after } = expected("consentText")
    const label = page.locator("label[for=consentimento]")
    await expect(label).toHaveText(`${before}política de privacidade${after}`)
    await label.evaluate((element, original) => {
        const link = element.querySelector("a")!
        element.replaceChildren(original.before, link, original.after)
    }, differences.consentText.before)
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
