import { expected } from "../../contract/differences"
import { requires } from "../../contract/migration"
import {
    backups,
    deliveries,
    noEmailURL,
    rejectURL,
    requireSubmission,
    setScenario,
    uniqueEmail,
    type Scenario,
} from "../../support/destinations"
import {
    contactForm,
    expectContactValues,
    FAILURE,
    field,
    fillContact,
    fillContactText,
    lead,
    openForm,
    submitButton,
    waitUntilReady,
    type Lead,
} from "../../support/forms"
import { target } from "../../support/env"
import { open } from "../../support/page"
import { expect, test } from "../../support/test"

const { submit, success } = contactForm
const WEBHOOK = "/contato"

/** Fields n8n must receive: these and no others. */
const payload = (data: Lead, utm = { source: "", medium: "", campaign: "" }) =>
    expected("contactUtm")
        ? {
              ...data,
              utm_source: utm.source,
              utm_medium: utm.medium,
              utm_campaign: utm.campaign,
          }
        : data

test.describe("validação do contato", () => {
    test.beforeEach(({ baseURL }) => requireSubmission(baseURL))

    test("mostra o erro de cada campo e não envia", async ({ page }) => {
        await openForm(page, "/contato", submit)
        await submitButton(page, submit).click()
        for (const message of [
            "Nome deve ter pelo menos 2 caracteres",
            "E-mail inválido",
            "Telefone inválido",
            "Descreva sua demanda com pelo menos 20 caracteres",
        ])
            await expect(page.getByText(message)).toBeVisible()
        await expect(field(page, "Tipo de serviço")).toHaveAttribute(
            "aria-invalid",
            "true"
        )
        await expect(page.getByText(success)).toBeHidden()
    })

    for (const { name, change, message } of [
        {
            name: "telefone com letras",
            change: { telefone: "telefone 1234" },
            message: "Telefone inválido",
        },
        {
            name: "nome longo demais",
            change: { nome: "a".repeat(101) },
            message: "Nome muito longo",
        },
        {
            name: "empresa longa demais",
            change: { empresa: "a".repeat(101) },
            message: "Nome da empresa muito longo",
        },
        {
            name: "descrição longa demais",
            change: { descricao: "a".repeat(1001) },
            message: "Descrição muito longa (máximo 1000 caracteres)",
        },
    ]) {
        test(`recusa ${name} e aceita depois da correção`, async ({ page }) => {
            const data = lead(uniqueEmail())
            await openForm(page, "/contato", submit)
            await fillContact(page, { ...data, ...change })
            await submitButton(page, submit).click()
            await expect(page.getByText(message)).toBeVisible()
            expect(await deliveries(data.email, WEBHOOK)).toHaveLength(0)

            await fillContact(page, data)
            await expect(page.getByText(message)).toBeHidden()
            await submitButton(page, submit).click()
            await expect(page.getByText(success)).toBeVisible()
            expect(await deliveries(data.email, WEBHOOK)).toHaveLength(1)
        })
    }
})

