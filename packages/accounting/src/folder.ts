import path from "node:path"
import type { Plugin } from "@opencode/plugin"
import type { Info, ToolContext } from "@opencode/plugin/promise/tool"
import type { Schema } from "effect"

/** What a tool needs from the plugin: the opened folder and the permission check. */
export type Host = Pick<Plugin.Context, "permission"> & { readonly directory: string }

/** Resolves a path the model gave against the opened folder, and refuses anything outside it. */
export function inFolder(directory: string, file: string) {
  const absolute = path.resolve(directory, file)
  const relative = path.relative(directory, absolute)
  if (relative === "" || relative.startsWith("..") || path.isAbsolute(relative))
    throw new Error(`${file} is not inside the opened folder.`)
  return { absolute, relative: relative.replaceAll("\\", "/") }
}

/** Asks the session's rules (and the user, when a rule says ask) before the tool acts. */
export function authorize(host: Host, tool: ToolContext, action: string, resources: string[]) {
  return host.permission.assert({
    sessionID: tool.sessionID,
    agent: tool.agent,
    action,
    resources,
    save: resources,
    source: { type: "tool", messageID: tool.messageID, id: tool.id },
  })
}

/** Keeps each tool's input typed from its schema while the tools are collected into one list. */
export function defineTool<Input extends Schema.Codec<any, any>>(tool: Info<Input>): Info {
  return tool as Info
}
