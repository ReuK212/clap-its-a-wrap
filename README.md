# clap-its-a-wrap

**CLAP** (Claude + Local Anthropic Proxy) - Minimal wrapper with model mapping.

## What is it?

A lightweight Node.js package that wraps Claude Code with a local proxy that includes **model mapping**. 

The command is still `clap` (just like `claude`):
```bash
clap "Your prompt here"
```

## Features

- ✅ Works from any directory
- ✅ Auto-manages proxy with model mapping
- ✅ Supports `--proxy` and `--update` flags
- ✅ Pure Node.js, no Python required
- ✅ Minimal footprint (only essential files)

## Installation

```bash
npm install -g clap-its-a-wrap
clap --doctor        # checks Node, claude, git and the API key; offers to install/update claude
```

No install scripts run, so npm asks for no approvals. `clap --doctor` installs a
missing `claude` with Anthropic's native installer (into `~/.local`, no sudo), after
asking.

## Usage

```bash
# Basic usage
clap "Fix the authentication bug"

# With model specification
clap --model claude-3-5-sonnet "Review this PR"

# Force download latest proxy
clap --update "Get latest version"

# Use specific proxy path
clap --proxy /path/to/proxy "Custom proxy"

# Show the running proxy's model routes and what it has rerouted so far
clap --routes

# Choose which upstream models are allowed and where blocked requests go
clap --setup-models

# Check (and fix) what clap needs
clap --doctor
```

## What's Included

Only the essential files from cognition-claude-proxy:
- `src/server.js` - Proxy server
- `src/config.js` - API key configuration
- `src/codeium.js` - Upstream Connect-RPC client
- `src/models.js` - **Model mapping logic**
- `src/models.json` - **Model definitions**
- `src/translate.js` - Message translation
- `src/proto.js` - Protocol buffer handling

No unnecessary files, no bloat.

## Requirements

- Node.js v18.19+
- Claude Code CLI (`claude` command); `clap --doctor` can install it
- An upstream API key: `COGNITION_API_KEY` / `CCP_API_KEY`, or a Devin CLI login
  (`~/.config/devin/credentials.toml`). The Devin CLI itself is not needed: the proxy
  talks to the backend directly.
- git (only for the `--update` flag)

## Command Name

The command is **`clap`** (same as before), not `clap-its-a-wrap`. The package name is `clap-its-a-wrap` for npm, but the installed command is:

```bash
$ which clap
# /usr/local/bin/clap

$ clap --help
# Runs the wrapper
```

## Structure

```
clap-its-a-wrap/
├── bin/
│   └── clap              # CLI entry point
├── lib/
│   └── proxy/
│       └── src/          # Minimal proxy with model mapping
│           ├── server.js
│           ├── config.js
│           ├── codeium.js
│           ├── models.js      # ✅ Model mapping
│           ├── models.json     # ✅ Model definitions
│           ├── translate.js
│           └── proto.js
├── package.json
├── test.js              # Tests
├── README.md
└── LICENSE
```

## Model Mapping

Claude Code keeps asking for Claude models; the proxy reroutes them to SWE models
(`lib/proxy/src/routes.json`):

| Claude Code asks for | Sent upstream as |
|---|---|
| `claude-opus-*`, `claude-fable-*` | `swe-2-max` |
| `claude-sonnet-*` | `swe-2-high` |
| `claude-haiku-*` (background tasks) | `swe-2-medium` |
| any other `claude-*` | `swe-2-high` |

Other model ids (e.g. `--model glm-5-2`) pass through untouched. Override per run:

```bash
CCP_ROUTES='{"claude-opus-*":"swe-2-high"}' clap "..."   # change a route
CCP_ROUTING=off clap --model claude-sonnet-5-5-medium     # no rerouting
```

Every answer starts with the upstream model that actually wrote it:

```
$ clap -p "who are you?"
[model: swe-2-max]
I'm an AI coding assistant accessed via an API. ...
```

The proxy strips that line from the conversation history before it goes upstream,
so the model never sees it. Turn it off with `CCP_SHOW_MODEL=off` (restart the proxy).

Route targets must be ids from `curl http://127.0.0.1:8765/v1/models`. `clap --routes`
lists the routes the running proxy uses and every model it has seen, and the proxy
log (`~/.clap/proxy.log`) shows each `[route] requested -> upstream`. Route changes
apply only after the running proxy is restarted.

Because Claude Code believes it is talking to Claude (up to a 1M-token window) while
SWE-2 has 262K, `clap` sets `CLAUDE_CODE_AUTO_COMPACT_WINDOW=262000` so auto-compact
kicks in in time. Set it yourself to override; it is left alone with `CCP_ROUTING=off`.

This is the **main point** of the proxy wrapper.

## Restricting models

`clap --setup-models` walks you through three steps:

1. **Allowed models**: comma-separated upstream ids or globs (`swe-2-high,swe-1-*`),
   checked against the live catalog (`?` lists every model, `? swe` searches).
   `all` removes the limit.
2. **Blocked requests**: either rerouted to one of the allowed models, or rejected
   with an error that names the allowlist.
3. **Apply**: offers to restart the running proxy so the list takes effect.

Out of the box (no `~/.clap/models.json` yet) the bundled default
`lib/proxy/src/policy.json` applies: every `swe-2-*` model is allowed and anything
else is sent to `swe-2-high`. To lift the limit, run `clap --setup-models` and
answer `all`.

The answers are saved in `~/.clap/models.json`, which replaces the default:

```json
{ "allowed": ["swe-2-high", "swe-2-medium"], "reroute_blocked_to": "swe-2-high" }
```

The check runs on the upstream model *after* routing, so it covers `--model`,
background Haiku calls, subagents and anything else that reaches the proxy. For
example, with the list above Opus (routed to `swe-2-max`) lands on `swe-2-high`.
`clap --routes` shows the list and marks every blocked request. For a one-off
override, set `CCP_ALLOWED_MODELS="swe-2-high"` and/or `CCP_REROUTE_BLOCKED_TO=""`
(`""` means reject) and restart the proxy.

To also limit what Claude Code's `/model` picker offers, add `availableModels` and
`enforceAvailableModels: true` to `~/.claude/settings.json`.

## Publishing

```bash
# Bump version
npm version patch

# Publish to npm
npm publish
```

## License

MIT License - see [LICENSE](LICENSE)
