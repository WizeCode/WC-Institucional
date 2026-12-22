import type { APIRoute } from "astro"
import { renderLlms } from "@/site/lib/llms"

export const GET: APIRoute = ({ site }) =>
    new Response(renderLlms(site!, { full: false }), {
        headers: { "Content-Type": "text/plain; charset=utf-8" },
    })
