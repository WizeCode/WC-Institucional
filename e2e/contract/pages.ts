/** Address the site declares to search engines, whatever host serves it. */
export const CANONICAL_ORIGIN = "https://www.wizecode.com.br"

const DEFAULT_DESCRIPTION =
    "Somos especialistas em transformar objetivos de negócio em soluções digitais inteligentes, eficientes e escaláveis. Desenvolvimento web, mobile, e-commerce e automação."

export interface PageContract {
    path: string
    title: string
    description: string
    heading: string
    indexable: boolean
}

export const pages: PageContract[] = [
    {
        path: "/",
        title: "WizeCode",
        description:
            "Transformamos objetivos de negócio em soluções digitais inteligentes: websites, e-commerce, apps mobile, plataformas e automação. Conheça a WizeCode.",
        heading: "Tecnologia inteligente: do planejamento à performance.",
        indexable: true,
    },
    {
        path: "/sobre",
        title: "A Wize | WizeCode",
        description:
            "Conheça a WizeCode: uma software house que domina todo o ciclo de vida do software e entrega produto pronto para crescer, não promessa. Nossa história, propósito, equipe e valores.",
        heading: "Somos a WizeCode: tecnologia com intenção.",
        indexable: true,
    },
    {
        path: "/servicos/institucional",
        title: "Website Institucional | WizeCode",
        description:
            "A WizeCode oferece serviços de desenvolvimento de websites institucionais, criando uma presença online profissional e impactante para empresas de todos os setores.",
        heading: "A vitrine da sua empresa no mundo digital.",
        indexable: true,
    },
    {
        path: "/servicos/landing-page",
        title: "Landing Page | WizeCode",
        description:
            "A WizeCode cria landing pages de alta conversão para o seu anúncio ou lançamento — rápidas no celular, com rastreamento para tráfego pago e leads direto no seu WhatsApp, e-mail ou CRM.",
        heading: "Seu anúncio merece uma página que converte.",
        indexable: true,
    },
    {
        path: "/servicos/sistemas",
        title: "Sistemas | WizeCode",
        description:
            "A WizeCode desenvolve sistemas sob medida — web apps, e-commerces, plataformas e aplicativos — construídos em volta do processo do seu negócio e prontos para escalar.",
        heading: "O software que o seu negócio precisa.",
        indexable: true,
    },
    {
        path: "/servicos/automacoes",
        title: "Automações | WizeCode",
        description:
            "A WizeCode automatiza o trabalho manual do seu negócio — coleta de dados, atendimento, relatórios e integrações — com n8n, IA e as ferramentas que você já usa.",
        heading: "Pare de fazer na mão o que um robô faz sozinho.",
        indexable: true,
    },
    {
        path: "/contato",
        title: "Contato | WizeCode",
        description:
            "Entre em contato com a WizeCode. Fale com nossa equipe pelo formulário, WhatsApp ou e-mail e dê o primeiro passo para o seu projeto digital.",
        heading: "Entre em contato",
        indexable: true,
    },
    {
        path: "/trabalhe-conosco",
        title: "Trabalhe Conosco | WizeCode",
        description:
            "Faça parte do banco de talentos da WizeCode. Projetos remotos, pagamento garantido e sem cobrança de horário. Cadastre seu perfil e entraremos em contato quando surgir uma oportunidade compatível.",
        heading: "Uma forma real de gerar renda com projetos de tecnologia.",
        indexable: true,
    },
    {
        path: "/politica-de-privacidade",
        title: "Política de Privacidade | WizeCode",
        description: DEFAULT_DESCRIPTION,
        heading: "Política de Privacidade — Wize Inovações e Tecnologia LTDA",
        indexable: true,
    },
    {
        path: "/termos-de-uso",
        title: "Termos de Uso | WizeCode",
        description: DEFAULT_DESCRIPTION,
        heading: "Termos de Uso — Wize Inovações e Tecnologia LTDA",
        indexable: true,
    },
]

export const NOT_FOUND_PATH = "/endereco-que-nao-existe"

export const notFoundPage: PageContract = {
    path: NOT_FOUND_PATH,
    title: "Página não encontrada | WizeCode",
    description: DEFAULT_DESCRIPTION,
    heading: "Página não encontrada",
    indexable: false,
}

/** Text shared by every page when the link is posted somewhere. */
export const sharing = {
    title: "WizeCode — Tecnologia inteligente, do planejamento à performance",
    description: DEFAULT_DESCRIPTION,
    twitterDescription:
        "Somos especialistas em transformar objetivos de negócio em soluções digitais inteligentes, eficientes e escaláveis.",
}

export const structuredData = [
    {
        "@context": "https://schema.org",
        "@type": "Organization",
        name: "WizeCode",
        legalName: "Wize Inovações e Tecnologia",
        url: CANONICAL_ORIGIN,
        logo: `${CANONICAL_ORIGIN}/ico/android-chrome-512x512.png`,
        email: "contato@wizecode.com.br",
        telephone: "+55-34-98439-2633",
        contactPoint: {
            "@type": "ContactPoint",
            telephone: "+55-34-98439-2633",
            contactType: "customer service",
            availableLanguage: "Portuguese",
        },
        sameAs: [
            "https://www.instagram.com/wize.code/",
            "https://www.facebook.com/wizecodebr",
            "https://www.linkedin.com/company/wizecode-tech",
            "https://github.com/WizeCode/",
        ],
    },
    {
        "@context": "https://schema.org",
        "@type": "WebSite",
        name: "WizeCode",
        url: CANONICAL_ORIGIN,
    },
]
