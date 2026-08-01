const PRIORITY_STYLES = {
  high: "border-l-red-500",
  normal: "border-l-indigo-400",
  low: "border-l-gray-300",
};

function fmtDate(dateStr) {
  if (!dateStr) return null;
  const d = new Date(dateStr + "T12:00:00");
  const today = new Date();
  today.setHours(12, 0, 0, 0);
  const diff = Math.round((d - today) / 86400000);
  if (diff === 0) return "Hoy";
  if (diff === 1) return "Mañana";
  if (diff === -1) return "Ayer";
  return d.toLocaleDateString("es-DO", { day: "numeric", month: "short" });
}

export default function TaskItem({ task, onComplete, onSelect, onReschedule }) {
  const pending = task._pending;

  return (
    <div
      className={`bg-white rounded-xl border border-gray-100 border-l-4 ${PRIORITY_STYLES[task.priority] ?? PRIORITY_STYLES.normal} shadow-sm ${pending ? "opacity-70" : ""}`}
    >
      <div className="flex items-start gap-3 p-3">
        <button
          type="button"
          onClick={() => onComplete?.(task)}
          disabled={!onComplete}
          className={`mt-0.5 w-6 h-6 rounded-full border-2 flex-shrink-0 flex items-center justify-center
            ${task.is_done ? "bg-indigo-500 border-indigo-500 text-white" : "border-gray-300 active:border-indigo-500"}
            ${!onComplete ? "opacity-40" : ""}`}
          aria-label={task.is_done ? "Reabrir" : "Completar"}
        >
          {task.is_done && "✓"}
        </button>
        <button
          type="button"
          onClick={() => onSelect?.(task)}
          disabled={!onSelect}
          className="flex-1 text-left min-w-0 disabled:cursor-default"
        >
          <p className={`text-sm font-medium ${task.is_done ? "line-through text-gray-400" : "text-gray-900"}`}>
            {task.title}
          </p>
          <div className="flex flex-wrap gap-2 mt-1">
            {pending && (
              <span className="text-[10px] text-amber-600 font-medium">⏳ pendiente de sync</span>
            )}
            {task.list_name && (
              <span className="text-[10px] text-gray-400">{task.list_icon} {task.list_name}</span>
            )}
            {task.due_date && (
              <span className={`text-[10px] font-medium ${task.is_overdue ? "text-red-500" : "text-gray-400"}`}>
                {fmtDate(task.due_date)}
              </span>
            )}
            {task.recurrence_frequency && (
              <span className="text-[10px] text-indigo-400">↻ {task.recurrence_frequency}</span>
            )}
          </div>
        </button>
        {!task.is_done && onReschedule && (
          <button
            type="button"
            onClick={() => onReschedule(task)}
            className="text-[10px] text-indigo-500 font-bold px-2 py-1 rounded-lg bg-indigo-50"
          >
            Mañana
          </button>
        )}
      </div>
    </div>
  );
}
