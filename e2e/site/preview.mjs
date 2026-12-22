// Serves the last Astro build at one address. One process per address: inside
// the same process, every instance shares the secrets of the last one.
import { preview } from "astro"

// Not the CLI: it moves to the background when an AI agent runs it.
const { hostname, port } = new URL(process.argv[2])
await preview({ server: { host: hostname, port: Number(port) } })
