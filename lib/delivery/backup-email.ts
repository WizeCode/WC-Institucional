import type { EmailMessage } from "@/lib/email"
import type { Submission } from "./types"

const SUBJECTS: Record<Submission["form"], string> = {
    contato: "Contato pelo site",
    "trabalhe-conosco": "Candidatura pelo site",
}

const INTRO =
    "O n8n não confirmou este envio, então ele pode não estar na planilha. Confira antes de cadastrar: em caso de demora, o n8n pode ter recebido mesmo assim."

/** Every field under the name it has in the spreadsheet, plus the attachment. */
export async function backupEmail({
    form,
    fields,
    attachment,
}: Submission): Promise<EmailMessage> {
    const lines = Object.entries(fields).map(
        // Indented, so a line typed by the visitor never looks like a field.
        ([name, value]) => `${name}: ${value.replace(/\r?\n/g, "\n    ")}`
    )
    return {
        subject: `${SUBJECTS[form]}: ${fields.nome.replace(/\s+/g, " ")}`,
        text: `${INTRO}\n\n${lines.join("\n")}\n`,
        replyTo: fields.email,
        ...(attachment
            ? {
                  attachments: [
                      {
                          filename: attachment.file.name,
                          type: attachment.file.type,
                          content: await attachment.file.arrayBuffer(),
                      },
                  ],
              }
            : {}),
    }
}
