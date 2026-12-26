// Runs the suite, whole or in parts. See docs/TESTING.md.
//
//   node e2e/scripts/run.mjs [routes] [interaction] [forms] [-- playwright args]
import { fork, spawn } from "node:child_process"
import { openSync } from "node:fs"
import { mkdir } from "node:fs/promises"
import { SITE_URL, STUB_URL } from "../site/ports.mjs"

const SITE_LOG = "test-results/site.log"
const GROUPS = ["routes", "interaction", "forms"]
const separator = process.argv.indexOf("--")
const own = process.argv.slice(2, separator === -1 ? undefined : separator)
const extra = separator === -1 ? [] : process.argv.slice(separator + 1)
const unknown = own.filter((name) => !GROUPS.includes(name))
if (unknown.length) throw new Error(`Grupo desconhecido: ${unknown.join(", ")}`)
const groups = own.length ? own : GROUPS

/** Whether `npm run e2e:site` is already serving. */
async function isRunning() {
    const health = await fetch(`${STUB_URL}/control/health`).catch(() => null)
    const site = await fetch(`${SITE_URL}/contato`).catch(() => null)
    return health?.ok && site?.ok
}

/** Starts the local site unless `npm run e2e:site` is already serving it. */
async function ensureSite() {
    if (process.env.E2E_BASE_URL || (await isRunning())) return null
    // The site logs every simulated failure; keep that out of the report.
    await mkdir("test-results", { recursive: true })
    const log = openSync(SITE_LOG, "w")
    const site = fork("e2e/site/start.mjs", {
        stdio: ["ignore", log, log, "ipc"],
    })
    await new Promise((ready, fail) => {
        site.once("message", ready)
        site.once("exit", () =>
            fail(new Error(`O site local não subiu. Veja ${SITE_LOG}`))
        )
    })
    return site
}

function playwright(names) {
    const args = [
        "node_modules/@playwright/test/cli.js",
        "test",
        ...names.map((name) => `--project=${name}`),
        ...extra,
    ]
    const child = spawn(process.execPath, args, {
        stdio: "inherit",
        env: { ...process.env, E2E_RUN_NAME: names.join("-") },
    })
    return new Promise((done) => child.on("exit", (code) => done(code ?? 1)))
}

const started = Date.now()
const site = await ensureSite()
const ready = Date.now()
const code = await playwright(groups)
site?.kill()
const seconds = (from, to) => ((to - from) / 1000).toFixed(0)
console.log(
    `\nSite: ${seconds(started, ready)}s · testes: ${seconds(ready, Date.now())}s`
)
process.exit(code)
