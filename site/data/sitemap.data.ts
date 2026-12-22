/** Every indexable page, in the order of the sitemap. `/cases` stays out until it has content. */
export const sitemapEntries = [
    { path: "/", changeFrequency: "monthly", priority: 1 },
    { path: "/sobre", changeFrequency: "monthly", priority: 0.8 },
    {
        path: "/servicos/institucional",
        changeFrequency: "monthly",
        priority: 0.9,
    },
    {
        path: "/servicos/landing-page",
        changeFrequency: "monthly",
        priority: 0.9,
    },
    { path: "/servicos/sistemas", changeFrequency: "monthly", priority: 0.9 },
    { path: "/servicos/automacoes", changeFrequency: "monthly", priority: 0.9 },
    { path: "/contato", changeFrequency: "yearly", priority: 0.8 },
    { path: "/trabalhe-conosco", changeFrequency: "monthly", priority: 0.7 },
    {
        path: "/politica-de-privacidade",
        changeFrequency: "yearly",
        priority: 0.3,
    },
    { path: "/termos-de-uso", changeFrequency: "yearly", priority: 0.3 },
]
