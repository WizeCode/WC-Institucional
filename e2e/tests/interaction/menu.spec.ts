import type { Page } from "@playwright/test"
import { expected } from "../../contract/differences"
import { open } from "../../support/page"
import { expect, test } from "../../support/test"

// The header is the same on every page. An address the new site does not have
// yet answers with its 404 page, and the link must still point to it.

const services = [
    { name: "Website Institucional", path: "/servicos/institucional" },
    { name: "Landing Page", path: "/servicos/landing-page" },
    { name: "Sistemas", path: "/servicos/sistemas" },
    { name: "Automações", path: "/servicos/automacoes" },
]
const links = [
    { name: "A Wize", path: "/sobre" },
    { name: "Cases", path: "/cases" },
    { name: "Trabalhe Conosco", path: "/trabalhe-conosco" },
    { name: "Entre em contato", path: "/contato" },
]

test.describe("menu no desktop", () => {
    const header = (page: Page) => page.getByRole("banner")
    const trigger = (page: Page) =>
        header(page).getByRole("button", { name: "Serviços" })
    const service = (page: Page, name: string) =>
        header(page).getByRole("link", { name })

    for (const { name, path } of links) {
        test(`"${name}" leva a ${path}`, async ({ page }) => {
            await open(page, "/termos-de-uso")
            await header(page).getByRole("link", { name, exact: true }).click()
            await expect(page).toHaveURL(path)
        })
    }

    test("o logo leva ao início", async ({ page }) => {
        await open(page, "/contato")
        await header(page)
            .getByRole("link", { name: /WizeCode/ })
            .click()
        await expect(page).toHaveURL("/")
    })

    test("o submenu de Serviços abre com o mouse e fecha ao sair", async ({
        page,
    }) => {
        await open(page, "/contato")
        await expect(service(page, "Sistemas")).toBeHidden()
        await trigger(page).hover()
        for (const { name, path } of services)
            await expect(service(page, name)).toHaveAttribute("href", path)
        await page.mouse.move(700, 850)
        await expect(service(page, "Sistemas")).toBeHidden()
    })

    test("o submenu abre e fecha pelo teclado", async ({ page }) => {
        await open(page, "/contato")
        await trigger(page).focus()
        await page.keyboard.press("Enter")
        await expect(service(page, "Sistemas")).toBeVisible()
        await page.keyboard.press("Escape")
        await expect(service(page, "Sistemas")).toBeHidden()
        await expect(trigger(page)).toBeFocused()

        await page.keyboard.press("Enter")
        await expect(service(page, "Sistemas")).toBeVisible()
        await page.keyboard.press("Tab")
        await expect(service(page, services[0].name)).toBeFocused()
        await page.keyboard.press("Enter")
        await expect(page).toHaveURL(services[0].path)
    })

    test.describe("em tela de toque", () => {
        test.use({ hasTouch: true })

        test("o submenu abre com um toque", async ({ page }) => {
            await open(page, "/contato")
            await trigger(page).tap()
            await service(page, "Automações").tap()
            await expect(page).toHaveURL("/servicos/automacoes")
        })
    })
})

test.describe("menu no celular", () => {
    test.use({
        viewport: { width: 390, height: 844 },
        hasTouch: true,
        isMobile: true,
    })

    const menu = (page: Page) => page.getByRole("dialog")

    const header = (page: Page) => page.getByRole("banner")

    /** Today an icon without a role or a name; in the new site, a button. */
    function opener(page: Page) {
        const { open: name } = expected("mobileMenuNames")
        return name
            ? header(page).getByRole("button", { name, exact: true })
            : header(page).locator('[aria-haspopup="dialog"]')
    }
    const closer = (page: Page) =>
        menu(page).getByRole("button", {
            name: expected("mobileMenuNames").close,
            exact: true,
        })

    async function openMenu(page: Page) {
        await opener(page).tap()
        await expect(menu(page)).toBeVisible()
    }

    test("abre e fecha", async ({ page }) => {
        await open(page, "/contato")
        await expect(menu(page)).toBeHidden()
        await openMenu(page)
        await closer(page).tap()
        await expect(menu(page)).toBeHidden()

        await openMenu(page)
        await page.keyboard.press("Escape")
        await expect(menu(page)).toBeHidden()
    })

    test("funciona só com o teclado", async ({ page }) => {
        test.skip(
            expected("mobileMenuNames").open === null,
            "No site atual, o menu do celular não abre pelo teclado"
        )
        await open(page, "/contato")
        await header(page)
            .getByRole("button", { name: "Alternar tema" })
            .focus()
        await page.keyboard.press("Tab")
        await expect(opener(page)).toBeFocused()
        await page.keyboard.press("Enter")
        await expect(menu(page)).toBeVisible()

        // Focus goes into the menu and does not leave it.
        const inside = () =>
            menu(page).evaluate((dialog) =>
                dialog.contains(document.activeElement)
            )
        const services = menu(page).getByRole("button", { name: "Serviços" })
        const steps = [
            menu(page).getByRole("link", { name: "Logo WizeCode" }),
            menu(page).getByRole("link", { name: "A Wize" }),
            services,
        ]
        for (const step of steps) {
            await page.keyboard.press("Tab")
            await expect(step).toBeFocused()
        }
        await page.keyboard.press("Enter")
        await page.keyboard.press("Tab")
        await expect(
            menu(page).getByRole("link", { name: "Website Institucional" })
        ).toBeFocused()
        for (let press = 0; press < 10; press++) {
            await page.keyboard.press("Tab")
            expect(await inside()).toBe(true)
        }

        await page.keyboard.press("Escape")
        await expect(menu(page)).toBeHidden()
        await expect(opener(page)).toBeFocused()
    })

    for (const { name, path } of links) {
        test(`"${name}" leva a ${path}`, async ({ page }) => {
            await open(page, "/termos-de-uso")
            await openMenu(page)
            await menu(page).getByRole("link", { name, exact: true }).tap()
            await expect(page).toHaveURL(path)
            await expect(menu(page)).toBeHidden()
        })
    }

    test("o submenu de Serviços abre, fecha e navega", async ({ page }) => {
        await open(page, "/contato")
        await openMenu(page)
        const trigger = menu(page).getByRole("button", { name: "Serviços" })
        const service = menu(page).getByRole("link", { name: "Sistemas" })

        await expect(service).toBeHidden()
        await trigger.tap()
        for (const { name, path } of services)
            await expect(
                menu(page).getByRole("link", { name })
            ).toHaveAttribute("href", path)
        await trigger.tap()
        await expect(service).toBeHidden()

        await trigger.tap()
        await expect(service).toBeVisible()
        // The list still moves while it opens, and the tap would hit its
        // neighbour.
        await menu(page).evaluate((element) =>
            Promise.all(
                element
                    .getAnimations({ subtree: true })
                    .map((animation) => animation.finished)
            )
        )
        await service.tap()
        await expect(page).toHaveURL("/servicos/sistemas")
    })
})
