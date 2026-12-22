import type { Page, TestInfo } from "@playwright/test"
import { readFile } from "node:fs/promises"
import sharp from "sharp"

/**
 * Comparison while the header and footer of the new site are provisional (see
 * `chrome` in contract/differences.ts). The references are never rewritten:
 * only the part around `<main>` is left out. #91 deletes this file.
 */

/** Last line of the current header and first line of the current footer. */
const LAST_HEADER_LINE = "Alternar tema"
const FIRST_FOOTER_LINE = "contato@wizecode.com.br"

/** Text of `<main>` in the reference, taken from between header and footer. */
export async function referenceMainText(info: TestInfo, name: string[]) {
    const lines = (await readFile(info.snapshotPath(...name), "utf8")).split(
        "\n"
    )
    return lines.slice(
        lines.indexOf(LAST_HEADER_LINE) + 1,
        lines.lastIndexOf(FIRST_FOOTER_LINE)
    )
}

/**
 * Reference image with its `<main>` replaced by the one on the page, at the
 * position where the page shows it. A change in size or position still fails.
 */
export async function screenshotOverReference(
    page: Page,
    info: TestInfo,
    name: string[]
) {
    const reference = sharp(await readFile(info.snapshotPath(...name)))
    const { width, height } = await reference.metadata()
    const box = await page
        .locator("main")
        .evaluate((main) => main.getBoundingClientRect().toJSON())
    const area = {
        left: Math.round(box.left),
        top: Math.round(box.top),
        width: Math.round(box.width),
        height: Math.round(box.height),
    }
    if (area.width > width || area.top + area.height > height)
        throw new Error("O conteúdo principal é maior que o da referência")
    const shot = await page.screenshot({
        fullPage: true,
        animations: "disabled",
    })
    const main = await sharp(shot).extract(area).png().toBuffer()
    return reference
        .composite([{ input: main, left: area.left, top: area.top }])
        .png()
        .toBuffer()
}
