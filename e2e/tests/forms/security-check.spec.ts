import type { Page } from "@playwright/test"
import { expected } from "../../contract/differences"
import { applicationForm, contactForm, submitButton } from "../../support/forms"
import { open } from "../../support/page"
import { expect, test } from "../../support/test"
import {
    blockTurnstile,
    holdTurnstile,
    reportTurnstile,
    TURNSTILE_SCRIPT,
} from "../../support/turnstile"

/** Longer than the page waits for a widget that gives no answer. */
const TOO_LONG_MS = 20_000

const blocked = (page: Page) =>
    page.getByText("A verificação de segurança foi bloqueada.")

for (const { path, submit } of [
    { path: "/contato", submit: contactForm.submit },
    { path: "/trabalhe-conosco", submit: applicationForm.submit },
]) {
    test.describe(`verificação de segurança em ${path}`, () => {
        /** Opens the page and waits for the form, which loads when it is near. */
        async function openAtForm(page: Page) {
            await page.clock.install()
            // The wait for an answer starts when the form asks for the widget.
            const asked = page.waitForRequest(TURNSTILE_SCRIPT)
            await open(page, path)
            await submitButton(page, submit).scrollIntoViewIfNeeded()
            await asked
            await expect(submitButton(page, submit)).toBeDisabled()
        }

        test("não diz que foi bloqueada enquanto a caixa espera o clique", async ({
            page,
        }) => {
            await holdTurnstile(page)
            await openAtForm(page)
            await reportTurnstile(page, "before-interactive-callback")
            await page.clock.runFor(TOO_LONG_MS)
            await expect(blocked(page)).toBeVisible({
                visible: expected("warnsWhileWaitingForClick"),
            })
            // The indicator proves that the simulated time reached the form.
            await expect(
                page.getByText("Verificando segurança...")
            ).toBeVisible()

            await reportTurnstile(page, "callback", "teste")
            await expect(submitButton(page, submit)).toBeEnabled()
        })

        test("retira o aviso se a caixa aparece depois dele", async ({
            page,
        }) => {
            await holdTurnstile(page)
            await openAtForm(page)
            await page.clock.runFor(TOO_LONG_MS)
            await expect(blocked(page)).toBeVisible()
            await reportTurnstile(page, "before-interactive-callback")
            await expect(blocked(page)).toBeHidden()
        })

        test("explica o que fazer quando o script é bloqueado", async ({
            page,
        }) => {
            await blockTurnstile(page)
            await openAtForm(page)
            await page.clock.runFor(TOO_LONG_MS)
            await expect(blocked(page)).toBeVisible()
            await expect(submitButton(page, submit)).toBeDisabled()
        })

        test("avisa quando o widget para de responder depois de expirar", async ({
            page,
        }) => {
            await holdTurnstile(page)
            await openAtForm(page)
            await reportTurnstile(page, "before-interactive-callback")
            await reportTurnstile(page, "callback", "teste")
            await expect(submitButton(page, submit)).toBeEnabled()
            await reportTurnstile(page, "expired-callback")
            await expect(submitButton(page, submit)).toBeDisabled()
            await page.clock.runFor(TOO_LONG_MS)
            await expect(blocked(page)).toBeVisible()
        })

        test("mostra o erro informado pelo Turnstile, mesmo com a caixa", async ({
            page,
        }) => {
            await holdTurnstile(page)
            await openAtForm(page)
            await reportTurnstile(page, "before-interactive-callback")
            await reportTurnstile(page, "error-callback", "300030")
            await expect(
                page.getByText(
                    "Não conseguimos concluir a verificação de segurança."
                )
            ).toBeVisible()
            await expect(page.getByText("300030")).toBeVisible()
            await expect(submitButton(page, submit)).toBeDisabled()
        })
    })
}
