// A2A（Agent2Agent）JSON-RPC：同时认 v1.0（SendMessage，部件按成员名区分，ROLE_AGENT）和 v0.3（message/send，kind 区分）。
// 只有一种回答：一条 Message（不建 Task、不流式），因为我们每轮都是马上答完。
import { randomUUID } from "node:crypto";
import { type AgentReply, converse, type Understand } from "./agent";

type Rpc = {
  jsonrpc?: string;
  id?: string | number | null;
  method?: string;
  params?: Record<string, unknown>;
};

const V1 = new Set([
  "SendMessage",
  "SendStreamingMessage",
  "GetTask",
  "ListTasks",
  "CancelTask",
  "SubscribeToTask",
]);

export const rpcError = (id: Rpc["id"], code: number, message: string) => ({
  jsonrpc: "2.0",
  id: id ?? null,
  error: { code, message },
});

/** 从对方的消息里取出文字和结构化数据（两个版本的部件格式都认）。 */
export function readMessage(message: unknown) {
  const m = (message ?? {}) as Record<string, unknown>;
  const parts = Array.isArray(m.parts)
    ? (m.parts as Record<string, unknown>[])
    : [];
  const text = parts
    .map((p) => (typeof p?.text === "string" ? p.text : ""))
    .filter(Boolean)
    .join("\n")
    .slice(0, 8000);
  const dataPart = parts.find(
    (p) => p && typeof p.data === "object" && p.data !== null
  );
  return { text, data: dataPart?.data, contextId: m.contextId ?? m.context_id };
}

export function agentMessage(r: AgentReply, v1: boolean) {
  const base = { messageId: randomUUID(), contextId: r.contextId };
  return v1
    ? {
        ...base,
        role: "ROLE_AGENT",
        parts: [
          { text: r.text },
          { data: r.data, mediaType: "application/json" },
        ],
      }
    : {
        ...base,
        kind: "message",
        role: "agent",
        parts: [
          { kind: "text", text: r.text },
          { kind: "data", data: r.data },
        ],
      };
}

export async function handleRpc(
  body: Rpc,
  headerVersion: string | null,
  understand?: Understand
) {
  const { id, method } = body ?? {};
  if (!body || body.jsonrpc !== "2.0" || typeof method !== "string")
    return { reply: rpcError(id, -32600, "Invalid JSON-RPC request") };
  const v1 = V1.has(method) || headerVersion === "1.0";
  if (method === "SendMessage" || method === "message/send") {
    const msg = readMessage(body.params?.message);
    if (!msg.text && !msg.data)
      return {
        reply: rpcError(id, -32602, "message.parts needs a text or data part"),
      };
    const r = await converse(msg, understand);
    const message = agentMessage(r, v1);
    return {
      reply: {
        jsonrpc: "2.0",
        id: id ?? null,
        result: v1 ? { message } : message,
      },
      known: r.known,
    };
  }
  if (
    method === "GetTask" ||
    method === "tasks/get" ||
    method === "CancelTask" ||
    method === "tasks/cancel" ||
    method === "SubscribeToTask" ||
    method === "tasks/resubscribe"
  ) {
    return {
      reply: rpcError(
        id,
        -32001,
        "Task not found: this agent answers every message right away and keeps no tasks"
      ),
    };
  }
  if (method === "SendStreamingMessage" || method === "message/stream") {
    return {
      reply: rpcError(
        id,
        -32004,
        "Streaming is not supported; use SendMessage (v1.0) or message/send (v0.3)"
      ),
    };
  }
  if (method === "ListTasks")
    return { reply: { jsonrpc: "2.0", id: id ?? null, result: { tasks: [] } } };
  return { reply: rpcError(id, -32601, `Method not found: ${method}`) };
}
