// Builds and serves one of the sites in production mode with fake destinations.
// Real values in .env.local never win: the process environment has priority.
// E2E_TARGET picks the site: `current` is Next (default), `new` is Astro.
//
//   npm run e2e:site                  build and serve
//   npm run e2e:site -- --skip-build  reuse the last build made by this script
import { spawn } from "node:child_process"
import { access, readFile, rm, writeFile } from "node:fs/promises"
import { pages } from "../contract/pages.ts"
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
    siteKeyPasses: "1x00000000000000000000AA",
    secretPasses: "1x0000000000000000000000000000000AA",
    secretFails: "2x0000000000000000000000000000000AA",
}
const NEXT = "node_modules/next/dist/bin/next"
const MARKER = ".next/e2e-build"
const ASTRO_OUTPUT = ".cloudflare/output/v1/config.json"
const WORKER_CONFIG = ".cloudflare/output/v1/workers/default/worker.config.json"

const env = {
    ...process.env,
    NODE_ENV: "production",
    N8N_WEBHOOK_URL: `${STUB_URL}/webhook`,
    N8N_WEBHOOK_SECRET: FAKE_SECRET,
    NEXT_PUBLIC_POSTHOG_PROJECT_TOKEN: "e2e-fake-token",
    NEXT_PUBLIC_POSTHOG_HOST: `${STUB_URL}/posthog`,
    NEXT_PUBLIC_TURNSTILE_SITE_KEY: TURNSTILE.siteKeyPasses,
    TURNSTILE_SECRET_KEY: TURNSTILE.secretPasses,
}

const target = process.env.E2E_TARGET ?? "current"
const skipBuild =
    process.argv.includes("--skip-build") || !!process.env.E2E_SKIP_BUILD

const children = []
function next(args, extraEnv = {}) {
    const child = spawn(process.execPath, [NEXT, ...args], {
        env: { ...env, ...extraEnv },
        stdio: ["ignore", "inherit", "inherit"],
    })
    children.push(child)
    return child
}

function stop(code) {
    for (const child of children) child.kill()
    process.exit(code)
}
process.on("SIGINT", () => stop(0))
process.on("SIGTERM", () => stop(0))

async function build() {
    await rm(MARKER, { force: true })
    const code = await new Promise((done) => next(["build"]).on("exit", done))
    if (code !== 0) stop(1)
    await writeFile(MARKER, "Built by e2e/site/start.mjs with fake keys.\n")
}

function serve(url, extraEnv) {
    const { hostname, port } = new URL(url)
    const child = next(["start", "-H", hostname, "-p", port], extraEnv)
    child.on("exit", () => {
        console.error(`[e2e] o site em ${url} parou`)
        stop(1)
    })
}

async function waitFor(url) {
    for (let attempt = 0; attempt < 120; attempt++) {
        const response = await fetch(url).catch(() => null)
        if (response?.ok) return
        await new Promise((done) => setTimeout(done, 250))
    }
    throw new Error(`${url} não respondeu`)
}

/**
 * Fills the image cache of `next start`. When a browser cancels the first
 * request for an image, as a test that ends early does, every later request for
 * it hangs. Only happens with an empty cache, which is always the case in CI.
 */
async function warmImages() {
    const images = new Set()
    for (const { path } of pages) {
        const html = await (await fetch(SITE_URL + path)).text()
        for (const [url] of html.matchAll(/\/_next\/image\?[^"\s]+/g))
            images.add(url.replaceAll("&amp;", "&"))
    }
    const queue = [...images]
    const worker = async () => {
        for (let url = queue.pop(); url; url = queue.pop()) {
            const headers = { Accept: "image/webp" }
            const response = await fetch(SITE_URL + url, { headers })
            await response.arrayBuffer()
        }
    }
    await Promise.all(Array.from({ length: 4 }, worker))
    console.log(`[e2e] ${images.size} imagens prontas`)
}

async function startCurrent() {
    if (skipBuild) await access(MARKER)
    else await build()
    serve(SITE_URL)
    serve(REJECT_URL, { TURNSTILE_SECRET_KEY: TURNSTILE.secretFails })
    await Promise.all([waitFor(SITE_URL), waitFor(REJECT_URL)])
    await warmImages()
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
    await waitFor(`${url}/cases`)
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

/** The Preview build, in the Workers runtime: built as Workers Builds does. */
async function startNew() {
    if (skipBuild) await access(ASTRO_OUTPUT)
    else {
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
    await serveWithoutEmail(NO_EMAIL_URL)
    await servePreview(REJECT_URL, {
        TURNSTILE_SECRET_KEY: TURNSTILE.secretFails,
    })
    // Last: `run.mjs` takes this address answering as everything being ready.
    await servePreview(SITE_URL)
}

await startStub(STUB_URL, target)
await (target === "new" ? startNew() : startCurrent())
console.log(`[e2e] pronto: site ${SITE_URL}, simulador ${STUB_URL}`)
process.send?.("ready")
