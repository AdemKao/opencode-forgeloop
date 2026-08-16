import { type Plugin, tool } from "@opencode-ai/plugin"

const chatModes = ["plan", "review", "debug", "research"] as const
const chatModels = ["instant", "medium", "high", "extra high", "pro"] as const

function formatFailure(command: string, stderr: Uint8Array) {
  const detail = new TextDecoder().decode(stderr).trim()
  return detail.length > 0 ? `${command} failed: ${detail}` : `${command} failed`
}

export const ForgeLoopPlugin: Plugin = async ({ $, directory }) => {
  return {
    tool: {
      forgeloop_status: tool({
        description:
          "Check whether ForgeLoop runtime dependencies are available without consuming ChatGPT or Codex quota.",
        args: {},
        async execute() {
          const chatgptUse = await $`command -v chatgpt-use`.nothrow().quiet()
          const codex = await $`command -v codex`.nothrow().quiet()
          const gh = await $`command -v gh`.nothrow().quiet()

          return JSON.stringify(
            {
              chatgptUse: chatgptUse.exitCode === 0,
              codex: codex.exitCode === 0,
              githubCli: gh.exitCode === 0,
              workingDirectory: directory,
            },
            null,
            2,
          )
        },
      }),

      forgeloop_chatgpt: tool({
        description:
          "Delegate planning, review, debugging, or research to the logged-in ChatGPT Web session via chatgpt-use. This is intended to consume ChatGPT Chat quota rather than Codex quota.",
        args: {
          task: tool.schema.string().min(1).describe("The task for ChatGPT Web."),
          mode: tool.schema
            .enum(chatModes)
            .describe("Structured ChatGPT delegation mode."),
          model: tool.schema
            .enum(chatModels)
            .default("pro")
            .describe("ChatGPT Web intelligence level."),
          files: tool.schema
            .array(tool.schema.string())
            .optional()
            .describe("Optional workspace-relative files to attach as context."),
        },
        async execute(args, context) {
          const cwd = context.directory || directory
          const fileArgs = (args.files ?? []).flatMap((file) => ["--file", file])

          const result = await $`cd ${cwd} && chatgpt-use ask ${args.task} --mode ${args.mode} --json --model ${args.model} ${fileArgs}`
            .nothrow()
            .quiet()

          if (result.exitCode !== 0) {
            throw new Error(formatFailure("chatgpt-use", result.stderr))
          }

          return new TextDecoder().decode(result.stdout).trim()
        },
      }),

      forgeloop_codex: tool({
        description:
          "Delegate implementation or review-fix work to the official Codex CLI in the current OpenCode workspace. This consumes Codex usage, not ChatGPT Chat quota.",
        args: {
          task: tool.schema.string().min(1).describe("Implementation or fix instructions for Codex."),
        },
        async execute(args, context) {
          const cwd = context.directory || directory
          const result = await $`cd ${cwd} && codex exec ${args.task}`.nothrow().quiet()

          if (result.exitCode !== 0) {
            throw new Error(formatFailure("codex", result.stderr))
          }

          return new TextDecoder().decode(result.stdout).trim()
        },
      }),
    },
  }
}

export default ForgeLoopPlugin
