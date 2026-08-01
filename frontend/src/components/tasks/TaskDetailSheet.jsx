import { useState, useEffect } from "react";
import { useTodo } from "../../context/TodoContext";

export default function TaskDetailSheet({ taskId, onClose, onUpdated }) {
  const {
    fetchTask, updateTask, deleteTask, completeTask, lists,
    addSubtask, toggleSubtask, deleteSubtask,
  } = useTodo();
  const [task, setTask] = useState(null);
  const [subTitle, setSubTitle] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!taskId) return;
    setLoading(true);
    fetchTask(taskId)
      .then((t) => setTask(t))
      .catch(() => setTask(null))
      .finally(() => setLoading(false));
  }, [taskId, fetchTask]);

  if (!taskId) return null;

  const save = async (patch) => {
    setSaving(true);
    try {
      await updateTask(taskId, patch);
      const t = await fetchTask(taskId);
      setTask(t);
      onUpdated?.();
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!confirm("¿Eliminar esta tarea?")) return;
    await deleteTask(taskId);
    onClose();
    onUpdated?.();
  };

  const handleComplete = async () => {
    if (task.is_done) return;
    await completeTask(taskId);
    onClose();
    onUpdated?.();
  };

  const addSub = async (e) => {
    e.preventDefault();
    if (!subTitle.trim()) return;
    await addSubtask(taskId, subTitle.trim());
    setSubTitle("");
    setTask(await fetchTask(taskId));
  };

  return (
    <div className="fixed inset-0 z-[100] bg-black/40 flex items-end justify-center">
      <div className="bg-white rounded-t-2xl w-full max-w-lg max-h-[85vh] overflow-y-auto shadow-xl">
        <div className="sticky top-0 bg-white border-b px-4 py-3 flex justify-between items-center">
          <h3 className="font-bold text-gray-900">Detalle</h3>
          <button type="button" onClick={onClose} className="text-gray-400 text-lg">✕</button>
        </div>

        {loading ? (
          <p className="p-6 text-center text-gray-400 text-sm">Cargando…</p>
        ) : !task ? (
          <p className="p-6 text-center text-gray-400 text-sm">No se pudo cargar la tarea</p>
        ) : (
          <div className="p-4 space-y-4 pb-8">
            <input
              value={task.title}
              onChange={(e) => setTask((p) => ({ ...p, title: e.target.value }))}
              onBlur={() => save({ title: task.title })}
              className="w-full text-lg font-semibold border-b border-gray-200 pb-2 outline-none focus:border-indigo-500"
            />

            <textarea
              placeholder="Notas…"
              value={task.notes ?? ""}
              onChange={(e) => setTask((p) => ({ ...p, notes: e.target.value }))}
              onBlur={() => save({ notes: task.notes })}
              rows={3}
              className="w-full border rounded-xl px-3 py-2 text-sm resize-none"
            />

            <div className="grid grid-cols-2 gap-2">
              <input
                type="date"
                value={task.due_date ?? ""}
                onChange={(e) => {
                  const v = e.target.value;
                  setTask((p) => ({ ...p, due_date: v }));
                  save({ due_date: v || null });
                }}
                className="border rounded-xl px-3 py-2 text-sm"
              />
              <select
                value={task.priority}
                onChange={(e) => {
                  setTask((p) => ({ ...p, priority: e.target.value }));
                  save({ priority: e.target.value });
                }}
                className="border rounded-xl px-3 py-2 text-sm"
              >
                <option value="low">Baja</option>
                <option value="normal">Normal</option>
                <option value="high">Alta</option>
              </select>
            </div>

            <select
              value={task.list_id ?? ""}
              onChange={(e) => {
                const v = e.target.value ? parseInt(e.target.value) : null;
                setTask((p) => ({ ...p, list_id: v }));
                save({ list_id: v });
              }}
              className="w-full border rounded-xl px-3 py-2 text-sm"
            >
              <option value="">Inbox</option>
              {lists.map((l) => (
                <option key={l.id} value={l.id}>{l.icon} {l.name}</option>
              ))}
            </select>

            <label className="flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                checked={!!task.pinned_to_today}
                onChange={(e) => {
                  const v = e.target.checked;
                  setTask((p) => ({ ...p, pinned_to_today: v }));
                  save({ pinned_to_today: v ? 1 : 0 });
                }}
              />
              Fijar en Hoy
            </label>

            <div>
              <p className="text-xs font-bold text-gray-500 uppercase mb-2">Subtareas</p>
                <div className="space-y-1 mb-2">
                  {(task.subtasks ?? []).map((s) => (
                    <div key={s.id} className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={async () => {
                          await toggleSubtask(s.id);
                          setTask(await fetchTask(taskId));
                        }}
                        className={`w-5 h-5 rounded border flex-shrink-0 ${s.is_done ? "bg-indigo-500 border-indigo-500 text-white text-xs" : "border-gray-300"}`}
                      >
                        {s.is_done && "✓"}
                      </button>
                      <span className={`flex-1 text-sm ${s.is_done ? "line-through text-gray-400" : ""}`}>{s.title}</span>
                      <button type="button" onClick={async () => { await deleteSubtask(s.id); setTask(await fetchTask(taskId)); }} className="text-red-400 text-xs">🗑</button>
                    </div>
                  ))}
                </div>
                <form onSubmit={addSub} className="flex gap-2">
                  <input
                    value={subTitle}
                    onChange={(e) => setSubTitle(e.target.value)}
                    placeholder="Nueva subtarea…"
                    className="flex-1 border rounded-lg px-3 py-2 text-sm"
                  />
                  <button type="submit" className="px-3 rounded-lg bg-indigo-100 text-indigo-700 font-bold text-sm">+</button>
                </form>
              </div>

            <div className="flex gap-2 pt-2">
              {!task.is_done && (
                <button
                  type="button"
                  onClick={handleComplete}
                  disabled={saving}
                  className="flex-1 py-3 rounded-xl bg-indigo-500 text-white font-bold text-sm"
                >
                  Completar
                </button>
              )}
              <button
                type="button"
                onClick={handleDelete}
                className="px-4 py-3 rounded-xl border border-red-200 text-red-500 font-bold text-sm"
              >
                Eliminar
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
