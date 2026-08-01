import { NavLink } from "react-router-dom";
import { useTodo } from "../../context/TodoContext";

const NAV = [
  { to: "/", end: true, icon: "☀️", label: "Hoy" },
  { to: "/inbox", end: false, icon: "📥", label: "Inbox", countKey: "inbox" },
  { to: "/lists", end: false, icon: "📋", label: "Listas" },
  { to: "/settings", end: false, icon: "⚙️", label: "Más" },
];

export default function BottomNav() {
  const { summary } = useTodo();

  return (
    <nav
      className="fixed bottom-0 inset-x-0 z-50 bg-white border-t border-gray-200 max-w-lg mx-auto"
      style={{ paddingBottom: "env(safe-area-inset-bottom)" }}
    >
      <div className="flex">
        {NAV.map(({ to, end, icon, label, countKey }) => {
          const count = countKey && summary ? summary[countKey] : 0;
          return (
            <NavLink
              key={to}
              to={to}
              end={end}
              className={({ isActive }) =>
                `flex-1 flex flex-col items-center py-2.5 text-[10px] font-medium relative
                 ${isActive ? "text-indigo-600" : "text-gray-400"}`
              }
            >
              <span className="text-xl mb-0.5">{icon}</span>
              {label}
              {count > 0 && (
                <span className="absolute top-1.5 right-1/4 min-w-[16px] h-4 px-1 rounded-full bg-indigo-500 text-white text-[9px] font-bold flex items-center justify-center">
                  {count > 99 ? "99+" : count}
                </span>
              )}
            </NavLink>
          );
        })}
      </div>
    </nav>
  );
}
