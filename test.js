"use strict";
// Smoke test: starts the bridge and checks that it lists tools from the live server.
const { spawn } = require("node:child_process");
const readline = require("node:readline");

const child = spawn(process.execPath, [require("node:path").join(__dirname, "index.js")], {
  stdio: ["pipe", "pipe", "inherit"],
});
const send = (m) => child.stdin.write(JSON.stringify(m) + "\n");
const rl = readline.createInterface({ input: child.stdout });
const timer = setTimeout(() => { console.error("timeout"); child.kill(); process.exit(1); }, 20000);

rl.on("line", (line) => {
  const msg = JSON.parse(line);
  if (msg.id === 1) {
    send({ jsonrpc: "2.0", method: "notifications/initialized" });
    send({ jsonrpc: "2.0", id: 2, method: "tools/list" });
  } else if (msg.id === 2) {
    const names = msg.result.tools.map((t) => t.name);
    console.log(`ok: ${names.length} tools: ${names.join(", ")}`);
    clearTimeout(timer);
    child.kill();
    process.exit(names.includes("shorten_link") ? 0 : 1);
  }
});

send({
  jsonrpc: "2.0",
  id: 1,
  method: "initialize",
  params: { protocolVersion: "2025-06-18", capabilities: {}, clientInfo: { name: "bridge-test", version: "0" } },
});
