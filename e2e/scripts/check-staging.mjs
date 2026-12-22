// Checks what only exists at the real address: the zone and the published
// files. Behavior is covered by the suite. Reads pages only.
//
// Run by hand after Workers Builds publishes, on the commit it published: the
// local build is what the address is compared with.
//
//   npm run site:check-staging
import { readFile } from "node:fs/promises"

const [base, build = ".cloudflare/output/v1/workers/default/assets"] =
    process.argv.slice(2)

async function check() {
    const problems = []
    const get = (path) =>
        fetch(new URL(path, base), {
            redirect: "manual",
            signal: AbortSignal.timeout(10_000),
        })
    for (const [path, status, file] of [
        ["/cases", 200, "cases.html"],
        ["/endereco-que-nao-existe", 404, "404.html"],
    ]) {
        const response = await get(path)
        const html = await response.text()
        if (response.status !== status)
            problems.push(`${path}: status ${response.status}`)
        if (!response.headers.get("x-robots-tag")?.includes("noindex"))
            problems.push(`${path}: sem noindex`)
        if (response.headers.get("x-frame-options") !== "DENY")
            problems.push(`${path}: sem cabeçalhos de segurança`)
        if (/rocket-loader|email-decode|cdn-cgi\/l\/email/.test(html))
            problems.push(`${path}: a Cloudflare alterou o HTML`)
        // Hashed file names: they only match when this build is the live one.
        const assets = (await readFile(`${build}/${file}`, "utf8")).match(
            /\/_astro\/[\w.-]+/g
        )
        if (!assets?.every((asset) => html.includes(asset)))
            problems.push(`${path}: não é a versão deste build`)
    }
    // Answered by code, so its headers do not come from the published files.
    for (const path of ["/api/contato", "/api/trabalhe-conosco"]) {
        const form = await get(path)
        if (
            form.status !== 405 ||
            !form.headers.get("x-robots-tag")?.includes("noindex") ||
            form.headers.get("x-frame-options") !== "DENY"
        )
            problems.push(`${path}: status ${form.status} ou cabeçalhos`)
    }
    const chat = await get("/chat")
    if (
        chat.status !== 308 ||
        !chat.headers.get("location")?.endsWith("/contato")
    )
        problems.push(`/chat: ${chat.status} ${chat.headers.get("location")}`)
    return problems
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
