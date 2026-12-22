import { siteContact } from "@/lib/social"
import type { FormErrorData } from "@/site/components/forms/form-error"
import type { SecurityCheckData } from "@/site/components/forms/security-check"

const TURNSTILE_DOMAIN = "challenges.cloudflare.com"

/** Shared by every form of the site. */
export const securityCheck: SecurityCheckData = {
    checking: "Verificando segurança...",
    errorCode: "Código do erro:",
    failures: {
        blocked: {
            title: "A verificação de segurança foi bloqueada.",
            howToFix: `Isso costuma ser causado por uma extensão de bloqueio de anúncios, uma VPN ou um firewall. Libere o domínio ${TURNSTILE_DOMAIN} e recarregue a página, ou tente por uma janela anônima.`,
        },
        browser: {
            title: "Seu navegador não é compatível com a verificação de segurança.",
            howToFix:
                "Atualize o navegador para a versão mais recente, ou abra esta página no Chrome, Firefox ou Edge.",
        },
        error: {
            title: "Não conseguimos concluir a verificação de segurança.",
            howToFix: `Recarregue a página e tente novamente. Se o erro continuar, libere o domínio ${TURNSTILE_DOMAIN} nas suas extensões de bloqueio ou use outro navegador.`,
        },
    },
}

export const formError: FormErrorData = {
    messages: {
        invalid: "Dados inválidos.",
        security: `Falha na verificação de segurança. Seus dados foram mantidos: espere o botão liberar e envie de novo. Se continuar, recarregue a página, libere o domínio ${TURNSTILE_DOMAIN} nas suas extensões de bloqueio ou use outro navegador.`,
        unavailable: "Serviço indisponível.",
        failed: "Erro ao enviar. Tente novamente.",
    },
    whatsapp: {
        text: "Se preferir, ",
        link: "fale com a gente pelo WhatsApp",
        href: siteContact.whatsapp.href,
    },
}
