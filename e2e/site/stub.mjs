// Simulated destinations of the forms: n8n and the backup (PostHog
// in the current site, e-mail in the new one).
// Behaviour is chosen per e-mail address, so parallel tests never interfere.
import { createHash } from "node:crypto"
import { createServer } from "node:http"
import { readMailbox } from "./mailbox.mjs"

let servedTarget
const records = []
const scenarios = new Map()

const CORS = {
    "Access-Control-Allow-Origin": "*",
    "Access-Control-Allow-Headers": "*",
}

async function readBody(request) {
    const chunks = []
    for await (const chunk of request) chunks.push(chunk)
    return Buffer.concat(chunks)
}

async function parseMultipart(body, contentType) {
    const form = await new Response(body, {
        headers: { "Content-Type": contentType },
    }).formData()
    const fields = {}
    const files = {}
    for (const [key, value] of form.entries()) {
        if (typeof value === "string") {
            fields[key] = value
            continue
        }
        const bytes = Buffer.from(await value.arrayBuffer())
        files[key] = {
            name: value.name,
            type: value.type,
            size: bytes.length,
            sha256: createHash("sha256").update(bytes).digest("hex"),
        }
    }
    return { fields, files }
}

function reply(response, status, data = {}) {
    response.writeHead(status, { ...CORS, "Content-Type": "application/json" })
    response.end(JSON.stringify(data))
}

/** "ok" accepts, "error" answers 500, "down" drops the connection. */
function behave(response, behaviour = "ok") {
    if (behaviour === "down") return response.destroy()
    reply(response, behaviour === "error" ? 500 : 200)
}

async function handle(request, response) {
    const { pathname, searchParams } = new URL(request.url, "http://stub")
    const contentType = request.headers["content-type"] ?? ""

    if (request.method === "OPTIONS") return reply(response, 204)
    if (pathname === "/control/health")
        return reply(response, 200, { target: servedTarget })
    if (pathname === "/control/records") {
        const email = searchParams.get("email")
        return reply(response, 200, [
            ...records.filter((item) => item.email === email),
            ...(servedTarget === "new" ? await readMailbox(email) : []),
        ])
    }

    const body = await readBody(request)

    if (pathname === "/control/scenario") {
        const { email, ...scenario } = JSON.parse(body)
        scenarios.set(email, scenario)
        return reply(response, 200)
    }

    if (request.method === "POST" && pathname.startsWith("/webhook/")) {
        const { fields, files } = contentType.startsWith("multipart/")
            ? await parseMultipart(body, contentType)
            : { fields: JSON.parse(body), files: {} }
        const scenario = scenarios.get(fields.email) ?? {}
        records.push({
            destination: "n8n",
            // The new site only accepts a staging webhook while it is a Preview.
            path: pathname.replace(/^\/webhook(\/staging)?/, ""),
            email: fields.email,
            secret: request.headers["x-webhook-secret"],
            contentType,
            fields,
            files,
        })
        if (scenario.delayMs)
            await new Promise((done) => setTimeout(done, scenario.delayMs))
        return behave(response, scenario.n8n)
    }

    if (request.method === "POST" && pathname === "/posthog/capture/") {
        const event = JSON.parse(body)
        records.push({
            destination: "backup",
            email: event.distinct_id,
            fields: event.properties,
        })
        return behave(response, scenarios.get(event.distinct_id)?.backup)
    }

    // Browser analytics SDK: swallow everything.
    if (pathname.startsWith("/posthog/")) return reply(response, 200)
    reply(response, 404)
}

/** `target` is the site running beside the stub: `current` or `new`. */
export function startStub(url, target) {
    servedTarget = target
    const { hostname, port } = new URL(url)
    const server = createServer((request, response) => {
        handle(request, response).catch((error) => {
            console.error("[stub]", error)
            if (!response.headersSent) reply(response, 400)
        })
    })
    return new Promise((resolve, reject) => {
        server.once("error", reject)
        server.listen(Number(port), hostname, () => resolve(server))
    })
}
