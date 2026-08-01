import { useState } from "react";
import { useTodo } from "../../context/TodoContext";

const FREQUENCIES = [
  { value: "", label: "Sin repetición" },
  { value: "daily", label: "Diaria" },
  { value: "weekly", label: "Semanal" },
  { value: "monthly", label: "Mensual" },
  { value: "yearly", label: "Anual" },
];

export default function AddTaskBar({ listId, pinnedToToday = false, onAdded, onOptimistic }) {
  const { lists, createTask } = useTodo();
  const [title, setTitle] = useState("");
  const [expanded, setExpanded] = useState(false);
  const [dueDate, setDueDate] = useState("");
  const [priority, setPriority] = useState("normal");
  const [selectedList, setSelectedList] = useState(listId ?? "");
  const [frequency, setFrequency] = useState("");
  const [loading, setLoading] = useState(false);

  const submit = async (e) => {
    e?.preventDefault();
    if (!title.trim()) return;
    setLoading(true);
    try {
      const payload = {
        title: title.trim(),
        list_id: selectedList ? parseInt(selectedList) : null,
        due_date: dueDate || null,
        priority,
        pinned_to_today: pinnedToToday ? 1 : 0,
      };
      if (frequency) {
        payload.recurrence = { frequency };
        if (!payload.due_date) payload.due_date = new Date().toISOString().slice(0, 10);
      }
      onOptimistic?.(payload);
      const result = await createTask(payload);
      setTitle("");
      setDueDate("");
      setFrequency("");
      setExpanded(false);
      onAdded?.();
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed bottom-[72px] inset-x-0 z-40 max-w-lg mx-auto px-4 pb-2">
      {expanded && (
        <div className="bg-white rounded-xl border shadow-lg p-3 mb-2 space-y-2">
          <div className="grid grid-cols-2 gap-2">
            <input
              type="date"
              value={dueDate}
              onChange={(e) => setDueDate(e.target.value)}
              className="border rounded-lg px-2 py-2 text-sm"
            />
            <select
              value={priority}
              onChange={(e) => setPriority(e.target.value)}
              className="border rounded-lg px-2 py-2 text-sm"
            >
              <option value="low">Baja</option>
              <option value="normal">Normal</option>
              <option value="high">Alta</option>
            </select>
          </div>
          <div className="grid grid-cols-2 gap-2">
            <select
              value={selectedList}
              onChange={(e) => setSelectedList(e.target.value)}
              className="border rounded-lg px-2 py-2 text-sm"
            >
              <option value="">Inbox</option>
              {lists.map((l) => (
                <option key={l.id} value={l.id}>{l.icon} {l.name}</option>
              ))}
            </select>
            <select
              value={frequency}
              onChange={(e) => setFrequency(e.target.value)}
              className="border rounded-lg px-2 py-2 text-sm"
            >
              {FREQUENCIES.map((f) => (
                <option key={f.value} value={f.value}>{f.label}</option>
              ))}
            </select>
          </div>
        </div>
      )}
      <form onSubmit={submit} className="flex gap-2">
        <input
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          onFocus={() => setExpanded(true)}
          placeholder="Agregar tarea…"
          className="flex-1 border-2 border-indigo-200 rounded-xl px-4 py-3 text-sm outline-none focus:border-indigo-500 bg-white shadow-sm"
        />
        <button
          type="button"
          onClick={() => setExpanded((p) => !p)}
          className="px-3 rounded-xl border border-gray-200 bg-white text-gray-500"
        >
          {expanded ? "−" : "+"}
        </button>
        <button
          type="submit"
          disabled={loading || !title.trim()}
          className="px-4 rounded-xl bg-indigo-500 text-white font-bold disabled:opacity-40"
        >
          ↑
        </button>
      </form>
    </div>
  );
}
