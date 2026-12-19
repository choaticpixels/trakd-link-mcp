#!/usr/bin/env node
"use strict";

// Minimal stdio -> Streamable HTTP bridge for the hosted trakd.link MCP server.
// It holds no logic of its own: every JSON-RPC message read from stdin is POSTed
// to the remote endpoint and the reply is written to stdout. No dependencies.
//
// Most clients can connect to https://trakd.link/mcp directly; use this only for
// clients that speak stdio.
//
// Env: TRAKD_MCP_URL (default https://trakd.link/mcp), TRAKD_API_KEY (optional).

const readline = require("node:readline");

const ENDPOINT = process.env.TRAKD_MCP_URL || "https://trakd.link/mcp";
const API_KEY = process.env.TRAKD_API_KEY || "";

let sessionId = null;
let queue = Promise.resolve();

const out = (value) => process.stdout.write(JSON.stringify(value) + "\n");
const warn = (text) => process.stderr.write(`[trakd-link-mcp] ${text}\n`);

function failure(id, message) {
  if (id === undefined || id === null) return;
  out({ jsonrpc: "2.0", id, error: { code: -32603, message } });
}

async function forward(line) {
  let msg;
  try {
    msg = JSON.parse(line);
  } catch {
    out({ jsonrpc: "2.0", id: null, error: { code: -32700, message: "Parse error" } });
    return;
  }
  const id = Array.isArray(msg) ? undefined : msg.id;

  const headers = {
    "Content-Type": "application/json",
    Accept: "application/json, text/event-stream",
  };
  if (sessionId) headers["Mcp-Session-Id"] = sessionId;
  if (API_KEY) headers.Authorization = `Bearer ${API_KEY}`;

  let res;
  try {
    res = await fetch(ENDPOINT, { method: "POST", headers, body: line });
  } catch (err) {
    warn(`request failed: ${err.message}`);
    failure(id, `Could not reach ${ENDPOINT}: ${err.message}`);
    return;
  }

  const sid = res.headers.get("mcp-session-id");
  if (sid) sessionId = sid;
  if (res.status === 202) return; // notification accepted, nothing to relay

  const text = (await res.text()).trim();
  if (!text) {
    if (!res.ok) failure(id, `HTTP ${res.status}`);
    return;
  }

  const type = res.headers.get("content-type") || "";
  const bodies = type.includes("text/event-stream")
    ? text
        .split("\n")
        .filter((l) => l.startsWith("data:"))
        .map((l) => l.slice(5).trim())
    : [text];

  for (const body of bodies) {
    try {
      out(JSON.parse(body));
    } catch {
      failure(id, `HTTP ${res.status}: unexpected response`);
    }
  }
}

readline.createInterface({ input: process.stdin }).on("line", (raw) => {
  const line = raw.trim();
  if (!line) return;
  queue = queue.then(() => forward(line)).catch((err) => warn(err.message));
});
