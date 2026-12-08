import { Plugin } from "@opencode/plugin"
import { excelTools } from "./excel.js"
import { pdfTools } from "./pdf.js"
import { tallyTools } from "./tally/tools.js"

export default Plugin.define({
  id: "tba.accounting",
  async setup(ctx) {
    const host = { permission: ctx.permission, directory: ctx.location.directory }
    const settings = {
      url: setting(ctx.options.tallyUrl, "http://localhost:9000"),
      batchSize: setting(ctx.options.batchSize, 25),
      pauseMs: setting(ctx.options.pauseMs, 500),
      timeoutMs: setting(ctx.options.timeoutMs, 120_000),
    }
    await ctx.tool.transform((editor) => {
      for (const tool of [...pdfTools(host), ...excelTools(host), ...tallyTools(host, settings)]) editor.add(tool)
    })
  },
})

/** A plugin option from the settings file, or the default when it is missing or of the wrong kind. */
function setting<T extends string | number>(value: unknown, fallback: T): T {
  return typeof value === typeof fallback && value !== "" ? (value as T) : fallback
}
