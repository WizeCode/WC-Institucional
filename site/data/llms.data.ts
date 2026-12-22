import { cases } from "@/lib/cases"
import { siteContact } from "@/lib/social"
import { organizationSchema } from "@/lib/structured-data"
import { metadata as about } from "@/site/data/about.data"
import { metadata as careers } from "@/site/data/careers.data"
import { metadata as contact } from "@/site/data/contact.data"
import { faq } from "@/site/data/home.data"
import {
    automations,
    institutional,
    landingPage,
    systems,
} from "@/site/data/service-pages.data"

/**
 * What `/llms.txt` and `/llms-full.txt` tell AI assistants about the company.
 * Pages, questions and Cases come from the site's own data, so the files do not
 * go out of date on their own.
 */
export const llms = {
    title: "WizeCode",
    summary: organizationSchema.description,
    facts: {
        title: "Sobre a empresa",
        items: [
            "Nome: WizeCode (Wize Inovações e Tecnologia LTDA)",
            "Sede: Ituiutaba, Minas Gerais, Brasil",
            "Área atendida: Ituiutaba, Uberlândia e todo o Triângulo Mineiro, e clientes de todo o Brasil a distância",
            "O que faz: websites institucionais, landing pages, sistemas web, e-commerces, aplicativos e automações com n8n e IA",
            "Para quem: pequenas, médias e grandes empresas de qualquer segmento",
            "Prazo: website institucional costuma levar de 3 a 6 semanas; sistemas e aplicativos, de 2 a 6 meses",
            "Preço: proposta personalizada por escopo, sem tabela fixa e sem compromisso antes da aprovação",
            "Suporte: planos de manutenção depois da entrega",
        ],
    },
    contact: {
        title: "Como contratar",
        items: [
            `WhatsApp: ${siteContact.whatsapp.display}`,
            `E-mail: ${siteContact.email}`,
        ],
        form: "Formulário de contato",
        note: "Resposta em até 24 horas úteis",
    },
    services: {
        title: "Serviços",
        pages: [
            { ...institutional, path: "/servicos/institucional" },
            { ...landingPage, path: "/servicos/landing-page" },
            { ...systems, path: "/servicos/sistemas" },
            { ...automations, path: "/servicos/automacoes" },
        ].map(({ metadata, content, path }) => ({
            title: metadata.title,
            description: metadata.description,
            path,
            questions: content.faq.items,
        })),
    },
    cases: { title: "Projetos entregues", items: cases },
    pages: {
        title: "Outras páginas",
        items: [
            { ...about, title: "Sobre a WizeCode", path: "/sobre" },
            { ...contact, path: "/contato" },
            { ...careers, path: "/trabalhe-conosco" },
        ],
    },
    questions: { title: "Perguntas frequentes", items: faq.items },
    full: {
        section: "Optional",
        title: "Conteúdo completo",
        description:
            "Este arquivo com as perguntas e respostas de cada serviço",
        path: "/llms-full.txt",
    },
}
