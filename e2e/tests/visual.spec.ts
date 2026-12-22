import { expected } from "../contract/differences"
import { notFoundPage, pages } from "../contract/pages"
import { baseURL } from "../support/env"
import { open, restoreConsent, saveTheme, settle } from "../support/page"
import { isProduction } from "../support/submission-guard"
import { expect, test } from "../support/test"
import { passTurnstile } from "../support/turnstile"

const viewports = {
    desktop: { width: 1440, height: 900 },
    mobile: { width: 390, height: 844 },
}

for (const [device, viewport] of Object.entries(viewports)) {
    for (const theme of ["dark", "light"] as const) {
        test.describe(`${device}, tema ${theme}`, () => {
            test.use({ viewport })

            for (const contract of [...pages, notFoundPage]) {
                test(contract.path, async ({ page }) => {
                    if (isProduction(baseURL)) await passTurnstile(page)
                    await saveTheme(page, theme)
                    await open(page, contract.path)
                    await settle(page, contract)
                    if (contract.path === "/trabalhe-conosco")
                        await restoreConsent(page)
                    // The background particles are random.
                    await page.addStyleTag({
                        content: "canvas { visibility: hidden !important }",
                    })
                    let suffix = ""
                    if (contract.ownText)
                        suffix = expected("privacyPolicySnapshots")
                    else if (contract.path === "/")
                        suffix = expected("homeSnapshots")
                    const name = [
                        device,
                        `${contract.slug}-${theme}${suffix}.png`,
                    ]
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
