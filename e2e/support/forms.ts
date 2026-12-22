import type { Locator, Page } from "@playwright/test"
import { expect } from "./test"
import { open } from "./page"

export const contactForm = {
    submit: "Enviar mensagem",
    success: "Mensagem enviada com sucesso!",
}
export const applicationForm = {
    submit: "Enviar candidatura",
    success: "Candidatura enviada com sucesso!",
}
export const FAILURE = "Erro ao enviar. Tente novamente."

export const submitButton = (page: Page, name: string) =>
    page.getByRole("button", { name })

/**
 * Submission is only possible after the security check answers. Like a visitor,
 * goes to the form first: it may only load when it is about to be seen.
 */
export async function waitUntilReady(page: Page, submit: string) {
    await submitButton(page, submit).scrollIntoViewIfNeeded()
    await expect(submitButton(page, submit)).toBeEnabled({ timeout: 25_000 })
}

export async function openForm(page: Page, path: string, submit: string) {
    await open(page, path)
    await waitUntilReady(page, submit)
}

/** Scoped to the form: the footer has links with the same names. */
export const field = (page: Page, label: string) =>
    page.locator("form").getByLabel(label)

export async function choose(page: Page, label: string, option: string) {
    await field(page, label).click()
    await page.getByRole("option", { name: option, exact: true }).click()
    await expect(field(page, label)).toHaveText(option)
}

export type Lead = {
    nome: string
    empresa: string
    email: string
    telefone: string
    servico: string
    descricao: string
}

export const lead = (email: string): Lead => ({
    nome: "Pessoa de Teste",
    empresa: "Empresa Fictícia",
    email,
    telefone: "(11) 90000-0000",
    servico: "sistemas",
    descricao: "Mensagem de teste automatizado, sem interesse real.",
})

const serviceLabels: Record<string, string> = {
    institucional: "Website Institucional",
    "landing-page": "Landing Page",
    sistemas: "Sistemas",
    automacoes: "Automações",
    outro: "Outro",
}

/** Every field but the Serviço, which some pages bring selected. */
export async function fillContactText(page: Page, data: Lead) {
    await field(page, "Nome completo").fill(data.nome)
    await field(page, "Empresa").fill(data.empresa)
    await field(page, "E-mail").fill(data.email)
    await field(page, "Telefone / WhatsApp").fill(data.telefone)
    await field(page, "Descrição da demanda").fill(data.descricao)
}

export async function fillContact(page: Page, data: Lead) {
    await fillContactText(page, data)
    await choose(page, "Tipo de serviço", serviceLabels[data.servico])
}

export async function expectContactValues(page: Page, data: Lead) {
    await expect(field(page, "Nome completo")).toHaveValue(data.nome)
    await expect(field(page, "Empresa")).toHaveValue(data.empresa)
    await expect(field(page, "E-mail")).toHaveValue(data.email)
    await expect(field(page, "Telefone / WhatsApp")).toHaveValue(data.telefone)
    await expect(field(page, "Tipo de serviço")).toHaveText(
        serviceLabels[data.servico]
    )
    await expect(field(page, "Descrição da demanda")).toHaveValue(
        data.descricao
    )
}

export const application = (email: string) => ({
    nome: "Pessoa Candidata",
    email,
    whatsapp: "(11) 90000-0000",
    area: "Design",
    modalidade: "Ambos",
    disponibilidade: "10-20h/semana",
    github: "https://github.com/exemplo",
    linkedin: "https://linkedin.com/in/exemplo",
    apresentacao: "Candidatura de teste automatizado.",
})
export type Application = ReturnType<typeof application>

/** Smallest content that is a PDF, padded to the requested size. */
export function resume(size = 1024) {
    const buffer = Buffer.alloc(size, " ")
    buffer.write("%PDF-1.4\n%%EOF\n")
    return { name: "currículo teste.pdf", mimeType: "application/pdf", buffer }
}

/** The link inside the consent label must not be clicked by accident. */
export const consent = (page: Page): Locator =>
    page.getByRole("checkbox", { name: /política de privacidade/ })

export const resumeInput = (page: Page) =>
    field(page, "Currículo (PDF, até 5MB)")

export async function fillApplication(page: Page, data: Application) {
    await field(page, "Nome completo").fill(data.nome)
    await field(page, "E-mail").fill(data.email)
    // The mask only formats digits as they are typed.
    await field(page, "WhatsApp").pressSequentially(
        data.whatsapp.replace(/\D/g, "")
    )
    await expect(field(page, "WhatsApp")).toHaveValue(data.whatsapp)
    await choose(page, "Área de interesse", data.area)
    await choose(page, "Modalidade desejada", data.modalidade)
    await choose(page, "Disponibilidade", data.disponibilidade)
    await field(page, "GitHub").fill(data.github)
    await field(page, "LinkedIn").fill(data.linkedin)
    await field(page, "Apresentação").fill(data.apresentacao)
}
