# ForgeLoop

ForgeLoop is an **OpenCode plugin** that orchestrates a software-engineering loop across ChatGPT Web, Codex CLI, and GitHub while keeping **OpenCode as the only user-facing CLI/TUI**.

## Goal

```text
Feature request
      |
      v
ChatGPT Web: plan/spec/review        (ChatGPT Chat quota)
      |
      v
GitHub Issue
      |
      v
Codex CLI: implement/fix             (Codex quota)
      |
      v
GitHub PR
      |
      v
ChatGPT Web: code review             (ChatGPT Chat quota)
      |
      +---- changes requested ---> Codex CLI ---> review again
      |
      +---- approved -------------> next feature
```

The important design constraint is that planning and review are delegated through the **ChatGPT Web subscription surface**, while implementation is delegated to the official **Codex CLI**. ForgeLoop itself is the orchestration layer.

## Status

Early scaffold / proof of concept. The repository is intentionally not published to npm yet.

Current tools:

- `forgeloop_status` — checks whether `chatgpt-use`, `codex`, and `gh` are available.
- `forgeloop_chatgpt` — delegates `plan`, `review`, `debug`, or `research` work to ChatGPT Web through `chatgpt-use`.
- `forgeloop_codex` — delegates implementation/fix work to `codex exec` in the active OpenCode workspace.

See [`docs/architecture.md`](docs/architecture.md) for the target state machine and safety boundaries.

## User experience

ForgeLoop does **not** introduce a second CLI. The intended experience is still:

```bash
opencode
```

Inside OpenCode, ForgeLoop tools are available to the active agent. Later releases will add first-class workflow commands such as `/forge-feature` and `/forge-review` without changing the entry point.

## Development / dogfooding

Requirements:

- OpenCode
- Bun (for dependency installation during development)
- `chatgpt-use` with a Chrome profile logged into ChatGPT
- official `codex` CLI logged in
- `gh` for the upcoming GitHub workflow adapter

Clone the repository, install dependencies, and run OpenCode from the repository root:

```bash
bun install
opencode
```

The repository contains `.opencode/plugins/forgeloop.ts`, so OpenCode can load the local plugin for development.

Then ask OpenCode to call:

```text
forgeloop_status
```

For a ChatGPT-backed planning request, the plugin ultimately executes the equivalent of:

```bash
chatgpt-use ask "<task>" --mode plan --json --model pro
```

For implementation, it executes the equivalent of:

```bash
codex exec "<task>"
```

## Target installation after npm release

Once the package is published, users should only need to add ForgeLoop to their existing OpenCode configuration:

```json
{
  "$schema": "https://opencode.ai/config.json",
  "plugin": ["opencode-forgeloop"]
}
```

Then continue using:

```bash
opencode
```

OpenCode installs npm plugins at startup; ForgeLoop should not require users to adopt a separate interactive shell.

## Planned workflow

1. ChatGPT analyzes a feature request and produces a structured specification.
2. ForgeLoop writes/updates the GitHub issue.
3. Codex implements the issue and creates/updates the feature branch.
4. ForgeLoop opens the pull request.
5. ChatGPT reviews the PR against the issue/specification.
6. Codex addresses requested changes on the same PR branch.
7. ChatGPT performs an incremental re-review.
8. When approved and CI is green, ForgeLoop marks the feature ready for human merge and advances to the next feature.

Initial releases will **not auto-merge** pull requests.

## License

MIT
