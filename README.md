# trakd.link MCP server

Let an AI assistant shorten links and read click analytics on [trakd.link](https://trakd.link).

This repository holds the docs and a tiny stdio bridge for the **hosted** server. The service itself runs at `https://trakd.link/mcp` (Streamable HTTP); its source is not in this repo.

## Connect

Most clients can use the hosted endpoint directly:

```bash
claude mcp add --transport http trakd https://trakd.link/mcp
```

```json
{ "mcpServers": { "trakd": { "type": "http", "url": "https://trakd.link/mcp" } } }
```

For clients that only speak stdio, use the bridge in this repo (Node 18+, no dependencies):

```json
{ "mcpServers": { "trakd": { "command": "node", "args": ["/path/to/trakd-link-mcp/index.js"] } } }
```

## Signing in (no keys in chat)

1. The assistant calls `connect_account`, which needs no credentials. It returns an approval link and a short code.
2. You open the link, log in or create a free account, check the code matches, and click **Approve**.
3. The assistant calls `check_connection` until it reports "connected".

Access is stored as a revocable key named `AI: <app>` in your trakd.link dashboard. The assistant never sees your password, and it only receives a long-lived key if it asked for one and you ticked the box. Requests expire after 10 minutes and work once.

Already have an API key? Send it as `Authorization: Bearer sk_...`, or set `TRAKD_API_KEY` for the bridge.

## Tools

| Tool | What it does |
| --- | --- |
| `connect_account` | Start the browser-approval sign-in |
| `check_connection` | Poll for approval |
| `shorten_link` | Create a short link (custom slug, title, tags, expiry, password, UTM) |
| `list_links` | List and search your links |
| `get_link` | Details and recent clicks for one link |
| `get_link_stats` | Click totals and trend; sources, countries and devices on Basic and Pro |
| `update_link` | Change destination, title, tags or expiry |
| `delete_link` | Delete a link (requires `confirm=true`) |
| `get_account` | Plan, quota used and remaining |

Plans: Free (25 links), Basic (500), Pro (2,500). Quotas count links that currently exist, and the same limits apply as in the REST API.

## More

- Docs: https://trakd.link/api-docs
- `llms.txt`: https://trakd.link/llms.txt
- OpenAPI: https://trakd.link/api/v1/openapi.json
- Server card: https://trakd.link/.well-known/mcp/server-card.json
- Official MCP Registry name: `link.trakd/trakd`
- Support: support@wickedapi.com

## Development

```bash
npm test   # starts the bridge and lists tools from the live server
```

MIT licensed.
