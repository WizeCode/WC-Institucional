import type { Page } from "@playwright/test"
import { expected } from "../../contract/differences"
import { requires } from "../../contract/migration"
import {
    backups,
    deliveries,
    requireSubmission,
    setScenario,
    sha256,
    uniqueEmail,
    type Scenario,
} from "../../support/destinations"
import {
    application,
    applicationForm,
    consent,
    FAILURE,
    field,
    fillApplication,
    openForm,
    resume,
    resumeInput,
    submitButton,
    waitUntilReady,
    type Application,
} from "../../support/forms"
import { open } from "../../support/page"
import { expect, test } from "../../support/test"

const { submit, success } = applicationForm
const PATH = "/trabalhe-conosco"
const WEBHOOK = "/trabalhe-conosco"
const MAX_SIZE = 5 * 1024 * 1024
const NO_UTM = { utm_source: "", utm_medium: "", utm_campaign: "" }

/** Fields n8n must receive: these and no others. */
const payload = (data: Application, utm = NO_UTM) => ({
    ...data,
    consentimento: "true",
    ...utm,
})

async function fillAll(page: Page, data: Application, file = resume()) {
    await fillApplication(page, data)
    await resumeInput(page).setInputFiles(file)
    await expect(page.getByText(file.name)).toBeVisible()
    await consent(page).check()
}

test.beforeEach(({ baseURL }) => {
    requires(PATH)
    requireSubmission(baseURL)
})

test.describe("validação da Candidatura", () => {
    test("mostra o erro de cada campo, inclusive o consentimento", async ({
        page,
    }) => {
        await openForm(page, PATH, submit)
        await submitButton(page, submit).click()
        for (const message of [
            "Nome deve ter pelo menos 2 caracteres",
            "E-mail inválido",
            "WhatsApp inválido",
            "É necessário aceitar a política de privacidade",
        ])
            await expect(page.getByText(message)).toBeVisible()
        for (const label of [
            "Área de interesse",
            "Modalidade desejada",
            "Disponibilidade",
        ])
            await expect(field(page, label)).toHaveAttribute(
                "aria-invalid",
                "true"
            )
        await expect(page.getByText(success)).toBeHidden()
    })

    for (const { name, file, message } of [
        {
            name: "sem currículo",
            file: null,
            message: "Anexe seu currículo em PDF",
        },
        {
            name: "com arquivo que não é PDF",
            file: {
                name: "curriculo.txt",
                mimeType: "text/plain",
                buffer: Buffer.from("texto"),
            },
            message: "O currículo deve ser um PDF",
        },
        {
            name: "com PDF acima de 5 MB",
            file: resume(MAX_SIZE + 1),
            message: "O currículo deve ter no máximo 5MB",
        },
    ]) {
        test(`recusa ${name} antes do envio`, async ({ page }) => {
            const data = application(uniqueEmail())
            await openForm(page, PATH, submit)
            await fillApplication(page, data)
            await consent(page).check()
            if (file) await resumeInput(page).setInputFiles(file)
            await submitButton(page, submit).click()
            await expect(page.getByText(message)).toBeVisible()
            await expect(page.getByText(success)).toBeHidden()
            expect(await deliveries(data.email, WEBHOOK)).toHaveLength(0)
        })
    }

    test("recusa a falta de consentimento e link inválido", async ({
        page,
    }) => {
        const data = application(uniqueEmail())
        await openForm(page, PATH, submit)
        await fillAll(page, data)
        await consent(page).uncheck()
        await field(page, "GitHub").fill("github.com/exemplo")
        await submitButton(page, submit).click()
        await expect(page.getByText(success)).toBeHidden()
        expect(await deliveries(data.email, WEBHOOK)).toHaveLength(0)

        await field(page, "GitHub").fill(data.github)
        await submitButton(page, submit).click()
        await expect(
            page.getByText("É necessário aceitar a política de privacidade")
        ).toBeVisible()
        expect(await deliveries(data.email, WEBHOOK)).toHaveLength(0)
    })
})

