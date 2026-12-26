import { NOT_FOUND_PATH, pages } from "../contract/pages"
import { baseURL } from "../support/env"
import { expect, test } from "../support/test"

const PERMANENT = [301, 308]

for (const { path, heading } of pages) {
    test(`${path} abre com o conteúdo principal, mesmo sem JavaScript`, async ({
        browser,
        request,
    }) => {
        const response = await request.get(path, { maxRedirects: 0 })
        expect(response.status()).toBe(200)

        const context = await browser.newContext({
            baseURL,
            javaScriptEnabled: false,
        })
        const page = await context.newPage()
        await page.goto(path)
        await expect(
            page.getByRole("heading", { level: 1, name: heading })
        ).toBeVisible()
        await context.close()
    })
}

for (const { path } of pages.filter(({ path }) => path !== "/")) {
    test(`${path}/ redireciona para o endereço sem barra final`, async ({
        request,
    }) => {
        const response = await request.get(`${path}/`, { maxRedirects: 0 })
        expect(PERMANENT).toContain(response.status())
        const location = new URL(response.headers().location, baseURL)
        expect(location.pathname).toBe(path)
    })
}

test("/chat leva permanentemente para /contato", async ({ request }) => {
    const response = await request.get("/chat", { maxRedirects: 0 })
    expect(PERMANENT).toContain(response.status())
    const location = new URL(response.headers().location, baseURL)
    expect(location.pathname).toBe("/contato")
})

test("/cases leva à seção de Cases da home", async ({ page, request }) => {
    const response = await request.get("/cases", { maxRedirects: 0 })
    // Temporary on purpose: the page may come back.
    expect(response.status()).toBe(307)
    await page.goto("/cases")
    await expect(page).toHaveURL("/#cases")
    await expect(
        page.getByRole("heading", { name: "Nosso Portfólio" })
    ).toBeInViewport()
})

for (const path of [NOT_FOUND_PATH, "/servicos", "/servicos/nao-existe"]) {
    test(`${path} mostra a página 404 do site`, async ({ page }) => {
        const response = await page.goto(path)
        expect(response?.status()).toBe(404)
        await expect(
            page.getByRole("heading", { name: "Página não encontrada" })
        ).toBeVisible()
        await page.getByRole("link", { name: "Voltar para o início" }).click()
        await expect(page).toHaveURL("/")
    })
}

test("os links internos chegam direto ao destino", async ({
    page,
    request,
}) => {
    const links = new Set<string>()
    for (const { path } of pages) {
        await page.goto(path)
        const found = await page
            .getByRole("link", { includeHidden: true })
            .evaluateAll((elements) =>
                elements.map((element) => (element as HTMLAnchorElement).href)
            )
        for (const href of found) {
            const url = new URL(href)
            if (url.origin === new URL(baseURL).origin) links.add(url.pathname)
        }
    }
    expect(links.size).toBeGreaterThan(5)
    for (const path of links) {
        const response = await request.get(path, { maxRedirects: 0 })
        expect.soft(response.status(), path).toBe(200)
    }
})

for (const path of [
    "/",
    "/contato",
    "/termos-de-uso",
    NOT_FOUND_PATH,
    "/images/home/websites.webp",
]) {
    test(`${path} responde com os cabeçalhos de segurança`, async ({
        request,
    }) => {
        const headers = (await request.get(path)).headers()
        expect(headers["x-frame-options"]).toBe("DENY")
        expect(headers["strict-transport-security"]).toBe(
            "max-age=63072000; includeSubDomains"
        )
        expect(headers["cross-origin-opener-policy"]).toBe("same-origin")
    })
}

test("o endereço sem www leva ao principal", async ({ request }) => {
    const { hostname } = new URL(baseURL)
    test.skip(
        hostname !== "www.wizecode.com.br",
        "Só existe em produção: rode com E2E_BASE_URL=https://www.wizecode.com.br"
    )
    const response = await request.get("https://wizecode.com.br/contato", {
        maxRedirects: 0,
    })
    expect([301, 302, 307, 308]).toContain(response.status())
    expect(response.headers().location).toBe(
        "https://www.wizecode.com.br/contato"
    )
})
