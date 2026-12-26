import { Link, NavLink, useNavigate } from "react-router-dom";
import { HeartPulse, LogOut, LayoutDashboard, CalendarCheck, FileText } from "lucide-react";
import { supabase } from "../lib/supabaseClient";

const NAV_ITEMS = [
  { to: "/admin", label: "Overview", icon: LayoutDashboard, end: true },
  { to: "/admin/appointments", label: "Appointments", icon: CalendarCheck },
  { to: "/admin/blogs", label: "Blogs", icon: FileText },
];

function AdminLayout({ children }) {
  const navigate = useNavigate();

  async function handleLogout() {
    await supabase.auth.signOut();
    navigate("/admin/login", { replace: true });
  }

  return (
    <div className="min-h-screen bg-slate-50">
      {/* Admin Header */}
      <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
          {/* Logo */}
          <Link to="/admin" className="flex shrink-0 items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-cyan-700 text-white shadow-xs">
              <HeartPulse size={22} />
            </div>

            <div>
              <div className="text-lg font-bold leading-tight text-slate-900">
                Hospital<span className="text-cyan-700">Care</span>
              </div>
              <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-500">
                Admin Portal
              </p>
            </div>
          </Link>

          {/* Desktop Navigation */}
          <nav aria-label="Admin navigation" className="hidden items-center gap-1 md:flex">
            {NAV_ITEMS.map(({ to, label, icon: Icon, end }) => (
              <NavLink
                key={to}
                to={to}
                end={end}
                className={({ isActive }) =>
                  `inline-flex items-center gap-2 rounded-lg px-3.5 py-2 text-sm font-semibold transition ${
                    isActive
                      ? "bg-cyan-50 text-cyan-800 ring-1 ring-cyan-600/20"
                      : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
                  }`
                }
              >
                <Icon size={16} />
                {label}
              </NavLink>
            ))}
          </nav>

          {/* Header Actions */}
          <div className="flex shrink-0 items-center gap-2 sm:gap-3">
            <Link
              to="/"
              className="hidden rounded-lg px-3 py-2 text-sm font-medium text-slate-600 transition hover:bg-slate-100 hover:text-slate-900 sm:block"
            >
              View Website
            </Link>

            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-50 hover:text-slate-900"
            >
              <LogOut size={16} />
              Logout
            </button>
          </div>
        </div>

        {/* Mobile Navigation */}
        <nav
          aria-label="Mobile admin navigation"
          className="flex gap-1 overflow-x-auto border-t border-slate-100 px-4 py-2 md:hidden"
        >
          {NAV_ITEMS.map(({ to, label, icon: Icon, end }) => (
            <NavLink
              key={to}
              to={to}
              end={end}
              className={({ isActive }) =>
                `inline-flex shrink-0 items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                  isActive
                    ? "bg-cyan-50 text-cyan-800 ring-1 ring-cyan-600/20"
                    : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
                }`
              }
            >
              <Icon size={14} />
              {label}
            </NavLink>
          ))}
        </nav>
      </header>

      {/* Admin Page Content */}
      <main>{children}</main>
    </div>
  );
}

export default AdminLayout;
