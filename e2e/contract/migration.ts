import { test } from "@playwright/test"
import { target } from "../support/env"

/**
 * What the new site does not have yet, and the ticket that delivers it. Tests
 * that need an entry are skipped only with `E2E_TARGET=new`, with the reason in
 * the report. Whoever delivers a ticket removes its entries here; #98 needs
 * this list empty.
 */
const pending = {
    "/": 93,
    "/sobre": 92,
    "/servicos/institucional": 95,
    "/servicos/landing-page": 95,
    "/servicos/sistemas": 95,
    "/servicos/automacoes": 95,
    "/contato": 94,
    "/trabalhe-conosco": 96,
    "/politica-de-privacidade": 92,
    "/termos-de-uso": 92,
    menu: 91,
    "theme toggle": 91,
    carousel: 93,
    faq: 93,
    "sharing image": 98,
    robots: 98,
    sitemap: 98,
    manifest: 98,
} satisfies Record<string, number>

export type Part = keyof typeof pending

/** Skips the test when the new site still lacks any of these parts. */
export function requires(...parts: string[]) {
    const missing = parts.filter((part): part is Part => part in pending)
    test.skip(
        target === "new" && missing.length > 0,
        `Ainda não migrado: ${missing.map((part) => `${part} (#${pending[part]})`).join(", ")}`
    )
}
