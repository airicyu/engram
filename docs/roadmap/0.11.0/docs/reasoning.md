# 0.11.0 WHY

## No Engram-owned default model

One machine talks to OpenRouter. Another uses a provider subscription configured only in the Pi agent directory. A string compiled into the server (`openrouter/~deepseek/deepseek-flash-latest`) forces the second machine onto a provider it is not using, and it hides that choice inside Engram.

Pi already stores the default provider and model. `createAgentSession` documents that an omitted `model` comes from settings, then from the first available model. The server should use that path when the operator did not name a model.

## Why explicit still overrides

A store or a `.env` that names `pi_model` is an operator choice for that process. Falling through only when the value is absent keeps a pinned model working, including the `~` custom-id form `resolveCliModel` already accepts. This version does not delete those lines from existing stores.

## Why settings are loaded only on the unset path

`SettingsManager.inMemory` does not read `~/.pi/agent/settings.json`, which is why the old session never saw the Pi default. Loading `SettingsManager.create` on every session would also pull project and global settings into a run that asked for one specific model. The explicit path stays on the in-memory manager. The unset path loads Pi settings and overlays retry without writing those files back.

## Why status stays null

Resolving the Pi default inside `GET /status` would need a model runtime on a read that is otherwise a file read. `null` means "not set here". The job log prints the id Pi actually selected.

## Rejected

- Keep the OpenRouter string as a last resort. That is the bug on a non-OpenRouter machine.
- Treat a missing `pi_model` as an error. Distill would not run until every store and every environment copied a model string.
- Write the Pi default back into `workspace.yaml` on first run. That pins one machine's model into the store and copies it to other machines.
