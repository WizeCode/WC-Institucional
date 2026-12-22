import type { ImageMetadata } from "astro"
import designImage from "@/public/images/services/institucional/design.png"
import growImage from "@/public/images/services/institucional/grow.jpg"
import salesImage from "@/public/images/services/landingpages/vendas.jpg"
import stepsImage from "@/public/images/services/landingpages/steps.jpg"
import customImage from "@/public/images/services/sistemas/test.jpg"
import integrationImage from "@/public/images/services/sistemas/integracaoo.jpg"
import workflowsImage from "@/public/images/services/automacao/workflows.png"
import chatImage from "@/public/images/services/automacao/whatsss.png"
import automationsHero from "@/public/images/home/automacoes2.png"
import landingPageHero from "@/public/images/home/landing-page.webp"
import systemsHero from "@/public/images/home/sistemas2.webp"
import websitesHero from "@/public/images/home/websites.webp"
import { automacoes } from "@/app/servicos/automacoes/automacoes.data"
import { institucional } from "@/app/servicos/institucional/institucional.data"
import { landingPage as landing } from "@/app/servicos/landing-page/landing-page.data"
import { sistemas } from "@/app/servicos/sistemas/sistemas.data"
import type { ServicoData } from "@/components/templates/servico-page"
import { siteContact } from "@/lib/social"
import type { ServicePageData } from "@/site/components/templates/service-page.astro"
import { projects } from "@/site/data/projects.data"

/** Images by the path used in the `.data.ts` of each Serviço. */
const images: Record<string, ImageMetadata> = {
    "/images/home/websites.webp": websitesHero,
    "/images/home/landing-page.webp": landingPageHero,
    "/images/home/sistemas2.webp": systemsHero,
    "/images/home/automacoes2.png": automationsHero,
    "/images/services/institucional/design.png": designImage,
    "/images/services/institucional/grow.jpg": growImage,
    "/images/services/landingpages/vendas.jpg": salesImage,
    "/images/services/landingpages/steps.jpg": stepsImage,
    "/images/services/sistemas/test.jpg": customImage,
    "/images/services/sistemas/integracaoo.jpg": integrationImage,
    "/images/services/automacao/workflows.png": workflowsImage,
    "/images/services/automacao/whatsss.png": chatImage,
}

const picture = ({ src, alt }: { src: string; alt: string }) => ({
    src: images[src],
    alt,
})

/** Adds what every Serviço page says the same way. */
function content(data: ServicoData): ServicePageData {
    const caseIds = new Set(data.portfolio?.projects.map(({ id }) => id))

    return {
        service: data.slug,
        hero: { ...data.hero, image: picture(data.hero.image) },
        painPoints: data.dores,
        capabilities: {
            ...data.capacidades,
            items: data.capacidades.items.map((item) => ({
                ...item,
                image: item.image && picture(item.image),
            })),
        },
        process: {
            ...data.processo,
            items: data.processo.items.map((step) => ({
                ...step,
                description: step.description ?? "",
            })),
        },
        portfolio: data.portfolio && {
            badge: "/ Portfólio",
            title: "Clientes que aprovam nosso trabalho",
            description:
                "Cases de sucesso que refletem nossa expertise e compromisso com a excelência em cada projeto.",
            button: { url: "/cases", text: "Ver todos os cases" },
            projects: projects.filter(({ id }) => caseIds.has(id)),
            projectLinkLabel: "Acessar website",
            previousLabel: "Case anterior",
            nextLabel: "Próximo case",
        },
        projects: data.projetos,
        stack: data.stack && {
            ...data.stack,
            badge: data.stack.badge ?? "",
            // The Next type takes any node; the data only has text.
            title: data.stack.title as string,
            description: data.stack.description as string,
        },
        faq: {
            badge: "/ FAQ",
            title: "Alguma dúvida?",
            subtitle: "Estamos aqui para ajudar.",
            whatsappLabel: "Fale com a gente no WhatsApp.",
            ...data.faq,
        },
        contact: {
            badge: "/ Contato",
            title: data.contato.title,
            description:
                "Preencha o formulário e nossa equipe entrará em contato em até 24 horas úteis",
            infoCards: siteContact.channels,
        },
    }
}

export const institutional = {
    metadata: {
        title: "Website Institucional",
        description:
            "A WizeCode oferece serviços de desenvolvimento de websites institucionais, criando uma presença online profissional e impactante para empresas de todos os setores.",
    },
    content: content(institucional),
}

export const landingPage = {
    metadata: {
        title: "Landing Page",
        description:
            "A WizeCode cria landing pages de alta conversão para o seu anúncio ou lançamento — rápidas no celular, com rastreamento para tráfego pago e leads direto no seu WhatsApp, e-mail ou CRM.",
    },
    content: content(landing),
}

export const systems = {
    metadata: {
        title: "Sistemas",
        description:
            "A WizeCode desenvolve sistemas sob medida — web apps, e-commerces, plataformas e aplicativos — construídos em volta do processo do seu negócio e prontos para escalar.",
    },
    content: content(sistemas),
}

export const automations = {
    metadata: {
        title: "Automações",
        description:
            "A WizeCode automatiza o trabalho manual do seu negócio — coleta de dados, atendimento, relatórios e integrações — com n8n, IA e as ferramentas que você já usa.",
    },
    content: content(automacoes),
}
