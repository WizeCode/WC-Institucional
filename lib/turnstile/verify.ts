const SITEVERIFY = "https://challenges.cloudflare.com/turnstile/v0/siteverify"
const TIMEOUT_MS = 5_000

/**
 * Resolves with why the token was refused, or `null` when it is valid. A token
 * is valid once, so the same request sent twice is only delivered once.
 */
export async function refuseToken(
    token: string,
    secret: string
): Promise<string | null> {
    if (!token) return "missing-token"
    try {
        const response = await fetch(SITEVERIFY, {
            method: "POST",
            body: new URLSearchParams({ secret, response: token }),
            signal: AbortSignal.timeout(TIMEOUT_MS),
        })
        const result = (await response.json()) as {
            success?: boolean
            "error-codes"?: string[]
        }
        if (result.success === true) return null
        return result["error-codes"]?.join(",") || "refused"
    } catch {
        return "siteverify-unavailable"
    }
}
