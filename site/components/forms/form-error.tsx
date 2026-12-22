import type { FormFailure } from "@/site/lib/forms"

export interface FormErrorData {
    messages: Record<FormFailure, string>
    whatsapp: { text: string; link: string; href: string }
}

/** Why the form was not sent and, when it is not up to the visitor, WhatsApp. */
export function FormError({
    data: { messages, whatsapp },
    reason,
}: {
    data: FormErrorData
    reason: FormFailure
}) {
    const notUpToVisitor = reason === "failed" || reason === "unavailable"
    return (
        <div role="alert" className="space-y-1 text-sm text-destructive">
            <p>{messages[reason]}</p>
            {notUpToVisitor && (
                <p>
                    {whatsapp.text}
                    <a
                        href={whatsapp.href}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="font-medium underline underline-offset-4"
                    >
                        {whatsapp.link}
                    </a>
                    .
                </p>
            )}
        </div>
    )
}
