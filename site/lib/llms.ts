import { llms } from "@/site/data/llms.data"

const section = (title: string, lines: string[]) =>
    `## ${title}\n\n${lines.join("\n")}`

const answers = (items: { question: string; answer: string }[]) =>
    items.map(({ question, answer }) => `### ${question}\n\n${answer}\n`)

/**
 * Writes the company summary for AI assistants, in the format of
 * https://llmstxt.org. The full version adds every question and answer.
 */
export function renderLlms(site: URL, { full }: { full: boolean }) {
    const link = (page: { title: string; description: string; path: string }) =>
        `- [${page.title}](${new URL(page.path, site).href}): ${page.description}`
    const { facts, contact, services, cases, pages, questions } = llms

    const parts = [
        `# ${llms.title}`,
        `> ${llms.summary}`,
        section(
            facts.title,
            facts.items.map((item) => `- ${item}`)
        ),
        section(contact.title, [
            ...contact.items.map((item) => `- ${item}`),
            link({
                title: contact.form,
                description: contact.note,
                path: "/contato",
            }),
        ]),
        section(services.title, services.pages.map(link)),
        section(
            cases.title,
            cases.items.map(
                ({ title, href, description }) =>
                    `- [${title}](${href}): ${description}`
            )
        ),
        section(pages.title, pages.items.map(link)),
    ]
    if (full)
        parts.push(
            section(questions.title, answers(questions.items)),
            ...services.pages.map((page) =>
                section(
                    `${questions.title}: ${page.title}`,
                    answers(page.questions)
                )
            )
        )
    else parts.push(section(llms.full.section, [link(llms.full)]))

    return `${parts.map((part) => part.trim()).join("\n\n")}\n`
}
