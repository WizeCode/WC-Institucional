import beats from "@/public/images/cases/beats-byeight.jpg"
import srsv from "@/public/images/cases/srsv.jpg"
import { cases } from "@/lib/cases"
import colmeia from "@/site/assets/cases/colmeia.webp"
import derivada from "@/site/assets/cases/derivada.webp"
import jadevine from "@/site/assets/cases/jadevine.webp"
import propagandista from "@/site/assets/cases/propagandista.webp"
import type { Project } from "@/site/components/sections/portfolio.astro"

/**
 * Images by the path used in `lib/cases.ts`. Four of those SVGs are only a
 * wrapper around a PNG of up to 2.5 MB, so here they are pictures of 1080 px.
 */
const images: Record<string, Project["image"]> = {
    "/images/cases/propagandista.svg": propagandista,
    "/images/cases/derivada.svg": derivada,
    "/images/cases/colmeia.svg": colmeia,
    "/images/cases/jadevine.svg": jadevine,
    "/images/cases/srsv.jpg": srsv,
    "/images/cases/beats-byeight.jpg": beats,
}

/** Every Case; a service page filters them by `service`. */
export const projects: Project[] = cases.map((project) => ({
    ...project,
    image: images[project.image],
}))
