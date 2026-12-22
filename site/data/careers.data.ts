import type { ImageMetadata } from "astro"
import aiImage from "@/public/images/workwithus/IA liberada.jpg"
import heroImage from "@/public/images/workwithus/Heroo.jpg"
import scheduleImage from "@/public/images/workwithus/horario.jpg"
import { trabalheConosco as careers } from "@/app/trabalhe-conosco/trabalhe-conosco.data"
import type { BentoGridData } from "@/site/components/sections/bento-grid.astro"
import type { FeatureGridData } from "@/site/components/sections/feature-grid.astro"
import type { StackGroupsData } from "@/site/components/sections/stack-groups.astro"
import type { TimelineData } from "@/site/components/sections/timeline.astro"
import type { FormPageData } from "@/site/components/templates/form-page.astro"

export const metadata = {
    title: "Trabalhe Conosco",
    description:
        "Faça parte do banco de talentos da WizeCode. Projetos remotos, pagamento garantido e sem cobrança de horário. Cadastre seu perfil e entraremos em contato quando surgir uma oportunidade compatível.",
}

export const hero = {
    ...careers.hero,
    image: { src: heroImage, alt: careers.hero.image.alt },
}

/** By the path used in the `.data.ts` of the current site. */
const cultureImages: Record<string, ImageMetadata> = {
    "/images/workwithus/horario.jpg": scheduleImage,
    "/images/workwithus/IA liberada.jpg": aiImage,
}

export const culture: BentoGridData = {
    ...careers.cultura,
    items: careers.cultura.items.map(({ image, ...item }) => ({
        ...item,
        ...(image && {
            image: { src: cultureImages[image.src], alt: image.alt },
        }),
    })),
}

export const benefits: FeatureGridData = careers.beneficios
export const stack: StackGroupsData = careers.stack
export const process: TimelineData = careers.processo
export const form: FormPageData = careers.form
