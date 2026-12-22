/** `*destaque*` → accent; `_ênfase_` → em. */
const MARKERS = /(\*[^*]+\*|_[^_]+_)/g

export interface RichPart {
    text: string
    mark?: "accent" | "em"
}

/**
 * Splits a marked string into parts, without choosing how they are rendered.
 * Shared by `rich` (React, `lib/text.tsx`) and `<RichText>` (Astro).
 */
export function parseRich(text: string): RichPart[] {
    return text
        .split(MARKERS)
        .filter(Boolean)
        .map((part) => {
            if (part.length > 2 && part.startsWith("*") && part.endsWith("*"))
                return { text: part.slice(1, -1), mark: "accent" }
            if (part.length > 2 && part.startsWith("_") && part.endsWith("_"))
                return { text: part.slice(1, -1), mark: "em" }
            return { text: part }
        })
}
