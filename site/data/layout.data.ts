import type { FooterData } from "@/site/components/layout/footer.astro"
import type { HeaderData } from "@/site/components/layout/header.astro"
import type { LogoData } from "@/site/components/ui/logo.astro"
import { services } from "@/lib/services"
import { siteContact } from "@/lib/social"

const logo: LogoData = {
    name: "WizeCode",
    href: "/",
    srcLight: "/logos/logo_dark.svg",
    srcDark: "/logos/logo_light.svg",
    alt: "Logo WizeCode",
}

const channelHref = Object.fromEntries(
    siteContact.channels.map(({ id, href }) => [id, href])
)

export const header: HeaderData = {
    logo,
    menu: [
        { label: "A Wize", href: "/sobre" },
        {
            label: "Serviços",
            submenu: {
                title: "SOLUÇÕES DIGITAIS",
                description:
                    "Tudo que o seu negócio precisa para crescer no digital.",
                services: Object.values(services),
            },
        },
        { label: "Cases", href: "/cases" },
        { label: "Trabalhe Conosco", href: "/trabalhe-conosco" },
    ],
    contact: { label: "Entre em contato", href: "/contato" },
    themeToggleLabel: "Alternar tema",
    openMenuLabel: "Abrir menu",
    closeMenuLabel: "Fechar menu",
}

export const footer: FooterData = {
    logo,
    contacts: [
        {
            icon: "mail",
            label: siteContact.email,
            href: `mailto:${siteContact.email}`,
        },
        {
            icon: "whatsapp",
            label: siteContact.whatsapp.display,
            href: siteContact.whatsapp.href,
            external: true,
        },
    ],
    socials: [
        {
            icon: "instagram",
            label: "Instagram",
            href: channelHref.instagram,
        },
        {
            icon: "facebook",
            label: "Facebook",
            href: "https://www.facebook.com/wizecodebr",
        },
        {
            icon: "linkedin",
            label: "LinkedIn",
            href: channelHref.linkedin,
        },
        {
            icon: "github",
            label: "GitHub",
            href: "https://github.com/WizeCode/",
        },
    ],
    sections: [
        {
            title: "Serviços",
            links: Object.values(services).map(({ label, href }) => ({
                label,
                href,
            })),
        },
        {
            title: "Empresa",
            links: [
                { label: "A Wize", href: "/sobre" },
                { label: "Cases", href: "/cases" },
                { label: "Trabalhe Conosco", href: "/trabalhe-conosco" },
            ],
        },
    ],
    copyright: "WizeCode. Todos os direitos reservados.",
    legalLinks: [
        { label: "Termos de Uso", href: "/termos-de-uso" },
        { label: "Política de Privacidade", href: "/politica-de-privacidade" },
    ],
}
