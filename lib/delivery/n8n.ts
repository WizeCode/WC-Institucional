import type { Submission, Webhook } from "./types"

const TIMEOUT_MS = 8_000
/** The file has to travel, and be read, before n8n answers. */
const ATTACHMENT_TIMEOUT_MS = 20_000

/** Resolves with why n8n did not accept the submission, or `null` if it did. */
export async function sendToN8n(
    { form, fields, attachment }: Submission,
    { url, secret }: Webhook
): Promise<string | null> {
    const headers = new Headers({ "x-webhook-secret": secret })
    let body: BodyInit
    if (attachment) {
        body = new FormData()
        for (const [name, value] of Object.entries(fields))
            body.append(name, value)
        body.append(attachment.field, attachment.file, attachment.file.name)
    } else {
        headers.set("Content-Type", "application/json")
        body = JSON.stringify(fields)
    }

    try {
        const response = await fetch(`${url}/${form}`, {
            method: "POST",
            headers,
            body,
            // Following a redirect would hand the data to another address.
            redirect: "manual",
            signal: AbortSignal.timeout(
                attachment ? ATTACHMENT_TIMEOUT_MS : TIMEOUT_MS
            ),
        })
        // The body may repeat the visitor's data: read nothing, log nothing.
        await response.body?.cancel()
        return response.ok ? null : `http_${response.status}`
    } catch (error) {
        return error instanceof Error && error.name === "TimeoutError"
            ? "timeout"
            : "network"
    }
}
