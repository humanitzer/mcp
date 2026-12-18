#!/usr/bin/env node
// Stdio MCP server (newline-delimited JSON-RPC). Hand-written to stay zero-dep; tools only.
import { createInterface } from 'node:readline';
import { Humanitzer, HumanitzerError } from '@humanitzer/sdk';

const apiKey = process.env.HUMANITZER_API_KEY;
if (!apiKey) {
  console.error('HUMANITZER_API_KEY is required');
  process.exit(1);
}
const hz = new Humanitzer({ apiKey, ...(process.env.HUMANITZER_BASE_URL ? { baseUrl: process.env.HUMANITZER_BASE_URL } : {}) });

const VERSIONS = ['2025-06-18', '2025-03-26', '2024-11-05'];
const tools = [
  {
    name: 'humanize',
    description: 'Rewrite AI-sounding text so it reads as written by a person. Needs at least 30 words.',
    inputSchema: {
      type: 'object',
      properties: { text: { type: 'string' }, mode: { type: 'string', enum: ['standard', 'academic', 'casual'] } },
      required: ['text'],
    },
  },
  {
    name: 'detect',
    description: 'Estimate how likely text is AI-written, with per-sentence scores. Needs at least 80 words.',
    inputSchema: { type: 'object', properties: { text: { type: 'string' } }, required: ['text'] },
  },
  {
    name: 'history',
    description: "List the account's recent humanize and detect requests.",
    inputSchema: {
      type: 'object',
      properties: {
        kind: { type: 'string', enum: ['humanize', 'detect'] },
        limit: { type: 'integer', minimum: 1, maximum: 100 },
        cursor: { type: 'integer' },
      },
    },
  },
];

type Req = { jsonrpc: '2.0'; id?: string | number | null; method?: string; params?: Record<string, unknown> };

async function callTool(name: string, a: Record<string, unknown>) {
  try {
    if (name === 'humanize') {
      const r = await hz.humanize(String(a.text ?? ''), a.mode ? { mode: a.mode as 'standard' } : {});
      return { content: [{ type: 'text', text: r.text }], structuredContent: r };
    }
    const r =
      name === 'detect'
        ? await hz.detect(String(a.text ?? ''))
        : await hz.history(a as { kind?: 'humanize' | 'detect'; limit?: number; cursor?: number });
    return { content: [{ type: 'text', text: JSON.stringify(r) }], structuredContent: r };
  } catch (err) {
    const msg = err instanceof HumanitzerError ? `${err.code}: ${err.message}${err.details?.upgrade_url ? ` Upgrade: ${err.details.upgrade_url}` : ''}` : String(err);
    return { content: [{ type: 'text', text: msg }], isError: true };
  }
}

async function handle(msg: Req): Promise<object | null> {
  const id = msg.id ?? null;
  const ok = (result: unknown) => ({ jsonrpc: '2.0', id, result });
  const fail = (code: number, message: string) => ({ jsonrpc: '2.0', id, error: { code, message } });
  if (msg.id === undefined) return null; // notification
  switch (msg.method) {
    case 'initialize': {
      const want = String(msg.params?.protocolVersion ?? '');
      return ok({
        protocolVersion: VERSIONS.includes(want) ? want : VERSIONS[0],
        capabilities: { tools: {} },
        serverInfo: { name: 'humanitzer', version: '0.1.0' },
      });
    }
    case 'ping':
      return ok({});
    case 'tools/list':
      return ok({ tools });
    case 'tools/call': {
      const name = String(msg.params?.name ?? '');
      if (!tools.some((t) => t.name === name)) return fail(-32602, `Unknown tool: ${name}`);
      return ok(await callTool(name, (msg.params?.arguments as Record<string, unknown>) ?? {}));
    }
    default:
      return fail(-32601, `Method not found: ${msg.method}`);
  }
}

const send = (o: object) => process.stdout.write(JSON.stringify(o) + '\n');
createInterface({ input: process.stdin }).on('line', (line) => {
  if (!line.trim()) return;
  let msg: Req;
  try {
    msg = JSON.parse(line) as Req;
  } catch {
    return send({ jsonrpc: '2.0', id: null, error: { code: -32700, message: 'Parse error' } });
  }
  handle(msg)
    .then((r) => r && send(r))
    .catch((e: unknown) => send({ jsonrpc: '2.0', id: msg.id ?? null, error: { code: -32603, message: String(e) } }));
});
