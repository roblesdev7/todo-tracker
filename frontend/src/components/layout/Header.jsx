import { Link } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";

export default function Header() {
  const { user, logout } = useAuth();

  return (
    <header className="sticky top-0 z-50 bg-white border-b border-gray-200 px-4 py-3 flex items-center justify-between">
      <div>
        <Link to="/" className="block">
          <h1 className="text-lg font-bold text-indigo-600 leading-tight">Todo Tracker</h1>
        </Link>
        <p className="text-xs text-gray-400">
          Hola, {user?.name?.split(" ")[0] ?? "—"}
        </p>
      </div>
      <div className="flex items-center gap-3">
        <Link to="/search" className="text-lg" title="Buscar">🔍</Link>
        <Link to="/settings" className="text-xs text-gray-400 active:text-indigo-600">⚙️</Link>
        <button type="button" onClick={logout} className="text-xs text-gray-400 active:text-red-500">
          Salir
        </button>
      </div>
    </header>
  );
}
