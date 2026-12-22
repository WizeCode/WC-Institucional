import type { EmailSender } from "@/lib/email"
import { backupEmail } from "./backup-email"
import { sendToN8n } from "./n8n"
import type { Submission, Webhook } from "./types"

const EMAIL_TIMEOUT_MS = 10_000
const ATTACHMENT_EMAIL_TIMEOUT_MS = 20_000

export interface Destinations {
    webhook: Webhook
    email: EmailSender
    /** Receives codes only, never what the visitor typed. */
    log: (event: string, details: Record<string, string>) => void
}

/** Adapters may repeat an address in the message of an error. */
function errorCode(error: unknown) {
    if (!(error instanceof Error)) return "unknown"
    const { code } = error as { code?: unknown }
    return typeof code === "string" ? code : error.name
}

function withTimeout(work: Promise<void>, timeoutMs: number) {
    let timer: ReturnType<typeof setTimeout>
    const limit = new Promise<never>((_, reject) => {
        timer = setTimeout(
            () => reject(new DOMException("", "TimeoutError")),
            timeoutMs
        )
    })
    return Promise.race([work, limit]).finally(() => clearTimeout(timer))
}

/**
 * Delivers a submission that was already validated: n8n first and, when it does
 * not accept in time, an e-mail to the team with everything it had. `true` when
 * either one accepted.
 */
export async function deliver(
    submission: Submission,
    { webhook, email, log }: Destinations
): Promise<boolean> {
    const { form } = submission
    const reason = await sendToN8n(submission, webhook)
    if (!reason) return true
    log("n8n_failed", { form, reason })

    try {
        await withTimeout(
            backupEmail(submission).then(email.send),
            submission.attachment
                ? ATTACHMENT_EMAIL_TIMEOUT_MS
                : EMAIL_TIMEOUT_MS
        )
        log("backup_sent", { form })
        return true
    } catch (error) {
        log("backup_failed", { form, reason: errorCode(error) })
        return false
    }
}

export type { Submission, Webhook } from "./types"
