import type { Page } from "@playwright/test"
import { requires } from "../../contract/migration"
import { open, overlaps } from "../../support/page"
import { expect, test } from "../../support/test"

test.describe("carrossel de Cases", () => {
    test.beforeEach(() => requires("/", "carousel"))

    const carousel = (page: Page) =>
        page.locator('[aria-roledescription="carousel"]')
    const previous = (page: Page) =>
        carousel(page).getByRole("button", { name: /previous|anterior/i })
    const next = (page: Page) =>
        carousel(page).getByRole("button", { name: /next|próximo/i })
    const slide = (page: Page, name: string) =>
        carousel(page).getByRole("heading", { name })
    const isVisible = (page: Page, name: string) =>
        expect.poll(() => overlaps(slide(page, name), carousel(page)))

    const FIRST = "Propagandista de Primeira"
    const LAST = "Beats.byeight"

    for (const [device, width] of [
        ["desktop", 1440],
        ["celular", 390],
    ] as const) {
        test(`os botões percorrem todos os cases (${device})`, async ({
            page,
        }) => {
            await page.setViewportSize({ width, height: 900 })
            await open(page, "/")
            await expect(previous(page)).toBeDisabled()
            await isVisible(page, FIRST).toBe(true)
            await isVisible(page, LAST).toBe(false)

            for (let step = 0; step < 6; step++) {
                if (await next(page).isDisabled()) break
                await next(page).click()
                await expect(previous(page)).toBeEnabled()
            }
            await expect(next(page)).toBeDisabled()
            await isVisible(page, LAST).toBe(true)
            await isVisible(page, FIRST).toBe(false)

            await previous(page).click()
            await expect(next(page)).toBeEnabled()
        })
    }

    test("as setas do teclado percorrem os cases", async ({ page }) => {
        await open(page, "/")
        await next(page).focus()
        await page.keyboard.press("ArrowRight")
        await expect(previous(page)).toBeEnabled()
        await isVisible(page, FIRST).toBe(false)
        await page.keyboard.press("ArrowLeft")
        await expect(previous(page)).toBeDisabled()
        await isVisible(page, FIRST).toBe(true)
    })
})

test.describe("perguntas frequentes", () => {
    test.beforeEach(() => requires("/", "faq"))

    const first = {
        question: "Quanto tempo leva para desenvolver um projeto?",
        answer: "Depende do escopo.",
    }
    const second = {
        question: "Qual é o investimento para contratar a WizeCode?",
        answer: "Cada projeto é único",
    }

    test("abrem uma por vez e fecham com novo clique", async ({ page }) => {
        await open(page, "/")
        await expect(page.getByText(first.answer)).toBeHidden()

        await page.getByText(first.question).click()
        await expect(page.getByText(first.answer)).toBeVisible()

        await page.getByText(second.question).click()
        await expect(page.getByText(second.answer)).toBeVisible()
        await expect(page.getByText(first.answer)).toBeHidden()

        await page.getByText(second.question).click()
        await expect(page.getByText(second.answer)).toBeHidden()
    })

    test("abrem e fecham pelo teclado", async ({ page }) => {
        await open(page, "/")
        await page.getByText(first.question).click()
        await expect(page.getByText(first.answer)).toBeVisible()
        await page.keyboard.press("Enter")
        await expect(page.getByText(first.answer)).toBeHidden()
        await page.keyboard.press("Space")
        await expect(page.getByText(first.answer)).toBeVisible()
    })
})
