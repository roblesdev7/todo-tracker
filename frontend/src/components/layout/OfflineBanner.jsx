import { useTodo } from "../../context/TodoContext";
import { useOnlineStatus } from "../../hooks/useOnlineStatus";

export default function OfflineBanner() {
  const online = useOnlineStatus();
  const { pendingSync, syncNow } = useTodo();

  if (online && pendingSync === 0) return null;

  return (
    <div
      className={`text-center text-xs font-medium py-2 px-3 ${
        online ? "bg-amber-50 text-amber-800" : "bg-gray-800 text-gray-100"
      }`}
    >
      {!online ? (
        "Sin conexión — los cambios se guardarán al reconectar"
      ) : (
        <button type="button" onClick={() => syncNow()} className="underline">
          {pendingSync} cambio(s) pendiente(s) — toca para sincronizar
        </button>
      )}
    </div>
  );
}
