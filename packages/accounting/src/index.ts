import { Plugin } from "@opencode/plugin"
import { excelTools } from "./excel.js"

export default Plugin.define({
  id: "tba.accounting",
  async setup(ctx) {
    const host = { permission: ctx.permission, directory: ctx.location.directory }
    await ctx.tool.transform((editor) => {
      for (const tool of excelTools(host)) editor.add(tool)
    })
  },
})
