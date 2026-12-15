"use client";

import { useState } from "react";
import { useAdminList } from "@/components/admin/hooks";
import { PageHeader, TableCard, Pagination, Th, Td, Badge, formatDateTime } from "@/components/admin/ui";

const tone = (action) => (action.endsWith(".delete") ? "red" : "indigo");

export default function AdminAudit() {
  const [page, setPage] = useState(1);
  const { items, total, pages, loading, error, reload } = useAdminList("/audit", { page, limit: 25 });

  return (
    <div>
      <PageHeader title="Audit Log" subtitle="Who changed what, newest first" />
      <TableCard
        loading={loading}
        error={error}
        onRetry={reload}
        isEmpty={items.length === 0}
        empty="No admin actions have been recorded yet."
        footer={!loading && !error && <Pagination page={page} pages={pages} total={total} onPage={setPage} />}
      >
        <table className="w-full">
          <thead className="bg-slate-950/40">
            <tr>
              <Th>When</Th>
              <Th>Admin</Th>
              <Th>Action</Th>
              <Th>Target</Th>
              <Th>Details</Th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-800">
            {items.map((a) => (
              <tr key={a._id} className="hover:bg-slate-800/30">
                <Td className="whitespace-nowrap">{formatDateTime(a.at)}</Td>
                <Td>{a.adminName || a.adminEmail}</Td>
                <Td><Badge tone={tone(a.action)}>{a.action}</Badge></Td>
                <Td>{a.target?.email || a.target?.courseCode || a.target?.title || a.target?.id || "-"}</Td>
                <Td className="max-w-xs"><p className="truncate text-xs text-slate-500">{a.details ? JSON.stringify(a.details) : ""}</p></Td>
              </tr>
            ))}
          </tbody>
        </table>
      </TableCard>
    </div>
  );
}
