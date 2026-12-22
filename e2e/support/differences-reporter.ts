import type { Reporter, TestCase, TestResult } from "@playwright/test/reporter"
import { target } from "./env"

/** Prints the declared differences each run relied on. */
export default class DifferencesReporter implements Reporter {
    private used = new Set<string>()

    onTestEnd(_test: TestCase, result: TestResult) {
        for (const { type, description } of result.annotations)
            if (type === "expected-difference" && description)
                this.used.add(description)
    }

    onEnd() {
        if (this.used.size === 0) return
        console.log(`\nDiferenças declaradas (lado testado: ${target}):`)
        for (const item of [...this.used].sort()) console.log(`  - ${item}`)
    }

    printsToStdio() {
        return false
    }
}
