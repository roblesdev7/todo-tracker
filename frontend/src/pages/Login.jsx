import { useState, useEffect } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { api } from "../api/client";

export default function Login() {
  const { login, sessionExpired, setSessionExpired } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ email: "", password: "" });
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [allowRegistration, setAllowRegistration] = useState(false);

  useEffect(() => {
    api.get("/auth/config")
      .then((res) => setAllowRegistration(!!res.data?.allow_public_registration))
      .catch(() => setAllowRegistration(false));
  }, []);

  const handle = async (e) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      await login(form.email, form.password);
      setSessionExpired(false);
      navigate("/");
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col justify-center px-5 max-w-sm mx-auto">
      <div className="text-center mb-8">
        <div className="text-5xl mb-3">✅</div>
        <h1 className="text-3xl font-bold text-indigo-600">Todo Tracker</h1>
        <p className="text-gray-500 mt-1 text-sm">Tareas simples, bien hechas</p>
      </div>

      <form onSubmit={handle} className="bg-white rounded-2xl p-6 shadow-sm space-y-4">
        <h2 className="text-xl font-bold text-gray-900">Iniciar sesión</h2>

        {sessionExpired && (
          <div className="bg-amber-50 border border-amber-200 text-amber-800 px-4 py-3 rounded-lg text-sm">
            Tu sesión expiró. Inicia sesión de nuevo.
          </div>
        )}

        {error && (
          <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg text-sm">
            {error}
          </div>
        )}

        <input
          type="email"
          placeholder="Email"
          value={form.email}
          onChange={(e) => setForm((p) => ({ ...p, email: e.target.value }))}
          className="w-full border border-gray-300 rounded-xl px-4 py-3 outline-none focus:border-indigo-500"
          required
        />
        <input
          type="password"
          placeholder="Contraseña"
          value={form.password}
          onChange={(e) => setForm((p) => ({ ...p, password: e.target.value }))}
          className="w-full border border-gray-300 rounded-xl px-4 py-3 outline-none focus:border-indigo-500"
          required
        />

        <button
          type="submit"
          disabled={loading}
          className="w-full bg-indigo-500 disabled:opacity-50 text-white font-bold py-4 rounded-xl text-lg"
        >
          {loading ? "Entrando…" : "Entrar"}
        </button>

        <p className="text-center text-sm text-gray-500">
          {allowRegistration ? (
            <>¿Sin cuenta? <Link to="/register" className="text-indigo-600 font-semibold">Regístrate</Link></>
          ) : (
            "Acceso solo por invitación"
          )}
        </p>
      </form>
    </div>
  );
}
