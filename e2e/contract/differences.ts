import { test } from "@playwright/test"
import { target } from "../support/env"

interface Difference<T> {
    /** Why the two sites differ, and where that was decided. */
    reason: string
    current: T
    new: T
}

const define = <T>(difference: Difference<T>) => difference

/**
 * Every place where the new site is allowed to differ from the current one.
 * A difference that is not listed here is a regression. Both values are
 * asserted: `E2E_TARGET` picks which one applies.
 */
export const differences = {
    mobileMenuNames: define<{ open: string | null; close: string }>({
        reason: "No celular, o ícone que abre o menu não tinha nome nem papel de botão, e o de fechar tinha nome em inglês. O site novo corrige os dois, sem mudar o visual (#91).",
        current: { open: null, close: "Close" },
        new: { open: "Abrir menu", close: "Fechar menu" },
    }),
    carouselNames: define({
        reason: "Os botões do carrossel tinham nome em inglês. O site novo usa português, sem mudar o visual (#93).",
        current: { previous: "Previous slide", next: "Next slide" },
        new: { previous: "Case anterior", next: "Próximo case" },
    }),
    stackTitle: define({
        reason: "O título da seção de tecnologias tinha um acento errado (#93).",
        current: "Técnologias confiáveis",
        new: "Tecnologias confiáveis",
    }),
    landingPagePicture: define({
        reason: "A imagem de Landing Page na seção de Serviços aponta para um arquivo que não existe. O site novo mostra a imagem certa (#93).",
        current: "quebrada",
        new: "carregada",
    }),
    contactUtm: define({
        reason: "O contato passa a levar a UTM da sessão (#86, Formulários).",
        current: false,
        new: true,
    }),
    backupChannel: define<"posthog" | "email">({
        reason: "O backup dos envios sai do PostHog e vira e-mail (#86, Formulários).",
        current: "posthog",
        new: "email",
    }),
    backupKeepsResume: define({
        reason: "O e-mail de backup leva o PDF; o PostHog só guarda nome e tamanho (#86).",
        current: false,
        new: true,
    }),
    failureOffersWhatsapp: define({
        reason: "A falha total passa a oferecer um link para o WhatsApp (#86, Formulários).",
        current: false,
        new: true,
    }),
    consentText: define({
        reason: "O aceite da Candidatura passa a dizer a finalidade e os prazos, em texto aprovado pelo Pedro (#96).",
        current: { before: "Li e concordo com a ", after: "." },
        new: {
            before: "Autorizo a WizeCode a guardar meus dados e meu currículo no banco de talentos, pelos prazos da ",
            after: " (24 meses após o último contato, com revisão semestral), para falar comigo sobre oportunidades.",
        },
    }),
    consentError: define({
        reason: "A mensagem de quem não marca o aceite acompanha o texto novo (#96).",
        current: "É necessário aceitar a política de privacidade",
        new: "É necessário autorizar o uso dos seus dados",
    }),
    areaAfterSuccess: define({
        reason: "Depois do envio, os seletores da Candidatura ficavam vazios, mas ainda mostravam a última escolha. O site novo volta ao texto inicial (#96).",
        current: "Design",
        new: "Selecione uma área",
    }),
    fakePdfRefused: define({
        reason: "O site novo confere o conteúdo do currículo. O atual confia no tipo declarado (#96).",
        current: false,
        new: true,
    }),
    themeShortcutInSelect: define({
        reason: "No campo Tipo de serviço, a tecla D pula para a opção com essa letra e, no site atual, também troca o tema. O site novo não troca o tema em nenhum campo (#91, #94).",
        current: true,
        new: false,
    }),
    sitemapPaths: define({
        reason: "O sitemap passa a listar todas as páginas indexáveis (#86, SEO).",
        current: ["/", "/contato", "/trabalhe-conosco"],
        new: [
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
    privacyPolicySnapshots: define({
        reason: "A política de privacidade passa a descrever as ferramentas e os dados do site novo (#86, Documentação; #92). Os termos de uso não mudam.",
        current: "",
        new: "-new",
    }),
}

type Differences = typeof differences

/** Value expected from the site under test; the report shows it was used. */
export function expected<K extends keyof Differences>(
    id: K
): Differences[K]["current"] | Differences[K]["new"] {
    const difference = differences[id]
    test.info().annotations.push({
        type: "expected-difference",
        description: `${id}: ${difference.reason}`,
    })
    return difference[target]
}
