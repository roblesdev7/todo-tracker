import { useEffect, useState, useCallback } from "react";
import { useTodo } from "../context/TodoContext";
import TaskItem from "../components/tasks/TaskItem";
import AddTaskBar from "../components/tasks/AddTaskBar";
import TaskDetailSheet from "../components/tasks/TaskDetailSheet";

export default function TaskView({ view, title, subtitle, listId, pinnedToToday }) {
  const { fetchTasks, completeTask, reopenTask, rescheduleTask } = useTodo();
  const [tasks, setTasks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedId, setSelectedId] = useState(null);

  const load = useCallback(async () => {
    setLoading(true);
    const extras = {};
    if (listId) extras.list_id = listId;
    const data = await fetchTasks(view, extras);
    setTasks(data);
    setLoading(false);
  }, [fetchTasks, view, listId]);

  const addOptimistic = useCallback((payload) => {
    const temp = {
      id: `temp-${Date.now()}`,
      title: payload.title,
      list_id: payload.list_id ?? null,
      due_date: payload.due_date ?? null,
      priority: payload.priority ?? "normal",
      is_done: false,
      is_overdue: false,
      pinned_to_today: !!payload.pinned_to_today,
      _pending: true,
    };
    setTasks((prev) => [temp, ...prev]);
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const handleComplete = async (task) => {
    if (task.is_done) await reopenTask(task.id);
    else await completeTask(task.id);
    load();
  };

  const handleReschedule = async (task) => {
    const d = new Date();
    d.setDate(d.getDate() + 1);
    await rescheduleTask(task.id, d.toISOString().slice(0, 10));
    load();
  };

  return (
    <div className="space-y-4 pb-36">
      <div>
        <h2 className="text-2xl font-bold text-gray-900">{title}</h2>
        {subtitle && <p className="text-sm text-gray-400">{subtitle}</p>}
      </div>

      {loading ? (
        <p className="text-center text-gray-400 py-12 text-sm">Cargando…</p>
      ) : tasks.length === 0 ? (
        <div className="text-center py-12">
          <p className="text-4xl mb-2">✨</p>
          <p className="text-gray-400 text-sm">Sin tareas aquí</p>
        </div>
      ) : (
        <div className="space-y-2">
          {tasks.map((task) => (
            <TaskItem
              key={task.id}
              task={task}
              onComplete={task._pending ? undefined : handleComplete}
              onReschedule={task._pending ? undefined : handleReschedule}
              onSelect={task._pending ? undefined : (t) => setSelectedId(t.id)}
            />
          ))}
        </div>
      )}

      <AddTaskBar
        listId={listId}
        pinnedToToday={pinnedToToday}
        onAdded={load}
        onOptimistic={addOptimistic}
      />

      {selectedId && (
        <TaskDetailSheet
          taskId={selectedId}
          onClose={() => setSelectedId(null)}
          onUpdated={load}
        />
      )}
    </div>
  );
}
