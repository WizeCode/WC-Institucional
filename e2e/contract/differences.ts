import { test } from "@playwright/test"

interface Difference<T> {
    /** Why the value changed, and where that was decided. */
    reason: string
    /** The old site, which the references were taken from. */
    before: T
    /** What the site does, on purpose. */
    after: T
}

const define = <T>(difference: Difference<T>) => difference

/**
 * Every place where the site differs, on purpose, from the one the references in
 * `e2e/snapshots` and the contract in `pages.ts` were taken from. Anything that
 * differs and is not listed here is a regression.
 */
export const differences = {
    mobileMenuNames: define<{ open: string | null; close: string }>({
        reason: "No celular, o ícone que abre o menu não tinha nome nem papel de botão, e o de fechar tinha nome em inglês. O site novo corrige os dois, sem mudar o visual (#91).",
        before: { open: null, close: "Close" },
        after: { open: "Abrir menu", close: "Fechar menu" },
    }),
    carouselNames: define({
        reason: "Os botões do carrossel tinham nome em inglês. O site novo usa português, sem mudar o visual (#93).",
        before: { previous: "Previous slide", next: "Next slide" },
        after: { previous: "Case anterior", next: "Próximo case" },
    }),
    stackTitle: define({
        reason: "O título da seção de tecnologias tinha um acento errado (#93).",
        before: "Técnologias confiáveis",
        after: "Tecnologias confiáveis",
    }),
    landingPagePicture: define({
        reason: "A imagem de Landing Page na seção de Serviços aponta para um arquivo que não existe. O site novo mostra a imagem certa (#93).",
        before: "quebrada",
        after: "carregada",
    }),
    contactUtm: define({
        reason: "O contato passa a levar a UTM da sessão (#86, Formulários).",
        before: false,
        after: true,
    }),
    backupChannel: define<"posthog" | "email">({
        reason: "O backup dos envios sai do PostHog e vira e-mail (#86, Formulários).",
        before: "posthog",
        after: "email",
    }),
    backupKeepsResume: define({
        reason: "O e-mail de backup leva o PDF; o PostHog só guarda nome e tamanho (#86).",
        before: false,
        after: true,
    }),
    failureOffersWhatsapp: define({
        reason: "A falha total passa a oferecer um link para o WhatsApp (#86, Formulários).",
        before: false,
        after: true,
    }),
    consentText: define({
        reason: "O aceite da Candidatura passa a dizer a finalidade e os prazos, em texto aprovado pelo Pedro (#96).",
        before: { before: "Li e concordo com a ", after: "." },
        after: {
            before: "Autorizo a WizeCode a guardar meus dados e meu currículo no banco de talentos, pelos prazos da ",
            after: " (24 meses após o último contato, com revisão semestral), para falar comigo sobre oportunidades.",
        },
    }),
    consentError: define({
        reason: "A mensagem de quem não marca o aceite acompanha o texto novo (#96).",
        before: "É necessário aceitar a política de privacidade",
        after: "É necessário autorizar o uso dos seus dados",
    }),
    areaAfterSuccess: define({
        reason: "Depois do envio, os seletores da Candidatura ficavam vazios, mas ainda mostravam a última escolha. O site novo volta ao texto inicial (#96).",
        before: "Design",
        after: "Selecione uma área",
    }),
    fakePdfRefused: define({
        reason: "O site novo confere o conteúdo do currículo. O atual confia no tipo declarado (#96).",
        before: false,
        after: true,
    }),
    themeShortcutInSelect: define({
        reason: "No campo Tipo de serviço, a tecla D pula para a opção com essa letra e, no site atual, também troca o tema. O site novo não troca o tema em nenhum campo (#91, #94).",
        before: true,
        after: false,
    }),
    warnsWhileWaitingForClick: define({
        reason: "Depois de 15 segundos, o site antigo dizia que a verificação de segurança foi bloqueada, mesmo com a caixa do Turnstile na tela esperando o clique. O site novo só avisa quando não há resposta (#100).",
        before: true,
        after: false,
    }),
    sitemapPaths: define({
        reason: "O sitemap passa a listar todas as páginas indexáveis (#86, SEO).",
        before: ["/", "/contato", "/trabalhe-conosco"],
        after: [
            "/",
            "/sobre",
            "/servicos/institucional",
            "/servicos/landing-page",
            "/servicos/sistemas",
            "/servicos/automacoes",
            "/contato",
            "/trabalhe-conosco",
            "/politica-de-privacidade",
            "/termos-de-uso",
        ],
    }),
    company: define({
        reason: "Os dados da empresa passam a dizer a cidade, a região atendida e os serviços, para buscadores e assistentes de IA.",
        before: { types: ["Organization"], city: null, areas: [] as string[] },
        after: {
            types: ["Organization", "ProfessionalService"],
            city: "Ituiutaba",
            areas: ["Ituiutaba", "Uberlândia", "Triângulo Mineiro", "Brasil"],
        },
    }),
    regionQuestion: define({
        reason: "A home ganha uma pergunta sobre a cidade e a região atendida.",
        before: "",
        after: "Onde a WizeCode fica e quais regiões atende?",
    }),
    homeSnapshots: define({
        reason: "A pergunta sobre a região deixa a home mais alta que a do site antigo.",
        before: "",
        after: "-new",
    }),
    privacyPolicySnapshots: define({
        reason: "A política de privacidade passa a descrever as ferramentas e os dados do site novo (#86, Documentação; #92). Os termos de uso não mudam.",
        before: "",
        after: "-new",
    }),
}

type Differences = typeof differences

/** Value expected from the site; the report shows the difference was used. */
export function expected<K extends keyof Differences>(
    id: K
): Differences[K]["after"] {
    const difference = differences[id]
    test.info().annotations.push({
        type: "expected-difference",
        description: `${id}: ${difference.reason}`,
    })
    return difference.after
}
