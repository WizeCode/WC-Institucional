import { services } from "./services"

const BASE_URL = "https://www.wizecode.com.br"
const ORGANIZATION_ID = `${BASE_URL}/#organization`

/**
 * `ProfessionalService` is the local business type: it is what ties the company
 * to a region. Only the city goes here, not the street address.
 */
export const organizationSchema = {
    "@context": "https://schema.org",
    "@type": ["Organization", "ProfessionalService"],
    "@id": ORGANIZATION_ID,
    name: "WizeCode",
    legalName: "Wize Inovações e Tecnologia",
    description:
        "Software house de Ituiutaba, Minas Gerais, que cria websites, landing pages, sistemas, e-commerces, aplicativos e automações para empresas do Triângulo Mineiro e de todo o Brasil.",
    url: BASE_URL,
    logo: `${BASE_URL}/ico/android-chrome-512x512.png`,
    image: `${BASE_URL}/opengraph-image`,
    email: "contato@wizecode.com.br",
    telephone: "+55-34-98439-2633",
    address: {
        "@type": "PostalAddress",
        addressLocality: "Ituiutaba",
        addressRegion: "MG",
        addressCountry: "BR",
    },
    areaServed: [
        { "@type": "City", name: "Ituiutaba" },
        { "@type": "City", name: "Uberlândia" },
        { "@type": "AdministrativeArea", name: "Triângulo Mineiro" },
        { "@type": "Country", name: "Brasil" },
    ],
    contactPoint: {
        "@type": "ContactPoint",
        telephone: "+55-34-98439-2633",
        contactType: "customer service",
        availableLanguage: "Portuguese",
    },
    hasOfferCatalog: {
        "@type": "OfferCatalog",
        name: "Serviços da WizeCode",
        itemListElement: Object.values(services).map((service) => ({
            "@type": "Offer",
            itemOffered: {
                "@type": "Service",
                name: service.label,
                description: service.shortDescription,
                url: `${BASE_URL}${service.href}`,
            },
        })),
    },
    sameAs: [
        "https://www.instagram.com/wize.code/",
        "https://www.facebook.com/wizecodebr",
        "https://www.linkedin.com/company/wizecode-tech",
        "https://github.com/WizeCode/",
    ],
}

export const websiteSchema = {
    "@context": "https://schema.org",
    "@type": "WebSite",
    name: "WizeCode",
    url: BASE_URL,
}

/** Must repeat the questions shown on the same page. */
export const faqSchema = (items: { question: string; answer: string }[]) => ({
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: items.map(({ question, answer }) => ({
        "@type": "Question",
        name: question,
        acceptedAnswer: { "@type": "Answer", text: answer },
    })),
})

export const serviceSchema = (service: {
    name: string
    description: string
    path: string
}) => ({
    "@context": "https://schema.org",
    "@type": "Service",
    name: service.name,
    serviceType: service.name,
    description: service.description,
    url: `${BASE_URL}${service.path}`,
    provider: { "@id": ORGANIZATION_ID },
    areaServed: organizationSchema.areaServed,
})
