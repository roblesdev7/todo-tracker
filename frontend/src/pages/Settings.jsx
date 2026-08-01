import { useState, useEffect, useCallback } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { api } from "../api/client";

export default function Settings() {
  const { token, user, updateProfile } = useAuth();
  const isAdmin = user?.role === "admin";
  const [tab, setTab] = useState("account");
  const [msg, setMsg] = useState("");
  const [loading, setLoading] = useState(false);
  const [users, setUsers] = useState([]);
  const [accountForm, setAccountForm] = useState({
    email: user?.email ?? "",
    current_password: "",
    new_password: "",
  });
  const [userForm, setUserForm] = useState({ name: "", email: "", password: "" });

  const tabs = isAdmin
    ? [
        { id: "account", label: "Mi cuenta" },
        { id: "users", label: "Usuarios" },
        { id: "views", label: "Vistas" },
      ]
    : [
        { id: "account", label: "Mi cuenta" },
        { id: "views", label: "Vistas" },
      ];

  const loadUsers = useCallback(async () => {
    if (!isAdmin) return;
    try {
      const res = await api.get("/admin/users", token);
      setUsers(res.data ?? []);
    } catch {
      setUsers([]);
    }
  }, [token, isAdmin]);

  useEffect(() => {
    loadUsers();
  }, [loadUsers]);

  useEffect(() => {
    if (user?.email) setAccountForm((p) => ({ ...p, email: user.email }));
  }, [user?.email]);

  const saveAccount = async (e) => {
    e.preventDefault();
    setLoading(true);
    setMsg("");
    try {
      await updateProfile(accountForm);
      setAccountForm((p) => ({ ...p, current_password: "", new_password: "" }));
      setMsg("Cuenta actualizada");
    } catch (err) {
      setMsg(err.message);
    } finally {
      setLoading(false);
    }
  };

  const saveUser = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      await api.post("/admin/users", userForm, token);
      setUserForm({ name: "", email: "", password: "" });
      loadUsers();
      setMsg("Usuario creado");
    } catch (err) {
      setMsg(err.message);
    } finally {
      setLoading(false);
    }
  };

  const toggleUser = async (u) => {
    await api.put(`/admin/users/${u.id}`, { is_active: u.is_active ? 0 : 1 }, token);
    loadUsers();
  };

  return (
    <div className="space-y-4 pb-28">
      <h2 className="text-2xl font-bold text-gray-900">Configuración</h2>

      <div className="flex gap-1 bg-gray-100 p-1 rounded-xl overflow-x-auto">
        {tabs.map(({ id, label }) => (
          <button
            key={id}
            type="button"
            onClick={() => setTab(id)}
            className={`flex-1 py-2 px-2 rounded-lg text-xs font-bold whitespace-nowrap
              ${tab === id ? "bg-white shadow-sm text-gray-900" : "text-gray-500"}`}
          >
            {label}
          </button>
        ))}
      </div>

      {msg && (
        <p className={`text-sm px-3 py-2 rounded-lg ${msg.includes("Error") || msg.includes("incorrect") ? "text-red-600 bg-red-50" : "text-green-600 bg-green-50"}`}>
          {msg}
        </p>
      )}

      {tab === "account" && (
        <form onSubmit={saveAccount} className="bg-white rounded-xl border p-4 space-y-3">
          <p className="text-xs text-gray-400">
            {user?.name} · {user?.role === "admin" ? "Administrador" : "Usuario"}
          </p>
          <input type="email" value={accountForm.email} onChange={(e) => setAccountForm((p) => ({ ...p, email: e.target.value }))} className="w-full border rounded-xl px-3 py-2.5 text-sm" required />
          <input type="password" placeholder="Contraseña actual" value={accountForm.current_password} onChange={(e) => setAccountForm((p) => ({ ...p, current_password: e.target.value }))} className="w-full border rounded-xl px-3 py-2.5 text-sm" required />
          <input type="password" placeholder="Nueva contraseña (mín. 12)" value={accountForm.new_password} onChange={(e) => setAccountForm((p) => ({ ...p, new_password: e.target.value }))} className="w-full border rounded-xl px-3 py-2.5 text-sm" minLength={12} required />
          <button type="submit" disabled={loading} className="w-full bg-gray-800 text-white font-bold py-3 rounded-xl text-sm">Guardar</button>
        </form>
      )}

      {tab === "users" && isAdmin && (
        <>
          <form onSubmit={saveUser} className="bg-white rounded-xl border p-4 space-y-3">
            <p className="text-sm font-semibold">Crear usuario</p>
            <input placeholder="Nombre" value={userForm.name} onChange={(e) => setUserForm((p) => ({ ...p, name: e.target.value }))} className="w-full border rounded-xl px-3 py-2.5 text-sm" required />
            <input type="email" placeholder="Email" value={userForm.email} onChange={(e) => setUserForm((p) => ({ ...p, email: e.target.value }))} className="w-full border rounded-xl px-3 py-2.5 text-sm" required />
            <input type="password" placeholder="Contraseña temporal" value={userForm.password} onChange={(e) => setUserForm((p) => ({ ...p, password: e.target.value }))} className="w-full border rounded-xl px-3 py-2.5 text-sm" minLength={12} required />
            <button type="submit" disabled={loading} className="w-full bg-indigo-500 text-white font-bold py-3 rounded-xl text-sm">Crear</button>
          </form>
          <div className="space-y-2">
            {users.map((u) => (
              <div key={u.id} className="bg-white rounded-xl border p-4 flex justify-between items-center">
                <div>
                  <p className="font-semibold text-sm">{u.name} {u.role === "admin" && <span className="text-indigo-600 text-xs">admin</span>}</p>
                  <p className="text-xs text-gray-400">{u.email}</p>
                </div>
                {u.id !== user?.id && (
                  <button type="button" onClick={() => toggleUser(u)} className="text-xs font-bold text-red-500">{u.is_active ? "Desactivar" : "Activar"}</button>
                )}
              </div>
            ))}
          </div>
        </>
      )}

      {tab === "views" && (
        <div className="space-y-2">
          <Link to="/overdue" className="block bg-white rounded-xl border border-red-100 p-4 font-semibold text-sm">⚠️ Atrasadas</Link>
          <Link to="/upcoming" className="block bg-white rounded-xl border p-4 font-semibold text-sm">📅 Próximos 7 días</Link>
          <Link to="/search" className="block bg-white rounded-xl border p-4 font-semibold text-sm">🔍 Buscar</Link>
        </div>
      )}
    </div>
  );
}
