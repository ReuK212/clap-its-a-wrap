# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## What this is

`clap-its-a-wrap` is an npm package that installs a `clap` command. `clap` starts a local Anthropic-compatible proxy (a bundled copy of `cognition-claude-proxy`) and then runs the `claude` CLI with `ANTHROPIC_BASE_URL` pointed at it. The proxy translates Anthropic Messages API calls into Connect-RPC/protobuf calls to the Devin CLI backend (`server.codeium.com`), so Claude Code can drive the models that backend offers (SWE-2, GLM, DeepSeek, Claude, GPT, "fusion" combos).

Plain Node.js (>=18). There are no dependencies, no build step and no linter.

## Commands

```bash
npm test                         # runs node test.js (file-existence/content smoke checks only)
node lib/proxy/src/server.js     # run the proxy directly (127.0.0.1:$CCP_PORT, default 8765)
curl http://127.0.0.1:8765/health
curl http://127.0.0.1:8765/v1/models
./bin/clap [--proxy DIR] [--update] [claude args...]
```

Because `test.js` is a single script with no test filtering, the only way to run one check is to comment out the others.

## Known breakage (as of this writing)

- `package.json` has no `"type": "module"`. `bin/clap` and `lib/proxy/src/*.js` use ESM `import`, and `test.js`/`preinstall.js` use `require`. Node auto-detects ESM for `test.js` (because of `import.meta`) and then fails on `require`. Choose one module system before you touch the tests.
- `bin/clap`: `startProxy` uses `await` but is not `async`, which is a SyntaxError (`node --check bin/clap` fails).
- `bin/clap`: `BUNDLED_PROXY` resolves to `bin/scripts/proxy`, but the bundled proxy actually lives at `lib/proxy`.
- `lib/proxy/src/server.js` imports `./codeium.js`, which exists, but README and test.js don't list it.
- Strings left over from the earlier `clap-agent` naming appear in `test.js`/`preinstall.js`, and `package.json` has placeholder author/repo fields.

## Architecture

**Launcher (`bin/clap`)**
1. Loads `KEY=VALUE` lines from `$CLAP_WORKSPACE/.env.global` (default `~/repos/_ai_workspace/.env.global`) into `process.env`. If `CCP_API_KEY` is unset, it is copied from `COGNITION_API_KEY`.
2. Resolves the proxy directory in this order: `--proxy DIR`, then `--update` (which `git clone`s into `$CLAP_CACHE_DIR`, default `~/.clap/cognition-claude-proxy`), then the cached clone, then the bundled copy. A directory is valid if it contains `src/server.js`.
3. If `/health` already responds, it reuses that proxy. If the port is taken by something else, it refuses to start. Otherwise it spawns a detached `node src/server.js`, logs to `$CLAP_CACHE_DIR/proxy.log`, and polls `/health` for up to 5s.
4. Sets `ANTHROPIC_BASE_URL=http://127.0.0.1:$PORT/v1` and spawns `claude` with the remaining args. `--proxy` and `--update` are removed from those args.

**Proxy (`lib/proxy/src/`)**: the request path is `server.js` → `translate.js` → `codeium.js` → `proto.js`.
- `server.js`: HTTP routes are `/health`, `/v1/models`, `/v1/messages` (streaming and non-streaming) and `/v1/messages/count_tokens` (a rough estimate: bytes divided by 8).
  - Upstream failures are retried up to `CCP_MAX_ATTEMPTS` times, except auth, precondition and "prompt is too long" errors.
  - For streaming requests, the proxy buffers upstream events until the first content-bearing one arrives, and only then commits the 200/SSE response. A failure before that point still returns a proper HTTP error and can be retried. A failure after commit is sent as an SSE `error` event.
- `translate.js`: converts between Anthropic messages and the internal "chisel" message shape (roles 1=user, 2=assistant, 4=tool_result) in both directions, including thinking/signature blocks and tool calls.
  - It **replaces Claude Code's entire system prompt** with a short neutral one, keeping only the `# Environment` section, because the upstream content filter rejects phrases in Claude Code's prompt.
  - It also trims tool descriptions (480 chars max) and sanitizes tool_use IDs to `^[a-zA-Z0-9_-]+$` in both directions.
- `codeium.js`: Connect-RPC client for `GetChatMessage`. It impersonates the `devin-cli`/`chisel` client metadata and clamps sampling params into the range upstream accepts.
- `proto.js`: a hand-written protobuf wire codec with no schema. Field numbers are hard-coded in `codeium.js` and `models.js`, so a protocol change means editing those numbers by hand.
- `models.js`: fetches the model catalog live from `GetCliModelConfigs`. If that fails, it falls back to the `models.json` snapshot. The result is cached for the life of the process.
- `config.js`: API key comes from `CCP_API_KEY`, otherwise from `windsurf_api_key` in the Devin CLI's `credentials.toml` (`~/.config/devin/credentials.toml`, overridable via `CCP_CREDENTIALS`).

`lib/proxy/claude-settings.json` is a Claude Code `modelPicker` config listing the upstream model IDs. A `[1m]` suffix marks 1M-context models, and `behavesAs` maps a model to a Claude model.

## Environment variables

| Var | Purpose |
|---|---|
| `CCP_PORT` / `PROXY_PORT` | Proxy port (default 8765) |
| `CCP_API_KEY` / `COGNITION_API_KEY` | Upstream key |
| `CCP_CREDENTIALS` | Path to Devin `credentials.toml` |
| `CCP_UPSTREAM` | Upstream base URL (default `https://server.codeium.com`) |
| `CCP_DEFAULT_MODEL` | Model used when the request has none (default `swe-2-high`) |
| `CCP_MAX_ATTEMPTS` | Upstream retry cap (default 8) |
| `CCP_DEBUG` | Log requests and dump each request body to `$TMPDIR/ccp-req-*.json` |
| `CCP_DEBUG_SSE` | Write the outgoing SSE stream to `$TMPDIR/ccp-sse-*.log` |
| `CLAP_CACHE_DIR` | Proxy clone and log location (default `~/.clap`) |
| `CLAP_WORKSPACE` | Directory containing `.env.global` |
