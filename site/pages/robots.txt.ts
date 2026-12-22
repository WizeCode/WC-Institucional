import type { APIRoute } from "astro"

// Previews are kept out of search by the `X-Robots-Tag` header, not here: a
// crawler has to be able to read the page to see it.
export const GET: APIRoute = ({ site }) =>
    new Response(`User-Agent: *
Allow: /
Disallow: /api/

Sitemap: ${new URL("/sitemap.xml", site).href}
`)
