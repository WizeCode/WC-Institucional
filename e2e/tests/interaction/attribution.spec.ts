import type { Page } from "@playwright/test"
import { open } from "../../support/page"
import { expect, test } from "../../support/test"

/**
 * Record the forms send along. It is a contract between the pages and the
 * forms, and the forms specs check that it reaches the destination.
 */
const saved = (page: Page) =>
    page.evaluate(() => {
        const record = sessionStorage.getItem("wc_utm_attribution")
        return record && JSON.parse(record)
    })

test("a primeira UTM da sessão é guardada e preservada entre páginas", async ({
    page,
}) => {
    await open(page, "/termos-de-uso")
    expect(await saved(page)).toBeNull()

    const first = {
        utm_source: "primeira",
        utm_medium: "meio",
        utm_campaign: "campanha",
    }
    await open(page, `/termos-de-uso?${new URLSearchParams(first)}`)
    expect(await saved(page)).toEqual(first)

    await page
        .getByRole("banner")
        .getByRole("link", { name: "Trabalhe Conosco" })
        .click()
    await expect(page).toHaveURL("/trabalhe-conosco")
    expect(await saved(page)).toEqual(first)

    await open(page, "/termos-de-uso?utm_source=segunda&utm_medium=outro")
    expect(await saved(page)).toEqual(first)
})

test("uma UTM incompleta guarda os campos que faltam vazios", async ({
    page,
}) => {
    await open(page, "/termos-de-uso?utm_source=origem")
    expect(await saved(page)).toEqual({
        utm_source: "origem",
        utm_medium: "",
        utm_campaign: "",
    })
})
