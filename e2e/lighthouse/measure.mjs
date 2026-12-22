// Mobile Lighthouse per page, sequential on purpose: parallel runs compete for
// CPU and distort the numbers. Read-only: analytics ingestion is blocked.
//
//   npm run lighthouse -- --out e2e/lighthouse/reference-next.json
//   npm run lighthouse -- --base https://staging.example --runs 3 --only /contato
import { execFile } from "node:child_process"
import { mkdir, readFile, writeFile } from "node:fs/promises"
import path from "node:path"
import { parseArgs, promisify } from "node:util"
import { chromium } from "@playwright/test"

const LIGHTHOUSE = "lighthouse@13.9.1"
const PAGES = [
    "/",
    "/sobre",
    "/servicos/institucional",
    "/servicos/landing-page",
    "/servicos/sistemas",
    "/servicos/automacoes",
    "/cases",
    "/contato",
    "/trabalhe-conosco",
    "/politica-de-privacidade",
    "/termos-de-uso",
]
const CATEGORIES = ["performance", "accessibility", "best-practices", "seo"]
// Only the endpoints that record events; the scripts still load and still count.
const BLOCKED = [
    "*://us.i.posthog.com/*",
    "*/cdn-cgi/rum*",
    "*/_vercel/speed-insights/vitals*",
]

const { values: args } = parseArgs({
    options: {
        base: { type: "string", default: "https://www.wizecode.com.br" },
        runs: { type: "string", default: "3" },
        only: { type: "string", multiple: true },
        out: {
            type: "string",
            default: "test-results/lighthouse/summary.json",
        },
    },
})
const run = promisify(execFile)
const rawDir = "test-results/lighthouse/raw"
await mkdir(rawDir, { recursive: true })
await mkdir(path.dirname(args.out), { recursive: true })

const metric = (audits, id, digits = 0) => {
    const value = audits[id]?.numericValue
    return value === undefined ? null : Number(value.toFixed(digits))
}

async function measure(page, attempt) {
    const file = path.join(
        rawDir,
        `${page.replaceAll("/", "_") || "_"}-${attempt}.json`
    )
    await run(
        "npx",
        [
            "-y",
            LIGHTHOUSE,
            new URL(page, args.base).href,
            "--quiet",
            "--output=json",
            `--output-path=${file}`,
            `--only-categories=${CATEGORIES.join(",")}`,
            // Same default as Playwright: Ubuntu blocks the sandbox of this Chromium.
            "--chrome-flags=--headless=new --no-sandbox",
            ...BLOCKED.map((pattern) => `--blocked-url-patterns=${pattern}`),
        ],
        { env: { ...process.env, CHROME_PATH: chromium.executablePath() } }
    )
    const report = JSON.parse(await readFile(file, "utf8"))
    if (report.runtimeError) throw new Error(report.runtimeError.message)
    const { audits, categories } = report
    return {
        scores: Object.fromEntries(
            CATEGORIES.map((id) => [id, Math.round(categories[id].score * 100)])
        ),
        // CPU speed seen by Lighthouse: compare references only when it is close.
        benchmarkIndex: Math.round(report.environment.benchmarkIndex),
        fcpMs: metric(audits, "first-contentful-paint"),
        lcpMs: metric(audits, "largest-contentful-paint"),
        tbtMs: metric(audits, "total-blocking-time"),
        cls: metric(audits, "cumulative-layout-shift", 3),
        speedIndexMs: metric(audits, "speed-index"),
        transferKb: Math.round(
            (audits["total-byte-weight"]?.numericValue ?? 0) / 1024
        ),
    }
}

const pages = {}
for (const page of args.only ?? PAGES) {
    const results = []
    for (let attempt = 1; attempt <= Number(args.runs); attempt++)
        results.push(await measure(page, attempt))
    results.sort((a, b) => a.scores.performance - b.scores.performance)
    pages[page] = {
        ...results[Math.floor((results.length - 1) / 2)],
        performanceRuns: results.map((result) => result.scores.performance),
    }
    console.log(page, JSON.stringify(pages[page]))
    await writeFile(
        args.out,
        `${JSON.stringify(
            {
                base: args.base,
                measuredAt: new Date().toISOString().slice(0, 10),
                tool: LIGHTHOUSE,
                profile: "mobile, simulated throttling, median by performance",
                pages,
            },
            null,
            4
        )}\n`
    )
}
