# Astro no Cloudflare Workers, em vez de Next via OpenNext

O site sai do Next.js na Vercel para Astro no Cloudflare Workers. A issue 81 previa manter o Next com o adaptador OpenNext; preferimos trocar o framework porque o objetivo principal é performance e SEO, e quase todo o site é conteúdo estático que não precisa de React no navegador. Páginas e seções são `.astro` por padrão, e React fica só onde há interação (formulários, menu, carrossel).

## Considered Options

- **Next no Workers via OpenNext**: menos retrabalho, mas mantém o custo de JavaScript no navegador e adiciona uma camada de adaptação ao runtime.
- **Astro com os componentes React atuais quase intactos**: migração mais rápida, mas com pouco ganho de performance.
