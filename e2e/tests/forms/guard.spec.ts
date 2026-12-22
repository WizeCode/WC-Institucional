import { submissionBlock } from "../../support/submission-guard"
import { expect, test } from "../../support/test"

test("a trava recusa produção, mesmo se alguém a liberar", () => {
    const allowed = "www.wizecode.com.br,wizecode.com.br,www.wizecode.com.br."
    for (const url of [
        "https://www.wizecode.com.br",
        "https://wizecode.com.br/contato",
        "http://www.wizecode.com.br:80",
        "https://WWW.WizeCode.com.br",
        "https://www.wizecode.com.br./contato",
    ])
        expect(submissionBlock(url, allowed), url).toContain("produção")
})

test("a trava só libera o site da suíte e o que foi autorizado", () => {
    expect(submissionBlock("http://127.0.0.1:3100")).toBeNull()
    // A dev server may be pointing to the real automation.
    expect(submissionBlock("http://localhost:3000", "")).not.toBeNull()
    expect(submissionBlock("https://staging.example.com", "")).not.toBeNull()
    expect(
        submissionBlock("https://staging.example.com", "staging.example.com")
    ).toBeNull()
})
