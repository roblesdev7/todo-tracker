import { useEffect } from "react";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { AuthProvider, useAuth } from "./context/AuthContext";
import { TodoProvider, useTodo } from "./context/TodoContext";
import Header from "./components/layout/Header";
import BottomNav from "./components/layout/BottomNav";
import Login from "./pages/Login";
import Register from "./pages/Register";
import Today from "./pages/Today";
import Inbox from "./pages/Inbox";
import Upcoming from "./pages/Upcoming";
import Lists from "./pages/Lists";
import ListDetail from "./pages/ListDetail";
import Settings from "./pages/Settings";
import Search from "./pages/Search";
import Overdue from "./pages/Overdue";
import OfflineBanner from "./components/layout/OfflineBanner";

function ProtectedRoute({ children }) {
  const { token } = useAuth();
  return token ? children : <Navigate to="/login" replace />;
}

function AppLayout({ children }) {
  const { fetchLists, fetchSummary } = useTodo();

  useEffect(() => {
    fetchLists();
    fetchSummary();
  }, [fetchLists, fetchSummary]);

  return (
    <div className="flex flex-col min-h-screen max-w-lg mx-auto bg-gray-50">
      <OfflineBanner />
      <Header />
      <main className="flex-1 px-4 pt-4 pb-28">{children}</main>
      <BottomNav />
    </div>
  );
}

function AppRoutes() {
  return (
    <Routes>
      <Route path="/login" element={<Login />} />
      <Route path="/register" element={<Register />} />
      <Route path="/" element={<ProtectedRoute><AppLayout><Today /></AppLayout></ProtectedRoute>} />
      <Route path="/inbox" element={<ProtectedRoute><AppLayout><Inbox /></AppLayout></ProtectedRoute>} />
      <Route path="/upcoming" element={<ProtectedRoute><AppLayout><Upcoming /></AppLayout></ProtectedRoute>} />
      <Route path="/overdue" element={<ProtectedRoute><AppLayout><Overdue /></AppLayout></ProtectedRoute>} />
      <Route path="/search" element={<ProtectedRoute><AppLayout><Search /></AppLayout></ProtectedRoute>} />
      <Route path="/lists" element={<ProtectedRoute><AppLayout><Lists /></AppLayout></ProtectedRoute>} />
      <Route path="/lists/:id" element={<ProtectedRoute><AppLayout><ListDetail /></AppLayout></ProtectedRoute>} />
      <Route path="/settings" element={<ProtectedRoute><AppLayout><Settings /></AppLayout></ProtectedRoute>} />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <TodoProvider>
        <BrowserRouter basename="/todos">
          <AppRoutes />
        </BrowserRouter>
      </TodoProvider>
    </AuthProvider>
  );
}
