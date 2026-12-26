// Checks what only exists at the real address: the zone and the published
// files. Behavior is covered by the suite. Reads only.
//
// Run by hand after Workers Builds publishes, on the commit it published: the
// local build is what the address is compared with.
//
//   npm run check:staging
//   npm run check:production [-- https://another-address]
import { createHash } from "node:crypto"
import { readdir, readFile } from "node:fs/promises"
import path from "node:path"

const [
    base = "https://www.wizecode.com.br",
    build = ".cloudflare/output/v1/workers/default/assets",
] = process.argv.slice(2)

/** Read by the Worker, never served. */
const RULES = ["_headers", "_redirects"]
const MISSING = "/endereco-que-nao-existe"

/**
 * What the zone adds to the published files, and what changes on every build.
 * Both sides go through the same rules, so only real differences remain.
 */
const NOISE = {
    ".html": [
        // Bot traps and JavaScript detections of the zone.
        /<a href="[^"]*\/cdn-cgi\/content\?id=[^>]*>\s*<\/a>/g,
        /<script>\(function\(\)\{function c\(\)(?:(?!<\/script>)[\s\S])*?__CF\$cv\$params(?:(?!<\/script>)[\s\S])*<\/script>/g,
        // Web Analytics, installed by the zone.
        /(?:<!-- Cloudflare Web Analytics -->)?<script[^>]*static\.cloudflareinsights\.com[^>]*><\/script>(?:<!-- End Cloudflare Web Analytics -->)?/g,
    ],
    // Rules for AI crawlers that the zone puts before ours.
    ".txt": [/^[\s\S]*# END Cloudflare Managed Content\s*/],
    // The sitemap is dated by the build.
    ".xml": [/<lastmod>[^<]*<\/lastmod>/g],
}

function fingerprint(name, bytes) {
    const rules = NOISE[path.extname(name)]
    const content = rules
        ? rules.reduce(
              (text, noise) => text.replace(noise, ""),
              bytes.toString("utf8")
          )
        : bytes
    return createHash("sha256").update(content).digest("hex")
}

/** Address the Worker serves this published file at. */
function address(file) {
    if (file === "index.html") return "/"
    if (file === "404.html") return MISSING
    return encodeURI(`/${file.replace(/\.html$/, "")}`)
}

const get = (url) =>
    fetch(new URL(url, base), {
        redirect: "manual",
        signal: AbortSignal.timeout(30_000),
    })

const read = (file) => readFile(path.join(build, file), "utf8")

/** Hashed files are left out: the pages that point to them change with them. */
async function publishedFiles() {
    const entries = await readdir(build, {
        recursive: true,
        withFileTypes: true,
    })
    return entries
        .filter((entry) => entry.isFile())
        .map((entry) =>
            path.relative(build, path.join(entry.parentPath, entry.name))
        )
        .filter((file) => !file.startsWith("_astro") && !RULES.includes(file))
}

async function compareFile(file, problems) {
    const url = address(file)
    const response = await get(url)
    const live = Buffer.from(await response.arrayBuffer())
    const status = file === "404.html" ? 404 : 200
    if (response.status !== status)
        return problems.push(`${url}: status ${response.status}`)
    if (
        file.endsWith(".html") &&
        /rocket-loader|email-decode|cdn-cgi\/l\/email/.test(live)
    )
        problems.push(`${url}: a Cloudflare alterou o HTML`)
    const local = await readFile(path.join(build, file))
    if (fingerprint(file, live) !== fingerprint(file, local))
        problems.push(`${url}: não é a versão deste build`)
}

/** Every block of `_headers` against one address it applies to. */
async function compareHeaders(problems) {
    const blocks = (await read("_headers")).split(/\n(?=\S)/)
    const [asset] = (await read("contato.html")).match(
        /\/_astro\/[\w./-]+\.\w+/
    )
    for (const block of blocks) {
        const [pattern, ...lines] = block.trim().split("\n")
        const url = { "/*": "/contato", "/_astro/*": asset }[pattern] ?? pattern
        const { headers } = await get(url)
        for (const line of lines) {
            const [name, ...value] = line.trim().split(": ")
            // The zone replaces this one with a shorter value.
            if (name === "Strict-Transport-Security") continue
            if (headers.get(name) !== value.join(": "))
                problems.push(`${url}: cabeçalho ${name} diferente do build`)
        }
    }
}

async function compareRedirects(problems) {
    const rules = (await read("_redirects")).split("\n").filter(Boolean)
    for (const rule of rules) {
        const [from, to, status] = rule.split(/\s+/)
        const response = await get(from)
        const location = response.headers.get("location")
        if (
            response.status !== Number(status) ||
            !location ||
            new URL(location, base).href !== new URL(to, base).href
        )
            problems.push(`${from}: ${response.status} ${location}`)
    }
}

/** A Preview must stay out of search engines, and production must not. */
async function checkIndexing(problems) {
    const isPreview = (await read("_headers")).includes("X-Robots-Tag: noindex")
    // The last two are answered by code: their headers are not in `_headers`.
    for (const [url, status] of [
        ["/contato", 200],
        [MISSING, 404],
        ["/api/contato", 405],
        ["/api/trabalhe-conosco", 405],
    ]) {
        const response = await get(url)
        if (response.status !== status)
            problems.push(`${url}: status ${response.status}`)
        const noindex = !!response.headers
            .get("x-robots-tag")
            ?.includes("noindex")
        if (noindex !== isPreview)
            problems.push(`${url}: ${noindex ? "com" : "sem"} noindex`)
        if (response.headers.get("x-frame-options") !== "DENY")
            problems.push(`${url}: sem cabeçalhos de segurança`)
    }
}

async function check() {
    const problems = []
    const files = await publishedFiles()
    if (!files.includes("index.html"))
        return [`${build}: não há um build para comparar`]
    // A few at a time: the zone may challenge a burst.
    const queue = [...files]
    await Promise.all(
        Array.from({ length: 6 }, async () => {
            for (let file = queue.pop(); file; file = queue.pop())
                await compareFile(file, problems)
        })
    )
    await compareHeaders(problems)
    await compareRedirects(problems)
    await checkIndexing(problems)
    return problems.sort()
}

// A new version takes a few seconds to reach every location.
for (let attempt = 1; ; attempt++) {
    const problems = await check().catch((error) => [String(error)])
    if (!problems.length) break
    if (attempt === 6) {
        console.error(problems.join("\n"))
        process.exit(1)
    }
    await new Promise((done) => setTimeout(done, 10_000))
}
console.log(`${base} está no ar com este build.`)
