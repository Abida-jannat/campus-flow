"use client";

import { useState } from "react";
import toast from "react-hot-toast";
import { adminFetch } from "@/lib/admin-client";
import { useAdminList, useDebounced } from "@/components/admin/hooks";
import { PageHeader, SearchInput, FilterSelect, TableCard, Pagination, Th, Td, Badge, DangerButton } from "@/components/admin/ui";

const DAYS = ["Saturday", "Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday"];

export default function AdminSchedule() {
  const [search, setSearch] = useState("");
  const [day, setDay] = useState("");
  const [page, setPage] = useState(1);
  const debounced = useDebounced(search);
  const { items, total, pages, loading, error, reload } = useAdminList("/schedule", { search: debounced, day, page, limit: 20 });

  const remove = async (entry) => {
    if (!confirm(`Delete ${entry.courseCode} on ${entry.day} ${entry.startTime}-${entry.endTime}?`)) return;
    const res = await adminFetch(`/schedule/${entry._id}`, { method: "DELETE" });
    if (res.ok) {
      toast.success("Schedule entry deleted");
      reload();
    } else toast.error(res.message);
  };

  return (
    <div>
      <PageHeader title="Class Schedule" subtitle="All scheduled classes across the university">
        <SearchInput value={search} onChange={(v) => { setSearch(v); setPage(1); }} placeholder="Course, teacher or room..." />
        <FilterSelect label="Day" value={day} onChange={(v) => { setDay(v); setPage(1); }} options={[["", "All days"], ...DAYS.map((d) => [d, d])]} />
      </PageHeader>

      <TableCard
        loading={loading}
        error={error}
        onRetry={reload}
        isEmpty={items.length === 0}
        empty="No classes scheduled."
        footer={!loading && !error && <Pagination page={page} pages={pages} total={total} onPage={setPage} />}
      >
        <table className="w-full">
          <thead className="bg-slate-950/40">
            <tr>
              <Th>Course</Th>
              <Th>When</Th>
              <Th>Where</Th>
              <Th>Teacher</Th>
              <Th className="text-right">Actions</Th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-800">
            {items.map((s) => (
              <tr key={s._id} className="hover:bg-slate-800/30">
                <Td>
                  <p className="text-slate-100 font-medium">{s.courseName || s.courseCode}</p>
                  <p className="text-xs text-slate-500">{s.courseCode} · {s.department} {s.semester}</p>
                </Td>
                <Td>{s.day} <span className="text-slate-500">·</span> {s.startTime}-{s.endTime}</Td>
                <Td>{[s.building, s.floor, `Room ${s.room}`].filter(Boolean).join(", ")} {s.type && <Badge tone="slate">{s.type}</Badge>}</Td>
                <Td>{s.teacher || "-"}</Td>
                <Td className="text-right"><DangerButton onClick={() => remove(s)}>Delete</DangerButton></Td>
              </tr>
            ))}
          </tbody>
        </table>
      </TableCard>
    </div>
  );
}
