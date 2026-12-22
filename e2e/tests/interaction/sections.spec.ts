import type { Page } from "@playwright/test"
import { expected } from "../../contract/differences"
import { requires } from "../../contract/migration"
import { target } from "../../support/env"
import { open, overlaps } from "../../support/page"
import { expect, test } from "../../support/test"

test.describe("carrossel de Cases", () => {
    test.beforeEach(() => requires("/", "carousel"))

    const carousel = (page: Page) =>
        page.locator('[aria-roledescription="carousel"]')
    const previous = (page: Page) =>
        carousel(page).getByRole("button", {
            name: expected("carouselNames").previous,
        })
    const next = (page: Page) =>
        carousel(page).getByRole("button", {
            name: expected("carouselNames").next,
        })
    const slide = (page: Page, name: string) =>
        carousel(page).getByRole("heading", { name })
    const isVisible = (page: Page, name: string) =>
        expect.poll(() => overlaps(slide(page, name), carousel(page)))

    /** It may only become interactive when the visitor gets near it. */
    const reach = async (page: Page) => {
        await open(page, "/")
        await carousel(page).scrollIntoViewIfNeeded()
        await expect(next(page)).toBeEnabled()
    }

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
            await reach(page)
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
        await reach(page)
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

test.describe("seção de Serviços", () => {
    test.beforeEach(() => requires("/"))

    test("a imagem acompanha o Serviço sob o mouse", async ({ page }) => {
        await open(page, "/")
        const main = page.locator("main")
        for (const [path, picture] of [
            ["sistemas", "Sistemas"],
            ["automacoes", "Automações"],
            ["landing-page", "Landing Page"],
            ["institucional", "Website Institucional"],
        ]) {
            await main.locator(`a[href="/servicos/${path}"]`).hover()
            const image = main.getByRole("img", { name: picture, exact: true })
            await expect(image).toBeVisible()
            const state =
                path === "landing-page"
                    ? expected("landingPagePicture")
                    : "carregada"
            await expect
                .poll(() =>
                    image.evaluate((element: HTMLImageElement) =>
                        !element.complete
                            ? "carregando"
                            : element.naturalWidth > 0
                              ? "carregada"
                              : "quebrada"
                    )
                )
                .toBe(state)
        }
    })
})

test.describe("sem JavaScript", () => {
    test.use({ javaScriptEnabled: false })

    test("o conteúdo da home continua legível", async ({ page }) => {
        test.skip(target === "current", "O site atual depende de JavaScript.")
        await page.goto("/")
        for (const text of [
            "Tecnologia inteligente:",
            "projeto publicado e entregue com sucesso!",
            "O que a WizeCode entrega",
            "Wisdom",
            "Beats.byeight",
            "Tecnologias confiáveis",
        ])
            await expect(
                page.locator("main").getByText(text).first()
            ).toBeVisible()
        await page.getByText("Quanto tempo leva para").click()
        await expect(page.getByText("Depende do escopo.")).toBeVisible()
    })
})
