import type { Page } from "@playwright/test"
import { expected } from "../contract/differences"
import {
    CANONICAL_ORIGIN,
    notFoundPage,
    pages,
    sharing,
    structuredData,
} from "../contract/pages"
import { baseURL } from "../support/env"
import { isProduction } from "../support/submission-guard"
import { expect, test } from "../support/test"

const meta = (page: Page, name: string) =>
    page.locator(`meta[name="${name}"], meta[property="${name}"]`)

/** Directives are a set: order and spacing mean nothing to a crawler. */
const directives = (content: string | null) =>
    (content ?? "").split(",").map((item) => item.trim())

/** Same resource, served by the address under test. */
const local = (url: string) => {
    const { pathname, search } = new URL(url)
    return new URL(pathname + search, baseURL).href
}

const canonical = (path: string) => new URL(path, CANONICAL_ORIGIN).href

for (const contract of pages) {
    test(`${contract.path} tem os metadados de busca`, async ({ page }) => {
        await page.goto(contract.path)

        await expect(page).toHaveTitle(contract.title)
        await expect(meta(page, "description")).toHaveAttribute(
            "content",
            contract.description
        )
        const link = page.locator('link[rel="canonical"]')
        await expect(link).toHaveCount(1)
        expect(new URL((await link.getAttribute("href"))!).href).toBe(
            canonical(contract.path)
        )
        const robots = await meta(page, "robots").getAttribute("content")
        expect(directives(robots).sort()).toEqual(
            contract.indexable ? ["follow", "index"] : ["follow", "noindex"]
        )
        await expect(page.locator("html")).toHaveAttribute("lang", "pt-BR")
    })

    test(`${contract.path} tem os dados estruturados`, async ({ page }) => {
        await page.goto(contract.path)
        const blocks = await page
            .locator('script[type="application/ld+json"]')
            .allTextContents()
        const [company, website, ...others] = blocks.flatMap((block) =>
            JSON.parse(block)
        )
        const [originalCompany, originalWebsite] = structuredData
        const { types, city, areas } = expected("company")
        expect(company).toMatchObject({
            ...originalCompany,
            "@type": types,
            address: { addressLocality: city, addressRegion: "MG" },
            areaServed: areas.map((name) => ({ name })),
        })
        expect(website).toEqual(originalWebsite)

        // What is declared must be what the visitor reads on the page.
        const questions = await page
            .locator("details[name=faq] summary")
            .allInnerTexts()
        const isService = contract.path.startsWith("/servicos/")
        expect(others.map((item) => item["@type"])).toEqual([
            ...(isService ? ["Service"] : []),
            ...(questions.length ? ["FAQPage"] : []),
        ])
        const faq = others.find((item) => item["@type"] === "FAQPage")
        if (faq) {
            const declared: {
                name: string
                acceptedAnswer: { text: string }
            }[] = faq.mainEntity
            expect(declared.map(({ name }) => name)).toEqual(
                questions.map((question) => question.trim())
            )
            const shown = await page
                .locator("details[name=faq] > p")
                .allTextContents()
            expect(
                declared.map(({ acceptedAnswer }) => acceptedAnswer.text)
            ).toEqual(shown.map((answer) => answer.trim()))
        }
        const service = others.find((item) => item["@type"] === "Service")
        if (service) {
            expect(service.url).toBe(canonical(contract.path))
            expect(service.provider["@id"]).toBe(company["@id"])
        }
    })

    test(`${contract.path} tem os dados de compartilhamento`, async ({
        page,
    }) => {
        await page.goto(contract.path)
        const content = {
            "og:type": "website",
            "og:locale": "pt_BR",
            "og:site_name": "WizeCode",
            "og:title": sharing.title,
            "og:description": sharing.description,
            "twitter:card": "summary_large_image",
            "twitter:creator": "@wizecode",
            "twitter:title": sharing.title,
            "twitter:description": sharing.twitterDescription,
        }
        for (const [name, value] of Object.entries(content))
            await expect
                .soft(meta(page, name), name)
                .toHaveAttribute("content", value)

        const url = await meta(page, "og:url").getAttribute("content")
        expect(new URL(url!).href).toBe(canonical("/"))
        for (const name of ["og:image", "twitter:image"]) {
            const image = await meta(page, name).first().getAttribute("content")
            expect(new URL(image!).origin).toBe(CANONICAL_ORIGIN)
        }
    })
}

test("o Google recebe permissão para prévias completas", async ({ page }) => {
    await page.goto("/")
    const content = await meta(page, "googlebot").getAttribute("content")
    expect(directives(content).sort()).toEqual([
        "follow",
        "index",
        "max-image-preview:large",
        "max-snippet:-1",
        "max-video-preview:-1",
    ])
})

