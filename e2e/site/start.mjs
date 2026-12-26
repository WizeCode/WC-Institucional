// Builds the Preview of the site and serves it in the Workers runtime, built as
// Workers Builds does, with fake destinations. The process environment has
// priority over `.dev.vars`, so real values there never win.
//
//   npm run e2e:site                  build and serve
//   npm run e2e:site -- --skip-build  reuse the last build made by this script
import { spawn } from "node:child_process"
import { access, readFile, writeFile } from "node:fs/promises"
import {
    FAKE_SECRET,
    NO_EMAIL_URL,
    REJECT_URL,
    SITE_URL,
    STUB_URL,
} from "./ports.mjs"
import { startStub } from "./stub.mjs"

// https://developers.cloudflare.com/turnstile/troubleshooting/testing/
const TURNSTILE = {
    secretPasses: "1x0000000000000000000000000000000AA",
    secretFails: "2x0000000000000000000000000000000AA",
}
const ASTRO_OUTPUT = ".cloudflare/output/v1/config.json"
const WORKER_CONFIG = ".cloudflare/output/v1/workers/default/worker.config.json"

const env = {
    ...process.env,
    NODE_ENV: "production",
    N8N_WEBHOOK_URL: `${STUB_URL}/webhook`,
    N8N_WEBHOOK_SECRET: FAKE_SECRET,
    TURNSTILE_SECRET_KEY: TURNSTILE.secretPasses,
}

const skipBuild =
    process.argv.includes("--skip-build") || !!process.env.E2E_SKIP_BUILD

const children = []
function stop(code) {
    for (const child of children) child.kill()
    process.exit(code)
}
process.on("SIGINT", () => stop(0))
process.on("SIGTERM", () => stop(0))

async function waitFor(url) {
    for (let attempt = 0; attempt < 120; attempt++) {
        const response = await fetch(url).catch(() => null)
        if (response?.ok) return
        await new Promise((done) => setTimeout(done, 250))
    }
    throw new Error(`${url} não respondeu`)
}

/** One instance of the Worker, with its own secrets. */
async function servePreview(url, extraEnv = {}) {
    // A Preview refuses any webhook that is not of the staging flow.
    const webhook = `${STUB_URL}/webhook/staging`
    const child = spawn(process.execPath, ["e2e/site/preview.mjs", url], {
        env: { ...env, N8N_WEBHOOK_URL: webhook, ...extraEnv },
        stdio: ["ignore", "inherit", "inherit"],
    })
    children.push(child)
    child.on("exit", () => {
        console.error(`[e2e] o site em ${url} parou`)
        stop(1)
    })
    await waitFor(`${url}/contato`)
}

/**
 * An instance whose e-mail binding only accepts another recipient. The file is
 * read when it starts, so the original goes back before the others.
 */
async function serveWithoutEmail(url) {
    const original = await readFile(WORKER_CONFIG, "utf8")
    const config = JSON.parse(original)
    config.env.EMAIL.destinationAddress = "another-mailbox@example.com"
    await writeFile(WORKER_CONFIG, JSON.stringify(config))
    try {
        await servePreview(url)
    } finally {
        await writeFile(WORKER_CONFIG, original)
    }
}

async function build() {
    const child = spawn(
        process.execPath,
        ["node_modules/astro/bin/astro.mjs", "build"],
        {
            env: { ...env, CLOUDFLARE_PREVIEW_BUILD: "true" },
            stdio: ["ignore", "inherit", "inherit"],
        }
    )
    children.push(child)
    if ((await new Promise((done) => child.on("exit", done))) !== 0) stop(1)
}

await startStub(STUB_URL)
if (skipBuild) await access(ASTRO_OUTPUT)
else await build()
await serveWithoutEmail(NO_EMAIL_URL)
await servePreview(REJECT_URL, {
    TURNSTILE_SECRET_KEY: TURNSTILE.secretFails,
})
// Last: `run.mjs` takes this address answering as everything being ready.
await servePreview(SITE_URL)
console.log(`[e2e] pronto: site ${SITE_URL}, simulador ${STUB_URL}`)
process.send?.("ready")
