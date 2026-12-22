import type { APIRoute } from "astro"
import { manifest } from "@/site/data/manifest.data"

export const GET: APIRoute = () => Response.json(manifest)
