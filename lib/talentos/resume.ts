import { CURRICULO_ACCEPT } from "@/lib/talentos/schema"

const FALLBACK_NAME = "curriculo"
const MAX_NAME_LENGTH = 100

/**
 * Whether the content starts as a PDF: extension and declared type are only
 * what the sender says. Some generators write a BOM or blanks before it.
 */
export async function hasPdfSignature(file: Blob): Promise<boolean> {
    const start = new Uint8Array(await file.slice(0, 1024).arrayBuffer())
    return /^(?:\xEF\xBB\xBF)?\s*%PDF-/.test(String.fromCharCode(...start))
}

/** Same content under a name that is safe in a header, a disk and an e-mail. */
export function withSafeName(file: File): File {
    const name = file.name
        .normalize("NFC")
        // Controls and invisible marks, which can disguise the extension.
        .replace(/[\p{C}\p{Zl}\p{Zp}]/gu, "")
        .replace(/[\\/:*?"<>|;%]/g, "-")
        .replace(/\.pdf$/i, "")
        .replace(/^[.\s]+|[.\s]+$/g, "")
    const short = [...name].slice(0, MAX_NAME_LENGTH).join("").trim()
    return new File([file], `${short || FALLBACK_NAME}.pdf`, {
        type: CURRICULO_ACCEPT,
    })
}
