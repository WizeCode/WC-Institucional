import { expected } from "../contract/differences"
import { requires } from "../contract/migration"
import { notFoundPage, pages } from "../contract/pages"
import { screenshotOverReference } from "../support/chrome"
import { open, saveTheme, settle } from "../support/page"
import { expect, test } from "../support/test"

const viewports = {
    desktop: { width: 1440, height: 900 },
    mobile: { width: 390, height: 844 },
}

for (const [device, viewport] of Object.entries(viewports)) {
    for (const theme of ["dark", "light"] as const) {
        test.describe(`${device}, tema ${theme}`, () => {
            test.use({ viewport })

            for (const contract of [...pages, notFoundPage]) {
                test(contract.path, async ({ page }, info) => {
                    requires(contract.path)
                    await saveTheme(page, theme)
                    await open(page, contract.path)
                    await settle(page, contract)
                    // The background particles are random.
                    await page.addStyleTag({
                        content: "canvas { visibility: hidden !important }",
                    })
                    const suffix = contract.legal
                        ? expected("legalSnapshots")
                        : ""
                    const name = [
                        device,
                        `${contract.slug}-${theme}${suffix}.png`,
                    ]
                    if (expected("chrome") === "provisional") {
                        expect(
                            await screenshotOverReference(page, info, name)
                        ).toMatchSnapshot(name, { maxDiffPixelRatio: 0.001 })
                        return
                    }
                    await expect(page).toHaveScreenshot(name, {
                        fullPage: true,
                        animations: "disabled",
                        maxDiffPixelRatio: 0.001,
                        timeout: 20_000,
                    })
                })
            }
        })
    }
}
