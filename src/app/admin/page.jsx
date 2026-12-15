"use client";

import { useEffect, useState, useCallback } from "react";
import { Users, GraduationCap, UserCog, BookOpen, Megaphone, ClipboardCheck, Store, CalendarDays, UserPlus, Ban } from "lucide-react";
import { adminFetch } from "@/lib/admin-client";
import { PageHeader, StatCard, ErrorBox, formatDateTime } from "@/components/admin/ui";
import { Loader2 } from "lucide-react";

export default function AdminOverview() {
  const [stats, setStats] = useState(null);
  const [recent, setRecent] = useState([]);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    const [s, a] = await Promise.all([adminFetch("/stats"), adminFetch("/audit?limit=6")]);
    if (s.ok) setStats(s.data);
    else setError(s.message);
    if (a.ok) setRecent(a.data.items || []);
    setLoading(false);
  }, []);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- standard fetch-on-mount pattern
    load();
  }, [load]);

  if (loading) {
    return (
      <div className="py-24 flex justify-center">
        <Loader2 className="animate-spin text-indigo-400" size={28} />
      </div>
    );
  }
  if (error) return <ErrorBox message={error} onRetry={load} />;

  const { users } = stats;
  return (
    <div>
      <PageHeader title="Overview" subtitle="A live summary of the whole university platform" />

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard label="Total users" value={users.total} hint={`${users.newThisWeek} joined this week`} icon={<Users size={18} />} />
        <StatCard label="Students" value={users.student} icon={<GraduationCap size={18} />} />
        <StatCard label="Teachers" value={users.teacher} hint={`${users.admin} admin${users.admin === 1 ? "" : "s"}`} icon={<UserCog size={18} />} />
        <StatCard label="Suspended accounts" value={users.suspended} icon={<Ban size={18} />} />
        <StatCard label="Courses" value={stats.courses} icon={<BookOpen size={18} />} />
        <StatCard label="Class schedule entries" value={stats.schedule} icon={<CalendarDays size={18} />} />
        <StatCard label="Announcements" value={stats.announcements} icon={<Megaphone size={18} />} />
        <StatCard label="Attendance rate" value={`${stats.attendance.percentage}%`} hint={`${stats.attendance.records} records`} icon={<ClipboardCheck size={18} />} />
      </div>

      <div className="grid lg:grid-cols-2 gap-6 mt-6">
        <section className="bg-slate-900 border border-slate-800 rounded-2xl p-5">
          <h2 className="font-semibold text-white mb-4 flex items-center gap-2">
            <Store size={16} className="text-indigo-400" /> Community posts
          </h2>
          <div className="grid grid-cols-2 gap-3 text-center">
            <div className="bg-slate-950/60 border border-slate-800 rounded-xl py-4">
              <p className="text-2xl font-bold text-white">{stats.marketplace}</p>
              <p className="text-xs text-slate-500 mt-1">Marketplace items</p>
            </div>
            <div className="bg-slate-950/60 border border-slate-800 rounded-xl py-4">
              <p className="text-2xl font-bold text-white">{stats.lostFound}</p>
              <p className="text-xs text-slate-500 mt-1">Lost &amp; found posts</p>
            </div>
          </div>

          <h2 className="font-semibold text-white mt-6 mb-3 flex items-center gap-2">
            <UserPlus size={16} className="text-indigo-400" /> Students by department
          </h2>
          {stats.topDepartments.length === 0 ? (
            <p className="text-sm text-slate-500">No students yet.</p>
          ) : (
            <div className="space-y-2">
              {stats.topDepartments.map((d) => {
                const max = stats.topDepartments[0].students || 1;
                return (
                  <div key={d.department}>
                    <div className="flex justify-between text-xs text-slate-400 mb-1">
                      <span>{d.department}</span>
                      <span>{d.students}</span>
                    </div>
                    <div className="h-2 bg-slate-800 rounded-full overflow-hidden">
                      <div className="h-full bg-indigo-500 rounded-full" style={{ width: `${(d.students / max) * 100}%` }} />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        <section className="bg-slate-900 border border-slate-800 rounded-2xl p-5">
          <h2 className="font-semibold text-white mb-4">Recent admin activity</h2>
          {recent.length === 0 ? (
            <p className="text-sm text-slate-500">No admin actions yet.</p>
          ) : (
            <ul className="divide-y divide-slate-800">
              {recent.map((a) => (
                <li key={a._id} className="py-3 text-sm">
                  <p className="text-slate-200">
                    <span className="font-medium">{a.adminName || a.adminEmail}</span> · {a.action}
                  </p>
                  <p className="text-xs text-slate-500 mt-0.5">
                    {a.target?.email || a.target?.courseCode || a.target?.title || ""} · {formatDateTime(a.at)}
                  </p>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}
