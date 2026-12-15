"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  LayoutDashboard,
  Users,
  BookOpen,
  Megaphone,
  Store,
  CalendarDays,
  ScrollText,
  LogOut,
  Menu,
  X,
  ShieldCheck,
  Loader2,
} from "lucide-react";
import { authClient } from "@/lib/auth-client";
import { adminFetch } from "@/lib/admin-client";
import { AdminContext } from "@/components/admin/hooks";
import { ErrorBox } from "@/components/admin/ui";

const NAV = [
  ["/admin", "Overview", LayoutDashboard],
  ["/admin/users", "Users", Users],
  ["/admin/courses", "Courses", BookOpen],
  ["/admin/announcements", "Announcements", Megaphone],
  ["/admin/listings", "Marketplace & Lost/Found", Store],
  ["/admin/schedule", "Class Schedule", CalendarDays],
  ["/admin/audit", "Audit Log", ScrollText],
];

export default function AdminLayout({ children }) {
  const router = useRouter();
  const pathname = usePathname();
  const [state, setState] = useState({ status: "checking", admin: null, error: "" });
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    let active = true;
    (async () => {
      // This single call proves: logged in + really an admin + the Express API is reachable.
      const res = await adminFetch("/me");
      if (!active) return;
      if (res.ok) setState({ status: "ready", admin: res.data.admin, error: "" });
      else if (res.status === 403) router.replace("/dashboard");
      else setState({ status: "error", admin: null, error: res.message });
    })();
    return () => {
      active = false;
    };
  }, [router]);

  const logout = async () => {
    await authClient.signOut();
    router.push("/auth/login");
  };

  if (state.status === "checking") {
    return (
      <div className="min-h-screen bg-slate-950 flex items-center justify-center">
        <Loader2 className="animate-spin text-indigo-400" size={30} />
      </div>
    );
  }

  if (state.status === "error") {
    return (
      <div className="min-h-screen bg-slate-950 flex items-center justify-center px-6">
        <div className="max-w-md">
          <ErrorBox message={state.error} onRetry={() => window.location.reload()} />
        </div>
      </div>
    );
  }

  const isActive = (href) => (href === "/admin" ? pathname === "/admin" : pathname.startsWith(href));

  const sidebar = (
    <nav className="flex flex-col h-full">
      <div className="px-6 py-6 border-b border-slate-800">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-indigo-600 flex items-center justify-center">
            <ShieldCheck size={20} className="text-white" />
          </div>
          <div>
            <p className="font-bold text-white leading-tight">CampusFlow</p>
            <p className="text-xs text-slate-400">Admin Panel</p>
          </div>
        </div>
      </div>

      <div className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
        {NAV.map(([href, label, Icon]) => (
          <Link
            key={href}
            href={href}
            onClick={() => setMenuOpen(false)}
            className={`flex items-center gap-3 px-4 py-2.5 rounded-xl text-sm transition ${
              isActive(href) ? "bg-indigo-600/20 text-indigo-300 font-medium" : "text-slate-400 hover:text-white hover:bg-slate-800/60"
            }`}
          >
            <Icon size={17} />
            {label}
          </Link>
        ))}
      </div>

      <div className="px-4 py-4 border-t border-slate-800">
        <p className="text-sm text-white truncate">{state.admin.name}</p>
        <p className="text-xs text-slate-500 truncate mb-3">{state.admin.email}</p>
        <button
          onClick={logout}
          className="w-full flex items-center justify-center gap-2 px-4 py-2 rounded-xl text-sm text-red-300 bg-red-500/10 hover:bg-red-500/20 transition"
        >
          <LogOut size={15} /> Logout
        </button>
      </div>
    </nav>
  );

  return (
    <AdminContext.Provider value={state.admin}>
      <div className="min-h-screen bg-slate-950 text-white lg:flex">
        <aside className="hidden lg:block w-64 shrink-0 bg-slate-900 border-r border-slate-800 sticky top-0 h-screen">{sidebar}</aside>

        <div className="lg:hidden flex items-center justify-between px-4 py-3 bg-slate-900 border-b border-slate-800 sticky top-0 z-30">
          <span className="font-bold">CampusFlow Admin</span>
          <button onClick={() => setMenuOpen(true)} aria-label="Open menu" className="p-2 rounded-lg hover:bg-slate-800">
            <Menu size={20} />
          </button>
        </div>

        {menuOpen && (
          <div className="lg:hidden fixed inset-0 z-40 flex">
            <div className="w-72 bg-slate-900 border-r border-slate-800">{sidebar}</div>
            <button className="flex-1 bg-black/60" onClick={() => setMenuOpen(false)} aria-label="Close menu">
              <X className="m-4 ml-auto text-white" />
            </button>
          </div>
        )}

        <main className="flex-1 min-w-0 p-4 sm:p-6 lg:p-8">{children}</main>
      </div>
    </AdminContext.Provider>
  );
}