test.describe("envio do contato", () => {
    test.beforeEach(({ baseURL }) => requireSubmission(baseURL))

    async function send(
        page: Parameters<typeof openForm>[0],
        data: Lead,
        path = "/contato"
    ) {
        await openForm(page, path, submit)
        await fillContact(page, data)
        await submitButton(page, submit).click()
    }

    test("entrega ao n8n exatamente os campos preenchidos", async ({
        page,
    }) => {
        const data = lead(uniqueEmail())
        await send(page, data)
        await expect(page.getByText(success)).toBeVisible()

        const received = await deliveries(data.email, WEBHOOK)
        expect(received).toHaveLength(1)
        expect(received[0].contentType).toContain("application/json")
        expect(received[0].fields).toEqual(payload(data))
        expect(await backups(data.email)).toHaveLength(0)
    })

    test("o formulário da home entrega como o da página", async ({ page }) => {
        const data = lead(uniqueEmail())
        await send(page, data, "/")
        await expect(page.getByText(success)).toBeVisible()
        const [received] = await deliveries(data.email, WEBHOOK)
        expect(received.fields).toEqual(payload(data))
    })

    test("empresa é opcional", async ({ page }) => {
        const data = { ...lead(uniqueEmail()), empresa: "" }
        await send(page, data)
        await expect(page.getByText(success)).toBeVisible()
        const [received] = await deliveries(data.email, WEBHOOK)
        expect(received.fields).toEqual(payload(data))
    })

    test("a UTM da sessão acompanha ou não o contato, como declarado", async ({
        page,
    }) => {
        const data = lead(uniqueEmail())
        await open(
            page,
            "/?utm_source=origem&utm_medium=meio&utm_campaign=campanha"
        )
        await send(page, data)
        await expect(page.getByText(success)).toBeVisible()
        const [received] = await deliveries(data.email, WEBHOOK)
        expect(received.fields).toEqual(
            payload(data, {
                source: "origem",
                medium: "meio",
                campaign: "campanha",
            })
        )
    })

    test("o botão fica travado durante o envio", async ({ page }) => {
        const data = lead(uniqueEmail())
        await setScenario(data.email, { delayMs: 1500 })
        await send(page, data)
        await expect(submitButton(page, "Enviando...")).toBeDisabled()
        await expect(page.getByText(success)).toBeVisible()
        expect(await deliveries(data.email, WEBHOOK)).toHaveLength(1)
    })

    for (const { path, service } of [
        { path: "/servicos/institucional", service: "Website Institucional" },
        { path: "/servicos/landing-page", service: "Landing Page" },
        { path: "/servicos/sistemas", service: "Sistemas" },
        { path: "/servicos/automacoes", service: "Automações" },
    ]) {
        test(`${path} já traz o Serviço selecionado e o entrega`, async ({
            page,
            baseURL,
        }) => {
            requires(path)
            requireSubmission(baseURL)
            const data = {
                ...lead(uniqueEmail()),
                servico: path.replace("/servicos/", ""),
            }
            await openForm(page, path, submit)
            await expect(field(page, "Tipo de serviço")).toHaveText(service)
            // Everything but the Serviço, which must arrive as the page set it.
            await fillContactText(page, data)
            await submitButton(page, submit).click()
            await expect(page.getByText(success)).toBeVisible()
            const [received] = await deliveries(data.email, WEBHOOK)
            expect(received.fields).toEqual(payload(data))
        })
    }

    for (const { name, scenario } of [
        { name: "responde com erro", scenario: { n8n: "error" } },
        { name: "está fora do ar", scenario: { n8n: "down" } },
    ] satisfies { name: string; scenario: Scenario }[]) {
        test(`quando o n8n ${name}, o Lead fica no backup`, async ({
            page,
        }) => {
            const data = lead(uniqueEmail())
            await setScenario(data.email, scenario)
            await send(page, data)
            await expect(page.getByText(success)).toBeVisible()

            const kept = await backups(data.email)
            expect(kept).toHaveLength(1)
            expect(kept[0].fields).toMatchObject(payload(data))
        })
    }

    test("quando tudo falha, avisa, mantém os dados e permite reenviar", async ({
        page,
    }) => {
        const data = lead(uniqueEmail())
        await setScenario(data.email, { n8n: "down", backup: "error" })
        await send(page, data, `${noEmailURL ?? ""}/contato`)
        await expect(page.getByText(FAILURE)).toBeVisible()
        await expect(page.getByText(success)).toBeHidden()
        await expectContactValues(page, data)
        const whatsapp = page
            .locator("form")
            .getByRole("link", { name: /whatsapp/i })
        await expect(whatsapp).toHaveCount(
            expected("failureOffersWhatsapp") ? 1 : 0
        )

        await setScenario(data.email, {})
        await waitUntilReady(page, submit)
        await submitButton(page, submit).click()
        await expect(page.getByText(success)).toBeVisible()
        await expect(page.getByText(FAILURE)).toBeHidden()
    })
})

