import type { ImageMetadata } from "astro"
import aiImage from "@/public/images/workwithus/IA liberada.jpg"
import heroImage from "@/public/images/workwithus/Heroo.jpg"
import scheduleImage from "@/public/images/workwithus/horario.jpg"
import type { BentoGridData } from "@/site/components/sections/bento-grid.astro"
import type { FeatureGridData } from "@/site/components/sections/feature-grid.astro"
import type { StackGroupsData } from "@/site/components/sections/stack-groups.astro"
import type { TimelineData } from "@/site/components/sections/timeline.astro"
import type { FormPageData } from "@/site/components/templates/form-page.astro"
import type { Technology } from "@/site/components/sections/stack.astro"

type CultureItem = Omit<BentoGridData["items"][number], "image"> & {
    image?: { src: string; alt: string }
}
type Benefit = FeatureGridData["items"][number]

const stackIcon = (file: string) => `/images/stack/${file}.svg`

const careers = {
    hero: {
        badge: "/ Banco de talentos",
        title: "Uma forma real de gerar *renda* com projetos de tecnologia.",
        description:
            "Você atua em projetos de desenvolvimento com remuneração por entrega. O trabalho é remoto, sem controle de ponto, e cada etapa passa pela revisão da equipe para garantir qualidade e evolução técnica.",
        image: {
            src: "/images/workwithus/Heroo.jpg",
            alt: "Equipe da WizeCode desenvolvendo um projeto",
        },
        cta: {
            primary: { text: "Cadastrar meu perfil", url: "#cadastro" },
            secondary: { text: "Como funciona", url: "#processo" },
        },
    },

    cultura: {
        badge: "/ Cultura",
        title: "Como *trabalhamos* no dia a dia",
        description:
            "Não existe ponto nem reunião de status para provar que você trabalhou. O combinado é entrega e prazo. Como você organiza o seu dia fica com você, como deve ser.",
        items: [
            {
                title: "Ninguém te cobra horário",
                description:
                    "Não existe ponto nem reunião de status para provar que você trabalhou. Combinamos a entrega e o prazo; como você organiza o seu dia é problema seu — e é assim que deve ser.",
                image: {
                    src: "/images/workwithus/horario.jpg",
                    alt: "Trabalho remoto organizado por entregas",
                },
                className: "md:col-span-2 lg:row-span-2",
            },
            {
                icon: "shieldCheck",
                title: "Excelência combinada",
                description:
                    "Fluxo definido e padrão de código claro desde o primeiro dia.",
            },
            {
                icon: "messagesSquare",
                title: "Comunicação direta",
                description:
                    "Travou ou vai atrasar? Avise. Problema comunicado cedo é mais fácil de resolver.",
            },
            {
                icon: "users",
                title: "Revisão que te faz evoluir",
                description:
                    "Todo trabalho passa pela equipe. É onde você aprende de verdade.",
            },
            {
                icon: "bot",
                title: "IA liberada, muleta não",
                description:
                    "Usamos IA no fluxo para acelerar o desenvolvimento. A régua é uma só: você precisa entender o que entregou e saber explicar cada decisão.",
                image: {
                    src: "/images/workwithus/IA liberada.jpg",
                    alt: "Uso de IA no fluxo de desenvolvimento",
                },
                layout: "split",
                className: "lg:col-span-2",
            },
        ] satisfies CultureItem[],
    },

    beneficios: {
        badge: "/ Beneficios",
        title: "O que *oferecemos* hoje",
        description:
            "Preferimos ser diretos sobre onde estamos hoje a te vender uma expectativa que não vamos cumprir.",
        items: [
            {
                icon: "wallet",
                title: "Pagamento garantido",
                description:
                    "Fez o serviço, recebe. Se o cliente não aprovar o projeto, o risco é da WizeCode, não seu.",
                highlight: true,
            },
            {
                icon: "calendarClock",
                title: "Sem cobrança de horário",
                description:
                    "Trabalhe no horário que der, entre uma aula e outra. O que combinamos é a entrega, não o expediente.",
            },
            {
                icon: "zap",
                title: "Escopo fechado antes de começar",
                description:
                    "Nosso fluxo define o que precisa ser feito antes do início da execução. Sem escopo crescendo sem controle no meio do caminho.",
            },
            {
                icon: "graduationCap",
                title: "Capacitação ao longo da parceria",
                description:
                    "Conforme a parceria evolui, entram cursos de capacitação. Quem cresce com a gente, também se desenvolve com a gente.",
            },
            {
                icon: "trendingUp",
                title: "Estágio é o nosso próximo passo",
                description:
                    "Ainda não conseguimos oferecer estágio, e não vamos fingir que sim. Mas esse é um próximo passo importante para nós. Quando isso acontecer, quem já estiver construindo com a gente sai na frente.",
            },
            {
                icon: "brain",
                title: "Projeto real, não exercício",
                description:
                    "Você trabalha em sistema de cliente que vai para produção. É portfólio real, construído em projeto de verdade.",
            },
        ] satisfies Benefit[],
    },

    stack: {
        badge: "/ Stack",
        title: "Com *o que* você vai trabalhar",
        description:
            "Esta é a stack usada nos nossos projetos de desenvolvimento. Você não precisa dominar tudo, mas precisa saber aprender rápido.",
        groups: [
            {
                name: "Frontend",
                items: [
                    {
                        id: "nextjs",
                        name: "Next.js",
                        logo: stackIcon("nextjs"),
                        blackInLight: true,
                    },
                    {
                        id: "astro",
                        name: "Astro",
                        logo: stackIcon("astro"),
                        blackInLight: true,
                    },
                    { id: "react", name: "React", logo: stackIcon("react") },
                    {
                        id: "typescript",
                        name: "TypeScript",
                        logo: stackIcon("typescript"),
                    },
                    {
                        id: "tailwindcss",
                        name: "Tailwind CSS",
                        logo: stackIcon("tailwindcss"),
                    },
                ] satisfies Technology[],
            },
            {
                name: "Backend & CMS",
                items: [
                    {
                        id: "wordpress",
                        name: "WordPress",
                        logo: stackIcon("wordpress"),
                        blackInLight: true,
                    },
                    {
                        id: "nodejs",
                        name: "Node.js",
                        logo: stackIcon("nodejs"),
                    },
                    { id: "nest", name: "Nest.JS", logo: stackIcon("nestjs") },
                    { id: "python", name: "Python", logo: stackIcon("python") },
                    {
                        id: "fastapi",
                        name: "FastAPI",
                        logo: stackIcon("fastapi"),
                    },
                ] satisfies Technology[],
            },
            {
                name: "Banco de dados",
                items: [
                    {
                        id: "postgresql",
                        name: "PostgreSQL",
                        logo: stackIcon("postgresql"),
                    },
                    {
                        id: "supabase",
                        name: "Supabase",
                        logo: stackIcon("supabase"),
                    },
                    {
                        id: "prisma",
                        name: "Prisma",
                        logo: stackIcon("prisma"),
                        blackInLight: true,
                    },
                ] satisfies Technology[],
            },
            {
                name: "Mobile",
                items: [
                    {
                        id: "expo",
                        name: "Expo",
                        logo: stackIcon("expo"),
                        blackInLight: true,
                    },
                    {
                        id: "reactnative",
                        name: "React Native",
                        logo: stackIcon("reactnative"),
                    },
                ] satisfies Technology[],
            },
            {
                name: "Infra & IA",
                items: [
                    { id: "docker", name: "Docker", logo: stackIcon("docker") },
                    {
                        id: "github",
                        name: "GitHub",
                        logo: stackIcon("github"),
                        blackInLight: true,
                    },
                    {
                        id: "claude",
                        name: "Claude",
                        logo: stackIcon("claude"),
                    },
                    { id: "n8n", name: "n8n", logo: stackIcon("n8n") },
                ] satisfies Technology[],
            },
        ],
    },

    processo: {
        badge: "/ Processo seletivo",
        title: "O que acontece *depois* do seu cadastro",
        description:
            "Nada de processo sem retorno. Você sabe em que etapa está e o que vem a seguir.",
        items: [
            {
                title: "Você se cadastra",
                description:
                    "Você preenche o formulário com seu currículo e um resumo do que já construiu.",
            },
            {
                title: "Analisamos seu currículo",
                description:
                    "A equipe analisa o seu perfil. A gente olha o que você construiu, não só onde estudou.",
            },
            {
                title: "Conversamos",
                description:
                    "Fazemos uma conversa para entender como você pensa, como se comunica e no que quer crescer.",
                highlight: true,
            },
            {
                title: "Você entra no banco de talentos",
                description:
                    "Se aprovado, seu perfil entra no nosso banco de talentos. Não é uma pasta esquecida, é a base que consultamos quando surge um projeto compatível.",
            },
            {
                title: "Chamamos quando surgir um projeto",
                description:
                    "Surgiu um projeto compatível, entramos em contato e checamos a sua disponibilidade. Você aceita se fizer sentido naquele momento.",
                highlight: true,
            },
        ],
    },

    form: {
        title: "*Vamos* começar?",
        description:
            "Não temos vaga aberta neste momento, e é justamente por isso que queremos conhecer seu perfil antes. Cadastre seu perfil e falamos com você quando surgir um projeto alinhado ao seu momento.",
    },
}

export const metadata = {
    title: "Trabalhe Conosco",
    description:
        "Faça parte do banco de talentos da WizeCode. Projetos remotos, pagamento garantido e sem cobrança de horário. Cadastre seu perfil e entraremos em contato quando surgir uma oportunidade compatível.",
}

export const hero = {
    ...careers.hero,
    image: { src: heroImage, alt: careers.hero.image.alt },
}

/** By the path used in `careers` above. */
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
