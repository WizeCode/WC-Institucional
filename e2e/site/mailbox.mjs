// The mailbox of the backup e-mails. The local Workers runtime does not send
// what goes through the e-mail binding: it writes each message to these files.
import { createHash } from "node:crypto"
import { glob, readFile } from "node:fs/promises"
import path from "node:path"

const TEXTS = ".cloudflare/tmp/email/*/email-text/*.txt"

/** `name: value` lines; the next lines of a long value are indented. */
function parseFields(text) {
    const fields = {}
    let last
    for (const line of text.trimEnd().split("\n")) {
        const [, name, value] = line.match(/^([a-z_]+): (.*)$/) ?? []
        if (name) fields[(last = name)] = value
        else if (last) fields[last] += `\n${line.replace(/^ {4}/, "")}`
    }
    return fields
}

async function readAttachment(textFile) {
    const id = path.basename(textFile, ".txt")
    const folder = path.join(textFile, "../../email-attachment")
    for await (const file of glob(`${folder}/${id}-1.*`)) {
        const bytes = await readFile(file)
        return {
            size: bytes.length,
            sha256: createHash("sha256").update(bytes).digest("hex"),
        }
    }
}

/** Backup e-mails about this visitor. */
export async function readMailbox(email) {
    const messages = []
    for await (const file of glob(TEXTS)) {
        const fields = parseFields(await readFile(file, "utf8"))
        if (fields.email !== email) continue
        const attachment = await readAttachment(file)
        messages.push({
            destination: "backup",
            email,
            fields,
            ...(attachment ? { files: { curriculo: attachment } } : {}),
        })
    }
    return messages
}
