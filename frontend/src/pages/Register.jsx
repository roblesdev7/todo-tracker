import { useState, useEffect } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { api } from "../api/client";

export default function Register() {
  const { register } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ name: "", email: "", password: "" });
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [allowRegistration, setAllowRegistration] = useState(null);

  useEffect(() => {
    api.get("/auth/config")
      .then((res) => setAllowRegistration(!!res.data?.allow_public_registration))
      .catch(() => setAllowRegistration(false));
  }, []);

  if (allowRegistration === null) {
    return <div className="min-h-screen flex items-center justify-center text-gray-400 text-sm">Cargando…</div>;
  }

  if (!allowRegistration) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center px-5 text-center">
        <div className="text-5xl mb-3">🔒</div>
        <h1 className="text-xl font-bold mb-2">Registro cerrado</h1>
        <Link to="/login" className="text-indigo-600 font-semibold">Volver a iniciar sesión</Link>
      </div>
    );
  }

  const handle = async (e) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      await register(form.name, form.email, form.password);
      navigate("/");
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col justify-center px-5 max-w-sm mx-auto">
      <form onSubmit={handle} className="bg-white rounded-2xl p-6 shadow-sm space-y-4">
        <h2 className="text-xl font-bold">Crear cuenta</h2>
        {error && <div className="bg-red-50 text-red-700 px-4 py-3 rounded-lg text-sm">{error}</div>}
        <input placeholder="Nombre" value={form.name} onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))} className="w-full border rounded-xl px-4 py-3" required />
        <input type="email" placeholder="Email" value={form.email} onChange={(e) => setForm((p) => ({ ...p, email: e.target.value }))} className="w-full border rounded-xl px-4 py-3" required />
        <input type="password" placeholder="Contraseña (mín. 12)" value={form.password} onChange={(e) => setForm((p) => ({ ...p, password: e.target.value }))} className="w-full border rounded-xl px-4 py-3" minLength={12} required />
        <button type="submit" disabled={loading} className="w-full bg-indigo-500 text-white font-bold py-4 rounded-xl">Crear cuenta</button>
        <p className="text-center text-sm text-gray-500">
          <Link to="/login" className="text-indigo-600 font-semibold">Ya tengo cuenta</Link>
        </p>
      </form>
    </div>
  );
}
