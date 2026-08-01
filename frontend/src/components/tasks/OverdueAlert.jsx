import { Link } from "react-router-dom";
import { useTodo } from "../../context/TodoContext";

export default function OverdueAlert() {
  const { summary } = useTodo();
  const count = summary?.overdue ?? 0;
  if (!count) return null;

  return (
    <Link
      to="/overdue"
      className="flex items-center justify-between bg-red-50 border border-red-200 rounded-xl px-4 py-3 active:bg-red-100"
    >
      <div>
        <p className="text-sm font-bold text-red-700">{count} atrasada{count !== 1 ? "s" : ""}</p>
        <p className="text-xs text-red-500">Toca para revisar</p>
      </div>
      <span className="text-red-400">→</span>
    </Link>
  );
}
