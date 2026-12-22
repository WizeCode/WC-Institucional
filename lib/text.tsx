import React from "react"
import { parseRich } from "@/lib/rich"

/**
 * Converte os marcadores de uma string em elementos:
 * `*texto*` vira `<span className="text-accent">` e `_texto_` vira `<em>`.
 *
 * Serve para manter títulos e descrições como **texto puro** nos arquivos
 * `.data.ts` (sem JSX, prontos para um futuro CMS) e deixar o realce como
 * decisão da camada de apresentação.
 *
 * Os marcadores não aninham: `*_texto_*` não vira span + em.
 *
 * @example
 * rich("A *vitrine* da sua empresa")
 * // → A <span className="text-accent">vitrine</span> da sua empresa
 *
 * @example
 * rich("Soluções escaláveis – _com a clareza de quem domina o processo._")
 * // → Soluções escaláveis – <em>com a clareza de quem domina o processo.</em>
 */
export function rich(text: string): React.ReactNode {
    return parseRich(text).map(({ text: part, mark }, i) => {
        if (mark === "accent") {
            return (
                <span key={i} className="text-accent">
                    {part}
                </span>
            )
        }
        if (mark === "em") return <em key={i}>{part}</em>
        return part
    })
}
