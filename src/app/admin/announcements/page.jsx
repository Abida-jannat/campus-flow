"use client";

import { useState } from "react";
import toast from "react-hot-toast";
import { adminFetch } from "@/lib/admin-client";
import { useAdminList, useDebounced } from "@/components/admin/hooks";
import { PageHeader, SearchInput, TableCard, Pagination, Th, Td, Badge, DangerButton, formatDateTime } from "@/components/admin/ui";

export default function AdminAnnouncements() {
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const debounced = useDebounced(search);
  const { items, total, pages, loading, error, reload } = useAdminList("/announcements", { search: debounced, page, limit: 15 });

  const remove = async (a) => {
    if (!confirm("Delete this announcement? Students will no longer see it.")) return;
    const res = await adminFetch(`/announcements/${a._id}`, { method: "DELETE" });
    if (res.ok) {
      toast.success("Announcement deleted");
      reload();
    } else toast.error(res.message);
  };

  return (
    <div>
      <PageHeader title="Announcements" subtitle="Review and remove inappropriate announcements">
        <SearchInput value={search} onChange={(v) => { setSearch(v); setPage(1); }} placeholder="Message, course or teacher..." />
      </PageHeader>

      <TableCard
        loading={loading}
        error={error}
        onRetry={reload}
        isEmpty={items.length === 0}
        empty="No announcements found."
        footer={!loading && !error && <Pagination page={page} pages={pages} total={total} onPage={setPage} />}
      >
        <table className="w-full">
          <thead className="bg-slate-950/40">
            <tr>
              <Th>Message</Th>
              <Th>Course</Th>
              <Th>By</Th>
              <Th>Posted</Th>
              <Th className="text-right">Actions</Th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-800">
            {items.map((a) => (
              <tr key={a._id} className="hover:bg-slate-800/30">
                <Td className="max-w-md"><p className="line-clamp-2 text-slate-200">{a.message}</p></Td>
                <Td><Badge tone="indigo">{a.courseCode}</Badge></Td>
                <Td>{a.teacherName || a.teacher || "-"}</Td>
                <Td>{formatDateTime(a.createdAt)}</Td>
                <Td className="text-right"><DangerButton onClick={() => remove(a)}>Delete</DangerButton></Td>
              </tr>
            ))}
          </tbody>
        </table>
      </TableCard>
    </div>
  );
}
