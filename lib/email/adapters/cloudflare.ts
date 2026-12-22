import type { EmailMessage, EmailSender } from "../types"

/** The part of the Worker's `send_email` binding used here. */
export interface CloudflareEmailBinding {
    send(message: {
        from: { email: string; name: string }
        to: string
        replyTo?: string
        subject: string
        text: string
        attachments?: {
            filename: string
            type: string
            disposition: "attachment"
            content: ArrayBuffer
        }[]
    }): Promise<unknown>
}

interface Addresses {
    from: { email: string; name: string }
    to: string
}

/** Cloudflare Email Sending. The binding itself also restricts both addresses. */
export function cloudflareEmail(
    binding: CloudflareEmailBinding,
    { from, to }: Addresses
): EmailSender {
    return {
        async send({ attachments, ...message }: EmailMessage) {
            await binding.send({
                ...message,
                from,
                to,
                ...(attachments?.length
                    ? {
                          attachments: attachments.map((attachment) => ({
                              ...attachment,
                              disposition: "attachment" as const,
                          })),
                      }
                    : {}),
            })
        },
    }
}
