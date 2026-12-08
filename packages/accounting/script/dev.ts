// Runs the plain app with TBA's default settings, on the folder given as the first argument.
// Usage: bun run dev <folder>   (needs TBA_AI_KEY set to the AI key)
// --standalone gives it a private server, so it never attaches to a background server without these settings.
import path from "node:path"

const root = path.resolve(import.meta.dir, "../../..")
const folder = path.resolve(process.argv[2] ?? process.cwd())

if (!process.env.TBA_AI_KEY) console.warn("TBA_AI_KEY is not set: the Accountant cannot reach the AI model.")

const child = Bun.spawn(["bun", "run", "--cwd", path.join(root, "packages/cli"), "src/index.ts", folder, "--standalone", ...process.argv.slice(3)], {
  stdio: ["inherit", "inherit", "inherit"],
  env: {
    ...process.env,
    OPENCODE_CONFIG_DIR: path.join(import.meta.dir, "../config"),
    // Keep the developer's own ~/.claude skills and agents out of the Accountant.
    OPENCODE_DISABLE_CLAUDE_CODE: "1",
  },
})
process.exit(await child.exited)
