# @humanitzer/mcp

[![npm](https://img.shields.io/npm/v/@humanitzer/mcp.svg)](https://www.npmjs.com/package/@humanitzer/mcp) [![CI](https://github.com/humanitzer/mcp/actions/workflows/ci.yml/badge.svg)](https://github.com/humanitzer/mcp/actions/workflows/ci.yml) [![license: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)

[Model Context Protocol](https://modelcontextprotocol.io) server for [Humanitzer](https://humanitzer.com). Gives Claude, Cursor and other MCP clients three tools:

| Tool | Input | Does |
| --- | --- | --- |
| `humanize` | `text` (30+ words), `mode?` (`standard`, `academic`, `casual`) | Rewrites AI-sounding text so it reads as human |
| `detect` | `text` (80+ words) | AI probability with per-sentence scores |
| `history` | `kind?`, `limit?` (1-100), `cursor?` | Recent humanize and detect requests |

You need an API key from https://humanitzer.com/app/developers.

API and MCP access is included with the **Pro** and **Max** plans (https://humanitzer.com/pricing). On the free plan, calls fail with `plan_required` (402) and an upgrade link; once you run out of monthly words and credits they fail with `quota_exceeded` (402).

## Remote server (recommended)

Humanitzer hosts a Streamable HTTP MCP server at **`https://humanitzer.com/mcp`**. Nothing to install; authenticate with your key as a bearer token.

Claude Code:

```sh
claude mcp add --transport http humanitzer https://humanitzer.com/mcp --header "Authorization: Bearer hz_live_..."
```

Clients that take a JSON config (Cursor, Claude Code `.mcp.json`, etc.):

```json
{
  "mcpServers": {
    "humanitzer": {
      "type": "http",
      "url": "https://humanitzer.com/mcp",
      "headers": { "Authorization": "Bearer hz_live_..." }
    }
  }
}
```

## Local stdio server (this package)

For stdio-only clients such as Claude Desktop.

Claude Desktop, `claude_desktop_config.json`:

```json
{
  "mcpServers": {
    "humanitzer": {
      "command": "npx",
      "args": ["-y", "@humanitzer/mcp"],
      "env": { "HUMANITZER_API_KEY": "hz_live_..." }
    }
  }
}
```

Claude Code:

```sh
claude mcp add humanitzer -e HUMANITZER_API_KEY=hz_live_... -- npx -y @humanitzer/mcp
```

Environment: `HUMANITZER_API_KEY` (required), `HUMANITZER_BASE_URL` (optional API origin). Supports MCP protocol versions 2025-06-18, 2025-03-26 and 2024-11-05.

## Development

```sh
npm install && npm test && npm run build
echo '{"jsonrpc":"2.0","id":1,"method":"tools/list"}' | HUMANITZER_API_KEY=hz_live_... node dist/index.js
```

## Links

- Website: https://humanitzer.com
- API docs: https://humanitzer.com/docs/api · OpenAPI spec: https://github.com/humanitzer/openapi
- SDK: https://github.com/humanitzer/humanitzer-js · CLI: https://github.com/humanitzer/cli · MCP: https://github.com/humanitzer/mcp

## License

MIT © Humanitzer
