import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";
import astro from "eslint-plugin-astro";

const eslintConfig = defineConfig([
    ...nextVitals,
    ...nextTs,
    {
        rules: {
            "@typescript-eslint/no-unused-vars": ["warn", {
                argsIgnorePattern: "^_",
                varsIgnorePattern: "^_",
                caughtErrorsIgnorePattern: "^_",
            }],
        },
    },
    {
        files: ["components/**/*.{ts,tsx}", "app/**/*.{ts,tsx}"],
        ignores: ["components/providers/posthog-provider.tsx"],
        rules: {
            "no-restricted-imports": ["error", {
                paths: [
                    {
                        name: "posthog-js",
                        message:
                            "Não importe o SDK do PostHog na UI. Passe um callback (ex: onCtaClick) e deixe a página decidir o que rastrear. Ver docs/CONVENTIONS.md §11.",
                    },
                    {
                        name: "posthog-js/react",
                        message:
                            "Não importe o SDK do PostHog na UI. Passe um callback (ex: onCtaClick) e deixe a página decidir o que rastrear. Ver docs/CONVENTIONS.md §11.",
                    },
                ],
            }],
        },
    },
    ...astro.configs["flat/recommended"],
    // Site novo (Astro). As regras do Next não valem aqui.
    {
        files: ["site/**/*.{ts,tsx,astro}"],
        rules: {
            "@next/next/no-html-link-for-pages": "off",
            "@next/next/no-img-element": "off",
            "@next/next/no-head-element": "off",
            "no-restricted-imports": ["error", {
                patterns: [
                    {
                        group: ["next", "next/*", "next-themes", "@vercel/*"],
                        message:
                            "O Next sai no #99. Use o equivalente do Astro. Ver AGENTS.md.",
                    },
                    {
                        group: ["posthog-js", "posthog-js/*"],
                        message:
                            "Use track() de @/lib/analytics. Ver docs/CONVENTIONS.md §11.",
                    },
                    {
                        regex: "^@/app/(?!globals\\.css$|.*\\.data$)",
                        message:
                            "Do site atual, reaproveite só conteúdo (.data.ts) e estilos.",
                    },
                ],
            }],
        },
    },
    // Override default ignores of eslint-config-next.
    globalIgnores([
        // Default ignores of eslint-config-next:
        ".next/**",
        "out/**",
        "build/**",
        "next-env.d.ts",
        "playwright-report/**",
        "test-results/**",
        ".astro/**",
        ".cloudflare/**",
        "dist/**",
    ]),
]);

export default eslintConfig;
