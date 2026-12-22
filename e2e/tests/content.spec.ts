import { differences, expected } from "../contract/differences"
import { requires } from "../contract/migration"
import { notFoundPage, pages } from "../contract/pages"
import { open, restoreConsent, settle } from "../support/page"
import { expect, test } from "../support/test"

function restore(lines: string[], shown: string, original: string) {
    expect(lines).toContain(shown)
    lines[lines.indexOf(shown)] = original
}

/**
 * A screenshot tolerates a few pixels, and a changed word can hide there.
 * Here the text of each page is compared word for word.
 */
for (const contract of [...pages, notFoundPage]) {
    test(`${contract.path} mantém os textos`, async ({ page }) => {
        requires(contract.path)
        await open(page, contract.path)
        await settle(page, contract)
        if (contract.path === "/trabalhe-conosco") await restoreConsent(page)
        const text = await page.locator("body").innerText()
        // Repeated lines come from the looping logo strip.
        const lines = [
            ...new Set(
                text
                    .split("\n")
                    .map((line) => line.replace(/\s+/g, " ").trim())
                    .filter(Boolean)
            ),
        ]
        // The reference is the current site: these lines must have the value
        // expected here, and are then compared as the original ones.
        if (contract.path === "/")
            restore(
                lines,
                expected("stackTitle"),
                differences.stackTitle.current
            )
        if (contract.carousel) {
            const names = expected("carouselNames")
            restore(
                lines,
                names.previous,
                differences.carouselNames.current.previous
            )
            restore(lines, names.next, differences.carouselNames.current.next)
        }
        const suffix = contract.ownText
            ? expected("privacyPolicySnapshots")
            : ""
        expect(`${lines.join("\n")}\n`).toMatchSnapshot([
            "text",
            `${contract.slug}${suffix}.txt`,
        ])
    })
}
