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
```

## What's Included

Only the essential files from cognition-claude-proxy:
- `src/server.js` - Proxy server
- `src/config.js` - API key configuration
- `src/models.js` - **Model mapping logic**
- `src/models.json` - **Model definitions**
- `src/translate.js` - Message translation
- `src/proto.js` - Protocol buffer handling

No unnecessary files, no bloat.

## Requirements

- Node.js v18+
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

The bundled proxy includes full model mapping support:
- Claude models (claude-3-5-sonnet, claude-3-haiku, etc.)
- Context window configurations
- Token limits
- Model family mappings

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
