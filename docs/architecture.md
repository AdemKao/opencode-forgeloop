# ForgeLoop Architecture

## Product boundary

ForgeLoop is an **OpenCode plugin**, not a replacement CLI. Users continue to launch and interact with `opencode`. ForgeLoop contributes tools and, later, workflow commands/hooks inside that existing session.

## Primary roles

```text
OpenCode (UI + host)
        |
        +-- ForgeLoop plugin
              |
              +-- Planner / Reviewer -> ChatGPT Web bridge -> ChatGPT Chat quota
              |
              +-- Implementer / Fixer -> official Codex CLI -> Codex quota
              |
              +-- GitHub adapter -> Issues / PRs / Reviews
```

The quota boundary is intentional: planning and code review should be delegated to the ChatGPT Web bridge; implementation and review fixes should be delegated to Codex.

## Target workflow

```text
FEATURE_REQUEST
      |
      v
PLANNING
      |
      v
ISSUE_READY
      |
      v
IMPLEMENTING
      |
      v
PR_OPEN
      |
      v
REVIEWING -------------------+
      |                       |
      +-- changes requested -> FIXING
      |                       |
      |                       +----> REVIEWING
      |
      +-- approved ----------> READY_TO_MERGE
                                |
                                v
                           NEXT_FEATURE
```

## State ownership

The workflow state belongs to ForgeLoop, not to either AI backend. Model output is treated as input to the state machine, not as the source of truth.

Planned persisted fields:

- repository
- issue number
- branch
- pull request number
- current state
- review iteration
- last reviewed commit SHA
- unresolved findings
- CI/check status

## Review loop rules

- Reviewer output should become structured data before it can trigger a state transition.
- Review fixes update the existing PR branch; they do not create a second PR.
- A review pass must compare the current head SHA with the last-reviewed SHA.
- Default maximum review/fix iterations: 3.
- Exceeding the limit transitions to `BLOCKED_NEEDS_HUMAN`.
- ForgeLoop should not auto-merge in the initial releases.

## Tool boundaries

### `forgeloop_chatgpt`

Uses a browser-backed ChatGPT Web bridge (`chatgpt-use` initially) for planning/review/research/debug delegation. This path exists specifically to keep those tasks on ChatGPT Chat usage rather than Codex usage.

### `forgeloop_codex`

Runs the official `codex exec` in the current OpenCode workspace for implementation and review-fix tasks.

### GitHub operations

The first scaffold does not yet expose write-capable GitHub tools. The next phase should add deterministic GitHub operations for:

- create/update issue
- create PR from an already-pushed branch
- fetch PR metadata/diff
- submit review
- inspect unresolved review threads

GitHub credentials should remain owned by the local GitHub integration (`gh`, MCP, or a dedicated adapter), not by ChatGPT Web.

## Security defaults

- Never push directly to `main`/`develop` from the automated implementation path.
- Never force-push by default.
- Never merge automatically in v0.x.
- Never expose arbitrary workspace paths to the ChatGPT bridge; context files must resolve inside the active workspace.
- Keep browser-backed ChatGPT integration replaceable behind an adapter because it is not an official ChatGPT CLI/API surface.
- Treat all model verdicts as untrusted until parsed and validated.

## Milestones

### Phase 1 — Bridge PoC

- OpenCode loads ForgeLoop.
- `forgeloop_status` confirms dependencies.
- `forgeloop_chatgpt` returns structured planning/review output from ChatGPT Web.
- `forgeloop_codex` can execute an implementation task in the current workspace.

### Phase 2 — GitHub workflow

- deterministic Issue/PR/review adapter
- structured review schema
- branch safety policy

### Phase 3 — Loop orchestration

- state persistence
- review/fix loop
- iteration cap
- resume after interruption

### Phase 4 — Distribution

- publish npm package
- document global/project installation
- compatibility matrix for OpenCode / chatgpt-use / Codex CLI
