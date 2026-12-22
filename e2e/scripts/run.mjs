// Runs the parity suite, whole or in parts. See docs/TESTING.md.
//
//   node e2e/scripts/run.mjs [routes] [interaction] [forms] [visual] [-- playwright args]
import { fork, spawn } from "node:child_process"
import { openSync } from "node:fs"
import { mkdir, readdir, readFile, stat, writeFile } from "node:fs/promises"
import path from "node:path"
import { SITE_URL, STUB_URL } from "../site/ports.mjs"

const SITE_LOG = "test-results/site.log"
const GROUPS = ["routes", "interaction", "forms", "visual"]
const separator = process.argv.indexOf("--")
const own = process.argv.slice(2, separator === -1 ? undefined : separator)
const extra = separator === -1 ? [] : process.argv.slice(separator + 1)
const unknown = own.filter((name) => !GROUPS.includes(name))
if (unknown.length) throw new Error(`Grupo desconhecido: ${unknown.join(", ")}`)
const groups = own.length ? own : GROUPS

/** Which site `npm run e2e:site` is serving, if any. */
async function runningTarget() {
    const health = await fetch(`${STUB_URL}/control/health`).catch(() => null)
    // Both sites have this page.
    const site = await fetch(`${SITE_URL}/cases`).catch(() => null)
    return health?.ok && site?.ok ? (await health.json()).target : null
}

/** Starts the local site unless `npm run e2e:site` is already serving it. */
async function ensureSite() {
    if (process.env.E2E_BASE_URL) return null
    const running = await runningTarget()
    if (running) {
        const wanted = process.env.E2E_TARGET ?? "current"
        // Testing the wrong site would pass without checking anything new.
        if (running !== wanted)
            throw new Error(
                `O site local aberto é o "${running}" e o teste pede o "${wanted}". Encerre-o ou ajuste E2E_TARGET.`
            )
        return null
    }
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

function playwright(names, command, prefix, env = {}) {
    const args = [
        ...prefix,
        "node_modules/@playwright/test/cli.js",
        "test",
        ...names.map((name) => `--project=${name}`),
        ...extra,
    ]
    const child = spawn(command, args, {
        stdio: "inherit",
        env: { ...process.env, E2E_RUN_NAME: names.join("-"), ...env },
    })
    return new Promise((done) => child.on("exit", (code) => done(code ?? 1)))
}

/** Screenshots only compare in the environment that made them: the container. */
async function visual() {
    const lock = JSON.parse(await readFile("package-lock.json", "utf8"))
    const { version } = lock.packages["node_modules/@playwright/test"]
    const variables = Object.keys(process.env).filter((name) =>
        name.startsWith("E2E_")
    )
    return playwright(["visual"], "docker", [
        "run",
        "--rm",
        "--init",
        "--ipc=host",
        "--network=host",
        `--user=${process.getuid?.() ?? 1000}:${process.getgid?.() ?? 1000}`,
        "--env=HOME=/tmp",
        "--env=E2E_RUN_NAME",
        ...variables.map((name) => `--env=${name}`),
        `--volume=${process.cwd()}:/work`,
        "--workdir=/work",
        `mcr.microsoft.com/playwright:v${version}-noble`,
        "node",
    ])
}

/** Playwright writes PNGs at about twice the size they need; pixels are kept. */
async function compressSnapshots() {
    const { default: sharp } = await import("sharp")
    const root = "e2e/snapshots"
    const files = (await readdir(root, { recursive: true })).filter((name) =>
        name.endsWith(".png")
    )
    await Promise.all(
        files.map(async (name) => {
            const file = path.join(root, name)
            // Only what this run rewrote: the rest must stay out of the diff.
            if ((await stat(file)).mtimeMs < started) return
            const original = await readFile(file)
            const smaller = await sharp(original)
                .png({
                    compressionLevel: 9,
                    effort: 10,
                    adaptiveFiltering: true,
                })
                .toBuffer()
            if (smaller.length < original.length) await writeFile(file, smaller)
        })
    )
}

const started = Date.now()
const site = await ensureSite()
const ready = Date.now()
const functional = groups.filter((name) => name !== "visual")
const codes = await Promise.all([
    functional.length ? playwright(functional, process.execPath, []) : 0,
    groups.includes("visual") ? visual() : 0,
])
site?.kill()
if (
    groups.includes("visual") &&
    extra.some((arg) => arg.startsWith("--update-snapshots"))
)
    await compressSnapshots()
const seconds = (from, to) => ((to - from) / 1000).toFixed(0)
console.log(
    `\nSite: ${seconds(started, ready)}s · testes: ${seconds(ready, Date.now())}s`
)
process.exit(codes.every((code) => code === 0) ? 0 : 1)
