import { defineConfig, devices } from "@playwright/test"
import { baseURL } from "./e2e/support/env"

// Parallel runs must not wipe each other's output (see e2e/scripts/run.mjs).
const run = process.env.E2E_RUN_NAME ?? "local"

/** Parity suite: see docs/TESTING.md. */
export default defineConfig({
    testDir: "./e2e/tests",
    outputDir: `./test-results/${run}`,
    snapshotPathTemplate: "e2e/snapshots/{arg}{ext}",
    fullyParallel: true,
    forbidOnly: !!process.env.CI,
    // No retries: a flaky contract is not a contract.
    retries: 0,
    workers: process.env.E2E_WORKERS ? Number(process.env.E2E_WORKERS) : 4,
    timeout: 45_000,
    expect: { timeout: 10_000 },
    reporter: [
        ["list"],
        ["html", { open: "never", outputFolder: `playwright-report/${run}` }],
        ["./e2e/support/differences-reporter.ts"],
    ],
    use: {
        ...devices["Desktop Chrome"],
        viewport: { width: 1440, height: 900 },
        baseURL,
        locale: "pt-BR",
        timezoneId: "America/Sao_Paulo",
        // Screenshots on every action nearly double the CPU cost.
        trace: { mode: "retain-on-failure", screenshots: false },
    },
    projects: [
        { name: "routes", testMatch: /(routes|seo|content)\.spec\.ts/ },
        { name: "interaction", testMatch: /interaction\/.*\.spec\.ts/ },
        { name: "forms", testMatch: /forms\/.*\.spec\.ts/ },
        { name: "visual", testMatch: /visual\.spec\.ts/ },
    ],
})
