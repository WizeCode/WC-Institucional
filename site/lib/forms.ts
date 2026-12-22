import { getStoredUtm } from "@/lib/attribution/utm"

/** Why the server refused; each form maps it to a text in its `.data.ts`. */
export type FormFailure = "invalid" | "security" | "unavailable" | "failed"

export type FormResult =
    | { success: true }
    | { success: false; reason: FormFailure }

/** Above everything the server may wait for: Turnstile, n8n and e-mail. */
const TIMEOUT_MS = 30_000
/** Same, plus the upload of 5 MB in a slow mobile network. */
export const UPLOAD_TIMEOUT_MS = 180_000

/** Sends a form to its route in the Worker. Never rejects. */
export async function postForm(
    url: string,
    body: BodyInit,
    headers?: HeadersInit,
    timeoutMs = TIMEOUT_MS
): Promise<FormResult> {
    try {
        const response = await fetch(url, {
            method: "POST",
            headers,
            body,
            signal: AbortSignal.timeout(timeoutMs),
        })
        const result = (await response.json()) as FormResult
        // An error page of the network in between is not an answer of the form.
        if (result.success === true || "reason" in result) return result
    } catch {
        // No connection, timeout or something that is not JSON.
    }
    return { success: false, reason: "failed" }
}

/** UTM of the session, or empty values when the browser blocks storage. */
export function readUtm() {
    try {
        const { utm_source, utm_medium, utm_campaign } = getStoredUtm()
        return { utm_source, utm_medium, utm_campaign }
    } catch {
        return { utm_source: "", utm_medium: "", utm_campaign: "" }
    }
}
