import { createContext, useContext, useState, useCallback, useEffect } from "react";
import { api } from "../api/client";
import { useAuth } from "./AuthContext";
import { cacheGet, cacheSet, isOnline } from "../offline/store";
import { enqueue, setupSyncOnReconnect, flushQueue } from "../offline/sync";

const TodoContext = createContext(null);

async function mutate(method, path, body, token) {
  if (!isOnline()) {
    await enqueue(method, path, body, token);
    return { success: true, data: null, offline: true };
  }
  return api.requestRaw(method, path, body, token);
}

export function TodoProvider({ children }) {
  const { token } = useAuth();
  const [lists, setLists] = useState([]);
  const [summary, setSummary] = useState(null);
  const [pendingSync, setPendingSync] = useState(0);

  const refreshPending = useCallback(async () => {
    const { queueAll } = await import("../offline/store");
    const q = await queueAll();
    setPendingSync(q.length);
  }, []);

  useEffect(() => {
    refreshPending();
    return setupSyncOnReconnect(async () => {
      await refreshPending();
    });
  }, [refreshPending]);

  const fetchLists = useCallback(async () => {
    if (!token) return;
    try {
      const res = await api.get("/lists", token);
      setLists(res.data ?? []);
      await cacheSet("lists", res.data ?? []);
    } catch {
      const cached = await cacheGet("lists");
      if (cached) setLists(cached);
    }
  }, [token]);

  const fetchSummary = useCallback(async () => {
    if (!token) return;
    try {
      const res = await api.get("/dashboard", token);
      setSummary(res.data);
      await cacheSet("summary", res.data);
    } catch {
      const cached = await cacheGet("summary");
      if (cached) setSummary(cached);
    }
  }, [token]);

  const fetchTasks = useCallback(async (view, extras = {}) => {
    if (!token) return [];
    const params = new URLSearchParams({ view, ...extras });
    const cacheKey = `tasks:${params.toString()}`;
    try {
      const res = await api.get(`/tasks?${params}`, token);
      await cacheSet(cacheKey, res.data ?? []);
      return res.data ?? [];
    } catch {
      const cached = await cacheGet(cacheKey);
      return cached ?? [];
    }
  }, [token]);

  const fetchTask = useCallback(async (id) => {
    try {
      const res = await api.get(`/tasks/${id}`, token);
      return res.data;
    } catch {
      const { cacheGet } = await import("../offline/store");
      const keys = ["today", "inbox", "upcoming", "overdue"];
      for (const view of keys) {
        const cached = await cacheGet(`tasks:view=${view}`);
        const hit = cached?.find((t) => t.id === id);
        if (hit) return hit;
      }
      const listsCached = await cacheGet("lists");
      if (listsCached) {
        for (const list of listsCached) {
          const cached = await cacheGet(`tasks:view=list&list_id=${list.id}`);
          const hit = cached?.find((t) => t.id === id);
          if (hit) return hit;
        }
      }
      throw new Error("Tarea no disponible sin conexión");
    }
  }, [token]);

  const createTask = useCallback(async (payload) => {
    await mutate("POST", "/tasks", payload, token);
    await fetchSummary();
    await refreshPending();
    return { offline: !isOnline() };
  }, [token, fetchSummary, refreshPending]);

  const completeTask = useCallback(async (id) => {
    await mutate("POST", `/tasks/${id}/complete`, {}, token);
    await fetchSummary();
    await refreshPending();
  }, [token, fetchSummary, refreshPending]);

  const reopenTask = useCallback(async (id) => {
    await mutate("POST", `/tasks/${id}/reopen`, {}, token);
    await fetchSummary();
    await refreshPending();
  }, [token, fetchSummary, refreshPending]);

  const rescheduleTask = useCallback(async (id, due_date) => {
    await mutate("POST", `/tasks/${id}/reschedule`, { due_date }, token);
    await fetchSummary();
    await refreshPending();
  }, [token, fetchSummary, refreshPending]);

  const deleteTask = useCallback(async (id) => {
    await mutate("DELETE", `/tasks/${id}`, undefined, token);
    await fetchSummary();
    await refreshPending();
  }, [token, fetchSummary, refreshPending]);

  const updateTask = useCallback(async (id, payload) => {
    await mutate("PUT", `/tasks/${id}`, payload, token);
    await fetchSummary();
    await refreshPending();
  }, [token, fetchSummary, refreshPending]);

  const addSubtask = useCallback(async (taskId, title) => {
    const res = await api.post(`/tasks/${taskId}/subtasks`, { title }, token);
    return res.data;
  }, [token]);

  const toggleSubtask = useCallback(async (id) => {
    await api.post(`/subtasks/${id}/toggle`, {}, token);
  }, [token]);

  const deleteSubtask = useCallback(async (id) => {
    await api.delete(`/subtasks/${id}`, token);
  }, [token]);

  const createList = useCallback(async (payload) => {
    await api.post("/lists", payload, token);
    await fetchLists();
  }, [token, fetchLists]);

  const deleteList = useCallback(async (id) => {
    await api.delete(`/lists/${id}`, token);
    await fetchLists();
    await fetchSummary();
  }, [token, fetchLists, fetchSummary]);

  const syncNow = useCallback(async () => {
    const result = await flushQueue();
    await refreshPending();
    await fetchSummary();
    await fetchLists();
    return result;
  }, [refreshPending, fetchSummary, fetchLists]);

  return (
    <TodoContext.Provider
      value={{
        lists,
        summary,
        pendingSync,
        fetchLists,
        fetchSummary,
        fetchTasks,
        fetchTask,
        createTask,
        completeTask,
        reopenTask,
        rescheduleTask,
        deleteTask,
        updateTask,
        addSubtask,
        toggleSubtask,
        deleteSubtask,
        createList,
        deleteList,
        syncNow,
      }}
    >
      {children}
    </TodoContext.Provider>
  );
}

export const useTodo = () => useContext(TodoContext);
