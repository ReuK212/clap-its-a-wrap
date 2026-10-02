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
```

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
- Claude Code CLI (`claude` command)
- git (for `--update` flag)
- curl (for health checks)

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
├── preinstall.js        # Pre-install checks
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

Route targets must be ids from `curl http://127.0.0.1:8765/v1/models`. `clap --routes`
lists the routes the running proxy uses and every model it has seen, and the proxy
log (`~/.clap/proxy.log`) shows each `[route] requested -> upstream`. Route changes
apply only after the running proxy is restarted.

Because Claude Code believes it is talking to Claude (up to a 1M-token window) while
SWE-2 has 262K, `clap` sets `CLAUDE_CODE_AUTO_COMPACT_WINDOW=262000` so auto-compact
kicks in in time. Set it yourself to override; it is left alone with `CCP_ROUTING=off`.

This is the **main point** of the proxy wrapper.

## Publishing

```bash
# Bump version
npm version patch

# Publish to npm
npm publish
```

## License

MIT License - see [LICENSE](LICENSE)