test.describe("envio da Candidatura", () => {
    async function send(page: Page, data: Application, file = resume()) {
        await openForm(page, PATH, submit)
        await fillAll(page, data, file)
        await submitButton(page, submit).click()
    }

    test("entrega ao n8n os campos e o currículo intacto", async ({ page }) => {
        const data = application(uniqueEmail())
        const file = resume()
        await send(page, data, file)
        await expect(page.getByText(success)).toBeVisible()

        const received = await deliveries(data.email, WEBHOOK)
        expect(received).toHaveLength(1)
        expect(received[0].contentType).toContain("multipart/form-data")
        expect(received[0].fields).toEqual(payload(data))
        expect(received[0].files).toEqual({
            curriculo: {
                name: file.name,
                type: "application/pdf",
                size: file.buffer.length,
                sha256: sha256(file.buffer),
            },
        })
        expect(await backups(data.email)).toHaveLength(0)
        await expect(field(page, "Nome completo")).toHaveValue("")
    })

    test("aceita currículo de exatamente 5 MB e campos opcionais vazios", async ({
        page,
    }) => {
        const data = {
            ...application(uniqueEmail()),
            github: "",
            linkedin: "",
            apresentacao: "",
        }
        await send(page, data, resume(MAX_SIZE))
        await expect(page.getByText(success)).toBeVisible()
        const [received] = await deliveries(data.email, WEBHOOK)
        expect(received.fields).toEqual(payload(data))
        expect(received.files?.curriculo.size).toBe(MAX_SIZE)
    })

    test("leva a primeira UTM da sessão, mesmo navegando depois", async ({
        page,
    }) => {
        const data = application(uniqueEmail())
        await open(
            page,
            "/sobre?utm_source=primeira&utm_medium=meio&utm_campaign=campanha"
        )
        await open(page, "/cases?utm_source=segunda&utm_medium=outro")
        await send(page, data)
        await expect(page.getByText(success)).toBeVisible()
        const [received] = await deliveries(data.email, WEBHOOK)
        expect(received.fields).toEqual(
            payload(data, {
                utm_source: "primeira",
                utm_medium: "meio",
                utm_campaign: "campanha",
            })
        )
    })

    for (const { name, scenario } of [
        { name: "responde com erro", scenario: { n8n: "error" } },
        { name: "está fora do ar", scenario: { n8n: "down" } },
    ] satisfies { name: string; scenario: Scenario }[]) {
        test(`quando o n8n ${name}, a Candidatura fica no backup`, async ({
            page,
        }) => {
            const data = application(uniqueEmail())
            const file = resume()
            await setScenario(data.email, scenario)
            await send(page, data, file)
            await expect(page.getByText(success)).toBeVisible()

            const kept = await backups(data.email)
            expect(kept).toHaveLength(1)
            expect(kept[0].fields).toMatchObject({ ...data, ...NO_UTM })
            if (expected("backupKeepsResume"))
                expect(kept[0].files?.curriculo.sha256).toBe(
                    sha256(file.buffer)
                )
            else
                expect(kept[0].fields).toMatchObject({
                    curriculo_nome: file.name,
                    curriculo_tamanho: file.buffer.length,
                })
        })
    }

    test("quando tudo falha, avisa, mantém os dados e permite reenviar", async ({
        page,
    }) => {
        const data = application(uniqueEmail())
        const file = resume()
        await setScenario(data.email, { n8n: "error", backup: "down" })
        await send(page, data, file)
        await expect(page.getByText(FAILURE)).toBeVisible()
        await expect(page.getByText(success)).toBeHidden()
        await expect(field(page, "Nome completo")).toHaveValue(data.nome)
        await expect(field(page, "E-mail")).toHaveValue(data.email)
        await expect(field(page, "Área de interesse")).toHaveText(data.area)
        await expect(page.getByText(file.name)).toBeVisible()
        await expect(
            page.locator("form").getByRole("link", { name: /whatsapp/i })
        ).toHaveCount(expected("failureOffersWhatsapp") ? 1 : 0)

        await setScenario(data.email, {})
        await waitUntilReady(page, submit)
        await submitButton(page, submit).click()
        await expect(page.getByText(success)).toBeVisible()
    })
})
