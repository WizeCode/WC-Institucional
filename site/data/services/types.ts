import type { BentoGridData } from "@/site/components/sections/bento-grid.astro"
import type { FaqData } from "@/site/components/sections/faq.astro"
import type { PainPointsData } from "@/site/components/sections/pain-points.astro"
import type { ProjectsData } from "@/site/components/sections/projects.astro"
import type { StackGroupsData } from "@/site/components/sections/stack-groups.astro"
import type { TimelineData } from "@/site/components/sections/timeline.astro"
import type { ServicePageData } from "@/site/components/templates/service-page.astro"

type Picture = { src: string; alt: string }
type BentoItem = BentoGridData["items"][number]

/**
 * What differs from one Serviço to another. Images are paths here;
 * `service-pages.data.ts` turns them into pictures and adds what every page
 * says the same way.
 */
export interface ServiceContent {
    slug: ServicePageData["service"]
    hero: Omit<ServicePageData["hero"], "image"> & { image: Picture }
    dores: PainPointsData
    capacidades: Omit<BentoGridData, "items"> & {
        items: (Omit<BentoItem, "image"> & { image?: Picture })[]
    }
    processo: TimelineData
    /** Launched Cases. Optional section. */
    portfolio?: { projects: { id: string }[] }
    /** Proof without a launched Case. Optional section. */
    projetos?: ProjectsData
    stack?: StackGroupsData
    faq: Pick<FaqData, "description" | "whatsappMessage" | "items">
    contato: { title: string }
}
