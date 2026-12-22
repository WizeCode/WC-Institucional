// Builds and serves the current site in production mode with fake destinations.
// Real values in .env.local never win: the process environment has priority.
//
//   npm run e2e:site                  build and serve
//   npm run e2e:site -- --skip-build  reuse the last build made by this script
import { spawn } from "node:child_process"
import { access, rm, writeFile } from "node:fs/promises"
import { FAKE_SECRET, REJECT_URL, SITE_URL, STUB_URL } from "./ports.mjs"
import { startStub } from "./stub.mjs"

// https://developers.cloudflare.com/turnstile/troubleshooting/testing/
const TURNSTILE = {
    siteKeyPasses: "1x00000000000000000000AA",
    secretPasses: "1x0000000000000000000000000000000AA",
    secretFails: "2x0000000000000000000000000000000AA",
}
const NEXT = "node_modules/next/dist/bin/next"
const MARKER = ".next/e2e-build"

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

await startStub(STUB_URL)
if (process.argv.includes("--skip-build")) await access(MARKER)
else await build()
serve(SITE_URL)
serve(REJECT_URL, { TURNSTILE_SECRET_KEY: TURNSTILE.secretFails })
await Promise.all([waitFor(SITE_URL), waitFor(REJECT_URL)])
console.log(`[e2e] pronto: site ${SITE_URL}, simulador ${STUB_URL}`)
process.send?.("ready")
