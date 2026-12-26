import type { Page } from "@playwright/test"
import { expected } from "../../contract/differences"
import { baseURL } from "../../support/env"
import { contactForm, openForm } from "../../support/forms"
import {
    expectTheme,
    open,
    reload,
    saveTheme,
    visibleTheme,
} from "../../support/page"
import { isProduction } from "../../support/submission-guard"
import { expect, test } from "../../support/test"
import { passTurnstile } from "../../support/turnstile"

const toggle = (page: Page) =>
    page.getByRole("button", { name: "Alternar tema" })

for (const colorScheme of ["light", "dark"] as const) {
    test(`a primeira visita abre no tema escuro (sistema em ${colorScheme})`, async ({
        page,
    }) => {
        await page.emulateMedia({ colorScheme })
        await page.goto("/termos-de-uso")
        await expectTheme(page, "dark")
    })
}

test("o botão alterna o tema e a escolha é lembrada", async ({ page }) => {
    await open(page, "/contato")
    await expectTheme(page, "dark")
    await toggle(page).click()
    await expectTheme(page, "light")

    await reload(page)
    expect(await visibleTheme(page)).toBe("light")
    await open(page, "/sobre")
    expect(await visibleTheme(page)).toBe("light")

    await toggle(page).click()
    await expectTheme(page, "dark")
    await page.reload()
    expect(await visibleTheme(page)).toBe("dark")
})

test("a tecla D alterna o tema em qualquer página, menos ao digitar", async ({
    page,
}) => {
    await open(page, "/termos-de-uso")
    await page.keyboard.press("d")
    await expectTheme(page, "light")
    await page.keyboard.press("Control+d")
    await expectTheme(page, "light")

    // This page has no form: any field a page may have must be respected.
    await page.locator("main").evaluate((main) => {
        const editable = document.createElement("div")
        editable.contentEditable = "true"
        const fields = ["input", "textarea", "select"].map((tag) =>
            document.createElement(tag)
        )
        main.prepend(...fields, editable)
    })
    for (const field of ["input", "textarea", "select", "[contenteditable]"]) {
        await page.locator("main").locator(field).focus()
        await page.keyboard.press("d")
        expect(await visibleTheme(page)).toBe("light")
    }
})

test("a tecla D não alterna o tema nos campos do contato", async ({ page }) => {
    if (isProduction(baseURL)) await passTurnstile(page)
    await openForm(page, "/contato", contactForm.submit)
    await page.keyboard.press("d")
    await expectTheme(page, "light")
    await page.keyboard.press("d")
    await expectTheme(page, "dark")

    const name = page.getByLabel("Nome completo")
    await name.pressSequentially("Dado")
    await expect(name).toHaveValue("Dado")
    await page.getByLabel("Descrição da demanda").pressSequentially("dd")
    expect(await visibleTheme(page)).toBe("dark")

    const service = page.locator("form").getByLabel("Tipo de serviço")
    const inSelect = expected("themeShortcutInSelect") ? "light" : "dark"
    await service.press("d")
    await expectTheme(page, inSelect)
    await service.press("Enter")
    await expect(page.getByRole("listbox")).toBeVisible()
    await page.keyboard.press("d")
    await expectTheme(page, "dark")
})

for (const theme of ["light", "dark"] as const) {
    test(`o tema ${theme} salvo no site atual vale antes de o conteúdo aparecer`, async ({
        page,
    }) => {
        await saveTheme(page, theme)
        // Today a blank white frame may come before the dark theme. The visitor
        // must never see content in the wrong one.
        await page.addInitScript(() => {
            const changes: { color: string; at: number }[] = []
            Object.assign(window, { __backgrounds: changes })
            const record = () => {
                if (document.body) {
                    const color = getComputedStyle(
                        document.body
                    ).backgroundColor
                    if (changes.at(-1)?.color !== color)
                        changes.push({ color, at: performance.now() })
                }
                requestAnimationFrame(record)
            }
            record()
        })
        await open(page, "/termos-de-uso")
        expect(await visibleTheme(page)).toBe(theme)
        const flashes = await page.evaluate(() => {
            const [paint] = performance.getEntriesByName(
                "first-contentful-paint"
            )
            const { __backgrounds } = window as unknown as {
                __backgrounds: { color: string; at: number }[]
            }
            return __backgrounds.filter(({ at }) => at > paint.startTime)
        })
        expect(flashes).toEqual([])
    })

    test(`o tema ${theme} não depende dos arquivos de JavaScript`, async ({
        page,
    }) => {
        await saveTheme(page, theme)
        await page.route("**/*", (route) =>
            route.request().resourceType() === "script"
                ? route.abort()
                : route.fallback()
        )
        await page.goto("/termos-de-uso")
        expect(await visibleTheme(page)).toBe(theme)
    })
}