test("a página 404 fica fora das buscas", async ({ page }) => {
    await page.goto(notFoundPage.path)
    await expect(page).toHaveTitle(notFoundPage.title)
    const robots = await meta(page, "robots").evaluateAll((elements) =>
        elements.map((element) => (element as HTMLMetaElement).content)
    )
    expect(robots.length).toBeGreaterThan(0)
    for (const content of robots)
        expect(directives(content)).toContain("noindex")
})

test("a imagem de compartilhamento é um PNG de 1200 × 630", async ({
    page,
    request,
}) => {
    await page.goto("/")
    const url = await meta(page, "og:image").getAttribute("content")
    const response = await request.get(local(url!))
    expect(response.status()).toBe(200)
    expect(response.headers()["content-type"]).toContain("image/png")
    const png = await response.body()
    expect([png.readUInt32BE(16), png.readUInt32BE(20)]).toEqual([1200, 630])
    await expect(meta(page, "og:image:width")).toHaveAttribute(
        "content",
        "1200"
    )
    await expect(meta(page, "og:image:height")).toHaveAttribute(
        "content",
        "630"
    )
})

test("robots.txt libera o site e aponta o sitemap", async ({ request }) => {
    const response = await request.get("/robots.txt")
    expect(response.status()).toBe(200)
    const lines = (await response.text())
        .split("\n")
        .map((line) => line.trim().toLowerCase())
        .filter(Boolean)
    expect(lines).toEqual([
        "user-agent: *",
        "allow: /",
        "disallow: /api/",
        `sitemap: ${CANONICAL_ORIGIN}/sitemap.xml`,
    ])
})

test("sitemap.xml lista as páginas esperadas", async ({ request }) => {
    const response = await request.get("/sitemap.xml")
    expect(response.status()).toBe(200)
    expect(response.headers()["content-type"]).toContain("xml")
    const locations = [
        ...(await response.text()).matchAll(/<loc>(.*?)<\/loc>/g),
    ].map(([, location]) => new URL(location).href)
    expect(locations.sort()).toEqual(
        expected("sitemapPaths").map(canonical).sort()
    )
})

for (const path of ["/llms.txt", "/llms-full.txt"])
    test(`${path} apresenta a empresa às IAs`, async ({ request }) => {
        const response = await request.get(path)
        expect(response.status()).toBe(200)
        expect(response.headers()["content-type"]).toMatch(
            /^text\/plain; ?charset=utf-8$/i
        )
        const text = await response.text()
        expect(text).toMatch(/^# WizeCode\n\n> .+\n/)
        for (const fact of ["Ituiutaba", "Triângulo Mineiro", "98439-2633"])
            expect(text).toContain(fact)

        const own = [...text.matchAll(/\]\((https:[^)]+)\)/g)]
            .map(([, url]) => new URL(url))
            .filter(({ origin }) => origin === CANONICAL_ORIGIN)
        expect(own.length).toBeGreaterThan(0)
        for (const { href } of own) {
            const page = await request.get(local(href))
            expect.soft(page.status(), href).toBe(200)
        }
    })

test("o manifesto e os ícones do site carregam", async ({ page, request }) => {
    await page.goto("/")
    const manifest = await request.get(
        local(
            await page
                .locator('link[rel="manifest"]')
                .evaluate((link) => (link as HTMLLinkElement).href)
        )
    )
    expect(await manifest.json()).toMatchObject({
        name: "WizeCode — Tecnologia inteligente",
        short_name: "WizeCode",
        start_url: "/",
        display: "standalone",
        theme_color: "#7849cb",
        background_color: "#0f101f",
        icons: [
            { sizes: "192x192", type: "image/png" },
            { sizes: "512x512", type: "image/png" },
        ],
    })
    const icons: string[] = (await manifest.json()).icons.map(
        (icon: { src: string }) => icon.src
    )
    const links = await page
        .locator('link[rel="icon"], link[rel="apple-touch-icon"]')
        .evaluateAll((elements) =>
            elements.map((element) => (element as HTMLLinkElement).href)
        )
    expect(links.length).toBeGreaterThan(0)
    for (const icon of [...icons, ...links, "/favicon.ico"]) {
        const response = await request.get(local(new URL(icon, baseURL).href))
        expect.soft(response.status(), icon).toBe(200)
    }
})

// `npm run check:production` checks that production does not send the header.
test("o Preview do site novo fica fora das buscas", async ({ request }) => {
    test.skip(isProduction(baseURL), "só o Preview fica fora das buscas")
    for (const path of ["/", "/robots.txt", "/sitemap.xml"]) {
        const response = await request.get(path)
        expect(response.headers()["x-robots-tag"], path).toBe(
            "noindex, nofollow"
        )
    }
})

test("o site novo não carrega PostHog nem Speed Insights", async ({ page }) => {
    const requested: string[] = []
    page.on("request", (request) => requested.push(request.url()))
    await page.goto("/", { waitUntil: "networkidle" })
    expect(
        requested.filter((url) => /posthog|_vercel|speed-insights/i.test(url))
    ).toEqual([])
})
