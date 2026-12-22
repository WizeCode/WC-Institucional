import { expected } from "../contract/differences"
import { requires } from "../contract/migration"
import { notFoundPage, pages } from "../contract/pages"
import { referenceMainText } from "../support/chrome"
import { open, settle } from "../support/page"
import { expect, test } from "../support/test"

/**
 * A screenshot tolerates a few pixels, and a changed word can hide there.
 * Here the text of each page is compared word for word.
 */
for (const contract of [...pages, notFoundPage]) {
    test(`${contract.path} mantém os textos`, async ({ page }, info) => {
        requires(contract.path)
        const provisional = expected("chrome") === "provisional"
        await open(page, contract.path)
        await settle(page, contract)
        const text = await page
            .locator(provisional ? "main" : "body")
            .innerText()
        // Repeated lines come from the looping logo strip.
        const lines = new Set(
            text
                .split("\n")
                .map((line) => line.replace(/\s+/g, " ").trim())
                .filter(Boolean)
        )
        const suffix = contract.legal ? expected("legalSnapshots") : ""
        const name = ["text", `${contract.slug}${suffix}.txt`]
        if (provisional)
            expect([...lines]).toEqual(await referenceMainText(info, name))
        else expect(`${[...lines].join("\n")}\n`).toMatchSnapshot(name)
    })
}
