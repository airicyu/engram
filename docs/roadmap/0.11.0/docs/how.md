# 0.11.0 HOW

## Read

`readWorkspace` returns `pi_model: string | null`.

1. `readSetting("ENGRAM_PI_MODEL")`, which already checks the process environment and the repo `.env`, then the legacy key `ENGRAM_LITE_PI_MODEL`.
2. Else `process.env.PI_MODEL` trimmed. This key is not parsed from `.env`.
3. Else the `pi_model:` line in `{store}/workspace.yaml`, when that file exists.
4. Else `null`.

Do not substitute a model id at this step. `server/config/paths.ts` does not export a default model string.

## Session

`openPiSession` branches on that value.

**String.** `resolveCliModel`. On `error` or a missing model, throw and fail the job. Log `model {provider}/{id}` and, when present, `model warning: …`. `SettingsManager.inMemory` with retry enabled and `maxRetries: 2`. Pass `model` and `thinkingLevel` (`resolved` or `low`) into `createAgentSession`.

**Null.** Do not call `resolveCliModel`. Log `model pi default` before the session is created. `SettingsManager.create(repoRoot, agentDir)` so Pi reads its agent settings (`defaultProvider`, `defaultModel`, default thinking level). `applyOverrides({ retry: { enabled: true, maxRetries: 2 } })` changes only the in-memory copy; do not call a setter that writes the settings file. Omit `model` and `thinkingLevel` on `createAgentSession`. After the session exists, if `session.model` is set, log `model {provider}/{id}`.

Both paths still pass the same tool list, in-memory session manager, and resource loader as today.

## Surfaces that only display the choice

`GET /status` includes `pi_model` as the string or `null`. It does not resolve the Pi default into a provider id.

Reset writes this body only when `workspace.yaml` is absent:

```yaml
timezone: Asia/Hong_Kong
memory_language: zh-Hant
```

`demo-engram-data/workspace.yaml` uses the same shape: timezone and `memory_language`, no `pi_model`.

## Tests

Use `mkdtemp` (or another isolated directory) as the store. Do not point tests at a live vault. Cover: file without `pi_model` and no env → `null`; file with `pi_model` and no env → that string; env set → env wins. The session branch can be asserted by reading the source contract in review; do not call a live model.
