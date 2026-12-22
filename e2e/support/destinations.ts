import { createHash, randomUUID } from "node:crypto"
import { FAKE_SECRET } from "../site/ports.mjs"
import { noEmailURL, rejectURL, stubURL } from "./env"
import { expect, test } from "./test"
import { submissionBlock } from "./submission-guard"

type Behaviour = "ok" | "error" | "down"

export interface Scenario {
    n8n?: Behaviour
    /**
     * Where a submission goes when n8n does not accept it. Only the current
     * site's: in the new one, open the page at `noEmailURL`.
     */
    backup?: Behaviour
    delayMs?: number
}

interface ReceivedFile {
    /** Name and type are not kept by the simulated mailbox. */
    name?: string
    type?: string
    size: number
    sha256: string
}

interface Delivery {
    destination: "n8n" | "backup"
    path?: string
    secret?: string
    contentType?: string
    fields: Record<string, unknown>
    files?: Record<string, ReceivedFile>
}

/** Every visitor is unique: the stub tells parallel tests apart by e-mail. */
export const uniqueEmail = () => `e2e-${randomUUID()}@example.com`

export const sha256 = (bytes: Buffer) =>
    createHash("sha256").update(bytes).digest("hex")

/**
 * Call at the top of every describe that submits a form. Refuses production
 * with a failure; skips, in plain sight, when there is no simulated n8n.
 */
export function requireSubmission(baseURL: string | undefined) {
    const block = submissionBlock(baseURL!)
    if (block) throw new Error(block)
    test.skip(!stubURL, "E2E_STUB_URL ausente: sem n8n simulado para conferir.")
}

export { noEmailURL, rejectURL }

export async function setScenario(email: string, scenario: Scenario) {
    const response = await fetch(`${stubURL}/control/scenario`, {
        method: "POST",
        body: JSON.stringify({ email, ...scenario }),
    })
    expect(response.ok).toBe(true)
}

async function records(email: string): Promise<Delivery[]> {
    const query = new URLSearchParams({ email })
    const response = await fetch(`${stubURL}/control/records?${query}`)
    return response.json()
}

/** What n8n received from this visitor. */
export async function deliveries(email: string, path: string) {
    const received = (await records(email)).filter(
        ({ destination }) => destination === "n8n"
    )
    for (const delivery of received) {
        expect(delivery.path).toBe(path)
        expect(delivery.secret).toBe(FAKE_SECRET)
    }
    return received
}

/**
 * The only backup of this visitor, whole. The simulated mailbox writes the text
 * and the attachment one after the other, even after the site has answered.
 */
export async function backupWithFile(email: string) {
    await expect
        .poll(async () => (await backups(email))[0]?.files?.curriculo.size)
        .toBeGreaterThan(0)
    return onlyBackup(email)
}

export async function onlyBackup(email: string) {
    const kept = await backups(email)
    expect(kept).toHaveLength(1)
    return kept[0]
}

/** What the backup kept from this visitor: an event or an e-mail. */
export async function backups(email: string) {
    return (await records(email)).filter(
        ({ destination }) => destination === "backup"
    )
}
