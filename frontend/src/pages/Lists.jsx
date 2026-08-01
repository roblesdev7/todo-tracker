import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { useTodo } from "../context/TodoContext";

export default function Lists() {
  const { lists, fetchLists, createList, summary } = useTodo();
  const [name, setName] = useState("");
  const [showForm, setShowForm] = useState(false);

  useEffect(() => {
    fetchLists();
  }, [fetchLists]);

  const handleCreate = async (e) => {
    e.preventDefault();
    if (!name.trim()) return;
    await createList({ name: name.trim() });
    setName("");
    setShowForm(false);
  };

  return (
    <div className="space-y-4 pb-28">
      <div className="flex justify-between items-center">
        <h2 className="text-2xl font-bold text-gray-900">Listas</h2>
        <button
          type="button"
          onClick={() => setShowForm((p) => !p)}
          className="text-sm font-bold text-indigo-600"
        >
          + Nueva
        </button>
      </div>

      {showForm && (
        <form onSubmit={handleCreate} className="flex gap-2">
          <input
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Nombre de lista"
            className="flex-1 border rounded-xl px-3 py-2.5 text-sm"
            required
          />
          <button type="submit" className="px-4 rounded-xl bg-indigo-500 text-white font-bold text-sm">
            OK
          </button>
        </form>
      )}

      <Link
        to="/inbox"
        className="flex items-center justify-between bg-white rounded-xl border p-4 active:bg-gray-50"
      >
        <div className="flex items-center gap-3">
          <span className="text-2xl">📥</span>
          <div>
            <p className="font-semibold text-gray-900">Inbox</p>
            <p className="text-xs text-gray-400">Sin categoría</p>
          </div>
        </div>
        {summary?.inbox > 0 && (
          <span className="text-sm font-bold text-indigo-600">{summary.inbox}</span>
        )}
      </Link>

      <Link
        to="/upcoming"
        className="flex items-center justify-between bg-white rounded-xl border p-4 active:bg-gray-50"
      >
        <div className="flex items-center gap-3">
          <span className="text-2xl">📅</span>
          <div>
            <p className="font-semibold text-gray-900">Próximos 7 días</p>
            <p className="text-xs text-gray-400">Esta semana</p>
          </div>
        </div>
        {summary?.upcoming > 0 && (
          <span className="text-sm font-bold text-indigo-600">{summary.upcoming}</span>
        )}
      </Link>

      {(summary?.overdue ?? 0) > 0 && (
        <Link
          to="/overdue"
          className="flex items-center justify-between bg-red-50 rounded-xl border border-red-200 p-4 active:bg-red-100"
        >
          <div className="flex items-center gap-3">
            <span className="text-2xl">⚠️</span>
            <div>
              <p className="font-semibold text-red-700">Atrasadas</p>
              <p className="text-xs text-red-500">Fecha vencida</p>
            </div>
          </div>
          <span className="text-sm font-bold text-red-600">{summary.overdue}</span>
        </Link>
      )}

      <div className="space-y-2">
        {lists.map((list) => (
          <Link
            key={list.id}
            to={`/lists/${list.id}`}
            className="flex items-center justify-between bg-white rounded-xl border p-4 active:bg-gray-50"
            style={{ borderLeftWidth: 4, borderLeftColor: list.color }}
          >
            <div className="flex items-center gap-3">
              <span className="text-2xl">{list.icon}</span>
              <p className="font-semibold text-gray-900">{list.name}</p>
            </div>
            {list.open_count > 0 && (
              <span className="text-sm font-bold text-indigo-600">{list.open_count}</span>
            )}
          </Link>
        ))}
      </div>
    </div>
  );
}
