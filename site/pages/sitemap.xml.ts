import type { APIRoute } from "astro"
import { sitemapEntries } from "@/site/data/sitemap.data"

export const GET: APIRoute = ({ site }) => {
    const lastModified = new Date().toISOString()
    const urls = sitemapEntries.map(({ path, changeFrequency, priority }) => {
        // The home address has no trailing slash, as search engines know it.
        const location = new URL(path, site).href.replace(/\/$/, "")
        return `<url>
<loc>${location}</loc>
<lastmod>${lastModified}</lastmod>
<changefreq>${changeFrequency}</changefreq>
<priority>${priority}</priority>
</url>`
    })
    return new Response(
        `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls.join("\n")}
</urlset>
`,
        { headers: { "Content-Type": "application/xml" } }
    )
}
