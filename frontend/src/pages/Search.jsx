import { useState, useEffect, useCallback } from "react";
import { useTodo } from "../context/TodoContext";
import TaskItem from "../components/tasks/TaskItem";
import TaskDetailSheet from "../components/tasks/TaskDetailSheet";

export default function Search() {
  const { fetchTasks, completeTask, reopenTask, rescheduleTask } = useTodo();
  const [query, setQuery] = useState("");
  const [tasks, setTasks] = useState([]);
  const [loading, setLoading] = useState(false);
  const [selectedId, setSelectedId] = useState(null);

  const search = useCallback(async (q) => {
    if (!q.trim()) {
      setTasks([]);
      return;
    }
    setLoading(true);
    const data = await fetchTasks("search", { q: q.trim() });
    setTasks(data);
    setLoading(false);
  }, [fetchTasks]);

  useEffect(() => {
    const t = setTimeout(() => search(query), 300);
    return () => clearTimeout(t);
  }, [query, search]);

  const reload = () => search(query);

  return (
    <div className="space-y-4 pb-28">
      <h2 className="text-2xl font-bold text-gray-900">Buscar</h2>
      <input
        type="search"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        placeholder="Buscar tareas…"
        autoFocus
        className="w-full border-2 border-indigo-200 rounded-xl px-4 py-3 text-sm outline-none focus:border-indigo-500"
      />

      {loading ? (
        <p className="text-center text-gray-400 py-8 text-sm">Buscando…</p>
      ) : query && tasks.length === 0 ? (
        <p className="text-center text-gray-400 py-8 text-sm">Sin resultados</p>
      ) : (
        <div className="space-y-2">
          {tasks.map((task) => (
            <TaskItem
              key={task.id}
              task={task}
              onComplete={async (t) => {
                if (t.is_done) await reopenTask(t.id);
                else await completeTask(t.id);
                reload();
              }}
              onReschedule={async (t) => {
                const d = new Date();
                d.setDate(d.getDate() + 1);
                await rescheduleTask(t.id, d.toISOString().slice(0, 10));
                reload();
              }}
              onSelect={(t) => setSelectedId(t.id)}
            />
          ))}
        </div>
      )}

      {selectedId && (
        <TaskDetailSheet
          taskId={selectedId}
          onClose={() => setSelectedId(null)}
          onUpdated={reload}
        />
      )}
    </div>
  );
}
