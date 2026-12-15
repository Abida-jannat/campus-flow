"use client";

import { authClient } from "@/lib/auth-client";
import ChatBox from "@/components/chat/ChatBox";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  LayoutDashboard,
  Users,
  ClipboardCheck,
  CalendarDays,
  BookOpen,
  MessageSquare,
  Bell,
  Settings,
  LogOut,
  Search,
  ChevronDown,
} from "lucide-react";

const mainNavItems = [
  { label: "Dashboard", href: "/teacher", icon: LayoutDashboard },
  { label: "My Courses", href: "/teacher/courses", icon: BookOpen },
  { label: "Attendance", href: "/teacher/attendance", icon: ClipboardCheck },
  { label: "Class Schedule", href: "/teacher/schedule", icon: CalendarDays },
  { label: "Students", href: "/teacher/students", icon: Users },
  { label: "Messages", href: "/teacher/messages", icon: MessageSquare },
];

const otherNavItems = [
  { label: "Announcements", href: "/teacher/announcements", icon: Bell },
  { label: "Settings", href: "/teacher/settings", icon: Settings },
];

export default function TeacherMessagesPage() {
  const pathname = usePathname();
  const router = useRouter();
  const { data: session, isPending } = authClient.useSession();

  if (isPending) return <div className="p-6 text-slate-400">Loading chat...</div>;
  if (!session?.user) return null;

  const teacher = session.user;

  const handleLogout = async () => {
    try {
      await authClient.signOut();
      router.push("/auth/login");
    } catch (err) {
      console.error("Logout failed:", err);
    }
  };

  const initials = teacher?.name
    ? teacher.name
        .split(" ")
        .map((n) => n[0])
        .join("")
        .slice(0, 2)
        .toUpperCase()
    : "..";

  return (
    <div className="min-h-screen bg-slate-950 text-white flex">
      {/* Sidebar */}
      <aside className="hidden lg:flex w-64 fixed inset-y-0 left-0 bg-slate-900 border-r border-slate-800 flex-col">
        <div className="h-20 flex items-center px-6 border-b border-slate-800">
          <div className="w-10 h-10 rounded-xl bg-indigo-600 flex items-center justify-center font-bold text-lg">
            C
          </div>

          <div className="ml-3">
            <h1 className="font-bold text-lg">CampusFlow</h1>
            <p className="text-xs text-slate-500">Teacher Portal</p>
          </div>
        </div>

        <nav className="flex-1 p-4 space-y-2">
          <p className="text-xs uppercase text-slate-500 px-3 mb-3">Main Menu</p>

          {mainNavItems.map(({ label, href, icon: Icon }) => {
            const isActive = pathname === href;
            return (
              <Link
                key={href}
                href={href}
                className={`flex items-center gap-3 px-4 py-3 rounded-xl transition ${
                  isActive
                    ? "bg-indigo-600 text-white"
                    : "text-slate-400 hover:bg-slate-800 hover:text-white"
                }`}
              >
                <Icon size={19} />
                {label}
              </Link>
            );
          })}

          <p className="text-xs uppercase text-slate-500 px-3 pt-6 mb-3">Others</p>

          {otherNavItems.map(({ label, href, icon: Icon }) => {
            const isActive = pathname === href;
            return (
              <Link
                key={href}
                href={href}
                className={`flex items-center gap-3 px-4 py-3 rounded-xl transition ${
                  isActive
                    ? "bg-indigo-600 text-white"
                    : "text-slate-400 hover:bg-slate-800 hover:text-white"
                }`}
              >
                <Icon size={19} />
                {label}
              </Link>
            );
          })}
        </nav>

        <div className="p-4 border-t border-slate-800">
          <button
            onClick={handleLogout}
            className="w-full flex items-center gap-3 px-4 py-3 rounded-xl text-slate-400 hover:bg-red-500/10 hover:text-red-400 transition"
          >
            <LogOut size={19} />
            Logout
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <main className="lg:ml-64 flex-1 min-h-screen">
        <header className="h-20 bg-slate-950/80 backdrop-blur-xl border-b border-slate-800 sticky top-0 z-30">
          <div className="h-full px-6 lg:px-8 flex items-center justify-between">
            <div className="relative hidden md:block">
              <Search
                size={18}
                className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-500"
              />
              <input
                type="text"
                placeholder="Search..."
                className="w-72 bg-slate-900 border border-slate-800 rounded-xl py-2.5 pl-11 pr-4 text-sm text-white outline-none focus:border-indigo-500"
              />
            </div>

            <div className="flex items-center gap-4 ml-auto">
              <button className="relative w-10 h-10 rounded-xl bg-slate-900 border border-slate-800 flex items-center justify-center hover:border-indigo-500">
                <Bell size={19} className="text-slate-300" />
                <span className="absolute top-2 right-2 w-2 h-2 bg-red-500 rounded-full" />
              </button>

              <div className="h-8 w-px bg-slate-800" />

              <Link
                href="/teacher/settings"
                className="flex items-center gap-3 rounded-xl px-2 py-1.5 hover:bg-slate-900 transition cursor-pointer"
              >
                <div className="w-10 h-10 rounded-xl bg-indigo-600 flex items-center justify-center font-bold overflow-hidden">
                  {teacher?.image ? (
                    <img
                      src={teacher.image}
                      alt={teacher?.name || "Teacher"}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    initials
                  )}
                </div>

                <div className="hidden sm:block text-left">
                  <p className="text-sm font-semibold text-white">
                    {teacher?.name ?? "Teacher"}
                  </p>
                  <p className="text-xs text-slate-500">
                    {teacher?.department ?? "Teacher"}
                  </p>
                </div>

                <ChevronDown size={17} className="text-slate-500" />
              </Link>
            </div>
          </div>
        </header>

        <div className="p-6 lg:p-8 max-w-7xl mx-auto space-y-4">
          <h1 className="text-2xl font-bold">Student Messages</h1>
          <ChatBox currentUser={session.user} />
        </div>
      </main>
    </div>
  );
}