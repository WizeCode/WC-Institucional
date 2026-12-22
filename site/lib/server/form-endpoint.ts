import type { APIRoute } from "astro"
import type { z } from "zod"
import { deliver, type Submission } from "@/lib/delivery"
import { refuseToken } from "@/lib/turnstile/verify"
import type { FormFailure, FormResult } from "@/site/lib/forms"
import { securityHeaders } from "@/site/lib/security-headers"
import { isPreview, log, readFormsConfig } from "./config"

interface FormEndpoint<Schema extends z.ZodType> {
    form: Submission["form"]
    contentType: "application/json" | "multipart/form-data"
    /** Larger requests are refused; see `readBody`. */
    maxBytes: number
    /** Splits the body into the Turnstile token and the data to validate. */
    read: (body: Response) => Promise<{ token: unknown; data: unknown }>
    schema: Schema
    toSubmission: (data: z.output<Schema>) => Omit<Submission, "form">
}

const STATUS: Record<FormFailure, number> = {
    invalid: 400,
    security: 403,
    failed: 502,
    unavailable: 503,
}

function answer(result: FormResult, status: number, extra?: HeadersInit) {
    return Response.json(result, {
        status,
        headers: {
            "Cache-Control": "no-store",
            // These responses do not go through `_headers`.
            ...securityHeaders({ isPreview }),
            ...(extra as Record<string, string>),
        },
    })
}

const refuse = (reason: FormFailure, status = STATUS[reason]) =>
    answer({ success: false, reason }, status)

/**
 * `null` when the request is too large. The size declared by the client is not
 * trusted: counts what arrives. A request up to twice the limit is received to
 * the end, without being kept: answering in the middle of an upload breaks the
 * connection, and the sender may never see the answer.
 */
async function readBody(request: Request, maxBytes: number) {
    const cutAt = maxBytes * 2
    if (Number(request.headers.get("content-length")) > cutAt) return null
    if (!request.body) return new Blob()
    const chunks: Uint8Array<ArrayBuffer>[] = []
    let size = 0
    for await (const chunk of request.body as unknown as AsyncIterable<
        Uint8Array<ArrayBuffer>
    >) {
        size += chunk.byteLength
        if (size > cutAt) return null
        if (size > maxBytes) chunks.length = 0
        else chunks.push(chunk)
    }
    return size > maxBytes ? null : new Blob(chunks)
}

/**
 * Route that receives a form: validates, checks Turnstile, then delivers.
 *
 * ```ts
 * export const prerender = false
 * export const ALL = formEndpoint({ form: "contato", … })
 * ```
 */
export function formEndpoint<Schema extends z.ZodType>({
    form,
    contentType,
    maxBytes,
    read,
    schema,
    toSubmission,
}: FormEndpoint<Schema>): APIRoute {
    async function handle(request: Request) {
        if (request.method !== "POST")
            return answer({ success: false, reason: "invalid" }, 405, {
                Allow: "POST",
            })
        // Browsers always send it in a POST; other sites cannot fake it.
        if (request.headers.get("origin") !== new URL(request.url).origin)
            return refuse("invalid", 403)
        const type = request.headers.get("content-type") ?? ""
        if (type.split(";")[0].trim().toLowerCase() !== contentType)
            return refuse("invalid", 415)
        const body = await readBody(request, maxBytes)
        if (!body) return refuse("invalid", 413)

        const input = await read(
            new Response(body, { headers: { "Content-Type": type } })
        ).catch(() => null)
        const parsed = await schema.safeParseAsync(input?.data)
        if (!input || !parsed.success) return refuse("invalid")

        const config = readFormsConfig()
        if (!config) return refuse("unavailable")

        const token = typeof input.token === "string" ? input.token : ""
        const refusal = await refuseToken(token, config.turnstileSecret)
        if (refusal) {
            log("turnstile_refused", { form, reason: refusal })
            return refuse("security")
        }

        const delivered = await deliver(
            { form, ...toSubmission(parsed.data) },
            config.destinations
        )
        return delivered ? answer({ success: true }, 200) : refuse("failed")
    }

    return async ({ request }) => {
        try {
            return await handle(request)
        } catch (error) {
            log("unexpected_error", {
                form,
                reason: error instanceof Error ? error.name : "unknown",
            })
            return refuse("failed", 500)
        }
    }
}
