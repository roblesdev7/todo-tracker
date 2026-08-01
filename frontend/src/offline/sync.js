import { api } from "../api/client";
import { queueAdd, queueAll, queueRemove, isOnline } from "./store";

let flushing = false;

export async function enqueue(method, path, body, token) {
  const item = {
    id: crypto.randomUUID(),
    method,
    path,
    body,
    token,
    created_at: Date.now(),
  };
  await queueAdd(item);
  return item;
}

export async function flushQueue() {
  if (!isOnline() || flushing) return { synced: 0, failed: 0 };
  flushing = true;
  let synced = 0;
  let failed = 0;
  try {
    const items = await queueAll();
    items.sort((a, b) => a.created_at - b.created_at);
    for (const item of items) {
      try {
        await api.requestRaw(item.method, item.path, item.body, item.token);
        await queueRemove(item.id);
        synced++;
      } catch {
        failed++;
      }
    }
  } finally {
    flushing = false;
  }
  return { synced, failed };
}

export function setupSyncOnReconnect(onFlushed) {
  const handler = async () => {
    if (!isOnline()) return;
    const result = await flushQueue();
    if (result.synced > 0) onFlushed?.(result);
  };
  window.addEventListener("online", handler);
  return () => window.removeEventListener("online", handler);
}
