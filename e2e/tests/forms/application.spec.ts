import type { APIRequestContext, Page } from "@playwright/test"
import { expected } from "../../contract/differences"
import {
    backups,
    backupWithFile,
    deliveries,
    noEmailURL,
    onlyBackup,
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

test.beforeEach(({ baseURL }) => requireSubmission(baseURL))

test.describe("validação da Candidatura", () => {
    test("o consentimento mostra o texto aprovado", async ({ page }) => {
        await openForm(page, PATH, submit)
        const { before, after } = expected("consentText")
        await expect(page.locator("label[for=consentimento]")).toHaveText(
            `${before}política de privacidade${after}`
        )
    })

    test("mostra o erro de cada campo, inclusive o consentimento", async ({
        page,
    }) => {
        await openForm(page, PATH, submit)
        await submitButton(page, submit).click()
        for (const message of [
            "Nome deve ter pelo menos 2 caracteres",
            "E-mail inválido",
            "WhatsApp inválido",
            expected("consentError"),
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
        await expect(page.getByText(expected("consentError"))).toBeVisible()
        expect(await deliveries(data.email, WEBHOOK)).toHaveLength(0)
    })
})

test.describe("envio da Candidatura", () => {
    async function send(
        page: Page,
        data: Application,
        file = resume(),
        path = PATH
    ) {
        await openForm(page, path, submit)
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
        await expect(field(page, "Área de interesse")).toHaveText(
            expected("areaAfterSuccess")
        )
        await expect(page.getByText("Nenhum arquivo selecionado")).toBeVisible()
        await expect(consent(page)).not.toBeChecked()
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
        await open(page, "/termos-de-uso?utm_source=segunda&utm_medium=outro")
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
            const file = resume(MAX_SIZE)
            await setScenario(data.email, scenario)
            await send(page, data, file)
            await expect(page.getByText(success)).toBeVisible()

            if (expected("backupKeepsResume")) {
                const { fields, files } = await backupWithFile(data.email)
                expect(fields).toEqual(payload(data))
                expect(files?.curriculo.sha256).toBe(sha256(file.buffer))
                return
            }
            const { fields } = await onlyBackup(data.email)
            expect(fields).toMatchObject({
                ...data,
                ...NO_UTM,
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
        await setScenario(data.email, { n8n: "error" })
        await send(page, data, file, `${noEmailURL ?? ""}${PATH}`)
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
        await expect(page.getByText(FAILURE)).toBeHidden()
        const received = await deliveries(data.email, WEBHOOK)
        expect(received.at(-1)?.fields).toEqual(payload(data))
        expect(received.at(-1)?.files?.curriculo.sha256).toBe(
            sha256(file.buffer)
        )
    })

    test("um arquivo que só tem nome de PDF é recusado ou não, como declarado", async ({
        page,
    }) => {
        const data = application(uniqueEmail())
        const file = { ...resume(), buffer: Buffer.from("isto não é um PDF") }
        await send(page, data, file)
        const refused = expected("fakePdfRefused")
        await expect(
            page.getByText(refused ? "O currículo deve ser um PDF" : success)
        ).toBeVisible()
        expect(await deliveries(data.email, WEBHOOK)).toHaveLength(
            refused ? 0 : 1
        )
    })

    test("mantém o que foi preenchido antes de o JavaScript carregar", async ({
        page,
    }) => {
        const file = resume()
        let release = () => {}
        const released = new Promise<void>((done) => (release = done))
        await page.route("**/_astro/*.js", async (route) => {
            await released
            await route.continue()
        })
        await page.goto(PATH, { waitUntil: "commit" })
        await field(page, "Nome completo").fill("Pessoa Apressada")
        await field(page, "WhatsApp").fill("11900000000")
        await resumeInput(page).setInputFiles(file)
        release()
        await waitUntilReady(page, submit)
        await expect(page.getByText(file.name)).toBeVisible()
        await expect(field(page, "Nome completo")).toHaveValue(
            "Pessoa Apressada"
        )
        await submitButton(page, submit).click()
        await expect(page.getByText("E-mail inválido")).toBeVisible()
        for (const message of [
            "Nome deve ter pelo menos 2 caracteres",
            "WhatsApp inválido",
        ])
            await expect(page.getByText(message)).toBeHidden()
    })
})

test.describe("rota de envio da Candidatura", () => {
    type Upload = ReturnType<typeof resume>
    const post = (
        request: APIRequestContext,
        origin: string,
        email: string,
        { change = {}, file = resume() }: { change?: object; file?: Upload }
    ) =>
        request.post("/api/trabalhe-conosco", {
            headers: { Origin: origin },
            multipart: {
                ...payload(application(email)),
                // What the widget hands over with the test key.
                token: "XXXX.DUMMY.TOKEN.XXXX",
                ...change,
                curriculo: file,
            },
        })

    for (const { name, status, change, file } of [
        {
            name: "um arquivo que só diz ser PDF",
            status: 400,
            file: { ...resume(), buffer: Buffer.from("isto não é um PDF") },
        },
        {
            name: "um PDF declarado com outro tipo",
            status: 400,
            file: { ...resume(), mimeType: "text/plain" },
        },
        {
            name: "um PDF acima de 5 MB",
            status: 400,
            file: resume(MAX_SIZE + 1),
        },
        {
            name: "um pedido acima do limite",
            status: 413,
            file: resume(MAX_SIZE + 70_000),
        },
        {
            name: "a falta de consentimento",
            status: 400,
            change: { consentimento: "false" },
        },
    ] as { name: string; status: number; change?: object; file?: Upload }[]) {
        test(`recusa ${name}, sem entregar`, async ({ request, baseURL }) => {
            const email = uniqueEmail()
            const response = await post(request, baseURL!, email, {
                change,
                file,
            })
            expect(response.status()).toBe(status)
            expect(await deliveries(email, WEBHOOK)).toHaveLength(0)
            expect(await backups(email)).toHaveLength(0)
        })
    }

    test("limpa o nome do arquivo antes de entregar", async ({
        request,
        baseURL,
    }) => {
        const email = uniqueEmail()
        const response = await post(request, baseURL!, email, {
            // The invisible mark shows "exe.pdf" for a name that ends in "fdp.exe".
            file: { ...resume(), name: "../meu\u202Efdp.exe" },
        })
        expect(response.status()).toBe(200)
        const [received] = await deliveries(email, WEBHOOK)
        expect(received.files?.curriculo.name).toBe("-meufdp.exe.pdf")
    })
})
