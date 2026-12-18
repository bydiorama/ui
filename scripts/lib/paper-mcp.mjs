// A small client for Paper's local MCP server (Paper desktop, no sign-in).
// The remote server needs OAuth, so scripts use this one; it answers only while
// the Paper app runs. If it times out while the app is open, restart Paper.

const URL_ = process.env.PAPER_MCP_URL ?? "http://127.0.0.1:29979/mcp";

function parse(text) {
  // The server answers with server-sent events; the result is the last data line.
  const lines = text.split("\n").filter((line) => line.startsWith("data: "));
  const payload = lines.length ? lines.at(-1).slice(6) : text;
  return JSON.parse(payload);
}

export async function connect({ timeout = 120_000 } = {}) {
  let session;
  let id = 0;
  const post = async (body) => {
    const response = await fetch(URL_, {
      method: "POST",
      headers: {
        "content-type": "application/json",
        accept: "application/json, text/event-stream",
        ...(session ? { "mcp-session-id": session } : {}),
      },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(timeout),
    });
    session ??= response.headers.get("mcp-session-id");
    const text = await response.text();
    if (!response.ok) throw new Error(`Paper MCP ${response.status}: ${text.slice(0, 300)}`);
    return text ? parse(text) : undefined;
  };

  try {
    await post({
      jsonrpc: "2.0",
      id: ++id,
      method: "initialize",
      params: { protocolVersion: "2025-06-18", capabilities: {}, clientInfo: { name: "diorama-ui-scripts", version: "1" } },
    });
  } catch (error) {
    throw new Error(`Paper's local MCP server at ${URL_} did not answer (${error.message}). Open Paper, or restart it if it is open.`);
  }
  await post({ jsonrpc: "2.0", method: "notifications/initialized" });

  return {
    async listTools() {
      return (await post({ jsonrpc: "2.0", id: ++id, method: "tools/list" })).result.tools;
    },
    // Returns the text of the tool's answer; throws when Paper reports an error.
    async call(name, args = {}) {
      const message = await post({ jsonrpc: "2.0", id: ++id, method: "tools/call", params: { name, arguments: args } });
      if (message.error) throw new Error(`${name}: ${message.error.message}`);
      const text = (message.result.content ?? []).filter((part) => part.type === "text").map((part) => part.text).join("\n");
      if (message.result.isError) throw new Error(`${name}: ${text}`);
      return text;
    },
  };
}
