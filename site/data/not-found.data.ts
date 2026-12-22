import type { NotFoundData } from "@/site/components/templates/not-found.astro"

export const metadata = {
    title: "Página não encontrada",
}

export const content: NotFoundData = {
    code: "404",
    title: "Página não encontrada",
    description:
        "O endereço que você procurou não existe ou foi movido. Que tal voltar para a página inicial?",
    link: { label: "Voltar para o início", href: "/" },
}