test.describe("verificação de segurança", () => {
    test("o servidor recusa o envio quando o Turnstile reprova", async ({
        page,
    }) => {
        test.skip(!rejectURL, "E2E_REJECT_URL ausente.")
        requireSubmission(rejectURL)
        const data = lead(uniqueEmail())
        await openForm(page, `${rejectURL}/contato`, submit)
        await fillContact(page, data)
        await submitButton(page, submit).click()
        await expect(
            page.getByText("Falha na verificação de segurança.")
        ).toBeVisible()
        await expectContactValues(page, data)
        expect(await deliveries(data.email, WEBHOOK)).toHaveLength(0)
        expect(await backups(data.email)).toHaveLength(0)
    })

    test("explica o que fazer quando a verificação é bloqueada", async ({
        page,
    }) => {
        await page.route("https://challenges.cloudflare.com/**", (route) =>
            route.abort()
        )
        await open(page, "/contato")
        await expect(
            page.getByText("A verificação de segurança foi bloqueada.")
        ).toBeVisible({ timeout: 25_000 })
        await expect(submitButton(page, submit)).toBeDisabled()
    })
})

// Only the new site has an address of its own for the form.
test.describe("rota de envio do contato", () => {
    test.skip(target !== "new", "O site atual usa uma server action do Next.")
    test.beforeEach(({ baseURL }) => requireSubmission(baseURL))

    const ROUTE = "/api/contato"
    // What the widget hands over with the test key.
    const token = "XXXX.DUMMY.TOKEN.XXXX"
    const body = (change = {}) => {
        const data = { ...lead(uniqueEmail()), ...change }
        return { email: data.email, json: JSON.stringify({ ...data, token }) }
    }

    test("aceita o envio e responde com os cabeçalhos do site", async ({
        request,
        baseURL,
    }) => {
        const { email, json } = body()
        const response = await request.post(ROUTE, {
            headers: { Origin: baseURL!, "Content-Type": "application/json" },
            data: json,
        })
        expect(response.status()).toBe(200)
        expect(response.headers()).toMatchObject({
            "cache-control": "no-store",
            "x-frame-options": "DENY",
            "strict-transport-security": "max-age=63072000; includeSubDomains",
            "cross-origin-opener-policy": "same-origin",
            // The suite runs the Preview build.
            "x-robots-tag": "noindex, nofollow",
        })
        expect(await deliveries(email, WEBHOOK)).toHaveLength(1)
    })

    for (const { name, status, change, headers } of [
        {
            name: "de outra origem",
            status: 403,
            headers: { Origin: "https://example.com" },
        },
        {
            name: "que não é JSON",
            status: 415,
            headers: { "Content-Type": "text/plain" },
        },
        {
            name: "grande demais",
            status: 413,
            change: { extra: "a".repeat(70_000) },
        },
        {
            name: "com dados inválidos",
            status: 400,
            change: { telefone: "telefone 1234" },
        },
    ] as {
        name: string
        status: number
        change?: object
        headers?: Record<string, string>
    }[]) {
        test(`recusa pedido ${name}, sem entregar`, async ({
            request,
            baseURL,
        }) => {
            const { email, json } = body(change)
            const response = await request.post(ROUTE, {
                headers: {
                    Origin: baseURL!,
                    "Content-Type": "application/json",
                    ...headers,
                },
                data: json,
            })
            expect(response.status()).toBe(status)
            expect(response.headers()["x-frame-options"]).toBe("DENY")
            expect(await deliveries(email, WEBHOOK)).toHaveLength(0)
            expect(await backups(email)).toHaveLength(0)
        })
    }

    test("corta uma UTM exagerada em vez de recusar o Lead", async ({
        request,
        baseURL,
    }) => {
        const { email, json } = body({ utm_source: "a".repeat(5000) })
        const response = await request.post(ROUTE, {
            headers: { Origin: baseURL!, "Content-Type": "application/json" },
            data: json,
        })
        expect(response.status()).toBe(200)
        const [received] = await deliveries(email, WEBHOOK)
        expect(received.fields.utm_source).toBe("a".repeat(200))
    })
})
