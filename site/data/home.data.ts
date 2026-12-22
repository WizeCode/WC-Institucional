import type { ImageMetadata } from "astro"
import automations from "@/public/images/home/automacoes2.png"
import landingPage from "@/public/images/home/landing-page.webp"
import systems from "@/public/images/home/sistemas2.webp"
import websites from "@/public/images/home/websites.webp"
import { home } from "@/app/home.data"
import type { FaqData } from "@/site/components/sections/faq.astro"
import type { PortfolioData } from "@/site/components/sections/portfolio.astro"
import type { ServicesData } from "@/site/components/sections/services.astro"
import type { StackData } from "@/site/components/sections/stack.astro"
import { projects } from "@/site/data/projects.data"

export const metadata = home.meta
export const hero = { ...home.hero, cta: { primary: home.hero.cta } }
export const differentials = home.diferenciais
export const contact = home.contato

/** By `id` of the Serviço. */
const serviceImages: Record<string, ImageMetadata> = {
    Institucional: websites,
    "Landing Page": landingPage,
    Sistemas: systems,
    Automações: automations,
}

export const services: ServicesData = {
    ...home.servicos,
    services: home.servicos.services.map((service) => ({
        ...service,
        image: { src: serviceImages[service.id], alt: service.image.alt },
    })),
}

export const portfolio: PortfolioData = {
    ...home.portfolio,
    projects,
    projectLinkLabel: "Acessar website",
    previousLabel: "Case anterior",
    nextLabel: "Próximo case",
}

export const stack: StackData = {
    badge: home.stack.badge,
    title: "Tecnologias confiáveis",
    description: home.stack.description,
    rows: [
        home.stack.techRowOne,
        home.stack.techRowTwo,
        home.stack.techRowThree,
    ],
}

export const faq: FaqData = {
    ...home.faq,
    whatsappLabel: "Fale com a gente no WhatsApp.",
}
