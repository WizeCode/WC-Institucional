import type { UnderConstructionData } from "@/site/components/templates/under-construction.astro"

export const metadata = {
    title: "Cases",
}

export const content: UnderConstructionData = {
    badge: "/ Em construção",
    title: "Cases *em construção*.",
    description:
        "Estamos construindo esta página com o mesmo cuidado que dedicamos aos projetos dos nossos clientes – _ela ficará pronta muito em breve._",
    primaryLink: { label: "Voltar para o início", href: "/" },
    secondaryLink: { label: "Fale com nossa equipe", href: "/contato" },
}

export const terminal = {
    command: "$ wizecode build --page",
    lines: [
        { text: "✔ design aprovado" },
        { text: "✔ conteúdo em produção" },
        { text: "⟳ compilando experiência...", tone: "warning" as const },
        { text: "> disponível em breve", tone: "muted" as const },
    ],
}
