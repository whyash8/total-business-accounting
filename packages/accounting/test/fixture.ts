import { mkdtemp, rm } from "node:fs/promises"
import { tmpdir } from "node:os"
import path from "node:path"
import type { ToolContext } from "@opencode/plugin/promise/tool"
import type { Host } from "../src/folder"

/** A throwaway folder standing in for the one the user opened. */
export async function folder() {
  const directory = await mkdtemp(path.join(tmpdir(), "tba-"))
  return { directory, [Symbol.asyncDispose]: () => rm(directory, { recursive: true, force: true }) }
}

/** The Accountant's rules in miniature: writes only inside TBA/, everything else allowed. Records every check. */
export function host(directory: string, options: { readonly deny?: readonly string[] } = {}) {
  const checks: { action: string; resources: readonly string[] }[] = []
  const value: Host = {
    directory,
    permission: {
      assert: async (input) => {
        checks.push({ action: input.action, resources: input.resources })
        if (options.deny?.includes(input.action)) throw new Error(`The user declined ${input.action}.`)
        if (input.action === "edit" && input.resources.some((resource) => !resource.startsWith("TBA/")))
          throw new Error("Writing outside TBA/ is not allowed.")
      },
    } as Host["permission"],
  }
  return { host: value, checks }
}

export const call = {
  sessionID: "ses_test",
  agent: "accountant",
  messageID: "msg_test",
  id: "call_test",
  signal: new AbortController().signal,
  progress: async () => {},
} as unknown as ToolContext

export function text(result: { readonly content?: unknown }) {
  if (typeof result.content !== "string") throw new Error("expected text content")
  return result.content
}
