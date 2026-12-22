/** `**texto**` is bold; `[texto](/caminho)` is a link. They do not nest. */
const MARKERS = /(\*\*[^*]+\*\*|\[[^\]]+\]\([^)]+\))/g
const LINK = /^\[([^\]]+)\]\(([^)]+)\)$/

export interface LegalTextPart {
    text: string
    strong?: boolean
    href?: string
}

/**
 * Splits a marked string into parts. Legal texts need bold and links, which
 * the accent markers of `parseRich` do not cover.
 */
export function parseLegalText(text: string): LegalTextPart[] {
    return text
        .split(MARKERS)
        .filter(Boolean)
        .map((part) => {
            if (part.startsWith("**") && part.endsWith("**"))
                return { text: part.slice(2, -2), strong: true }
            const link = LINK.exec(part)
            return link ? { text: link[1], href: link[2] } : { text: part }
        })
}
