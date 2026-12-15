"use client";

import { useState } from "react";
import toast from "react-hot-toast";
import { adminFetch } from "@/lib/admin-client";
import { useAdminList, useDebounced } from "@/components/admin/hooks";
import { PageHeader, SearchInput, TableCard, Pagination, Th, Td, Badge, DangerButton, formatDate } from "@/components/admin/ui";

const TABS = [["marketplace", "Marketplace"], ["lost-found", "Lost & Found"]];

export default function AdminListings() {
  const [type, setType] = useState("marketplace");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const debounced = useDebounced(search);
  const { items, total, pages, loading, error, reload } = useAdminList(`/listings/${type}`, { search: debounced, page, limit: 15 });

  const remove = async (item) => {
    if (!confirm(`Remove "${item.title}"?`)) return;
    const res = await adminFetch(`/listings/${type}/${item._id}`, { method: "DELETE" });
    if (res.ok) {
      toast.success("Listing removed");
      reload();
    } else toast.error(res.message);
  };

  return (
    <div>
      <PageHeader title="Marketplace & Lost/Found" subtitle="Moderate what students post">
        <SearchInput value={search} onChange={(v) => { setSearch(v); setPage(1); }} placeholder="Title, description or owner..." />
      </PageHeader>

      <div className="flex gap-2 mb-5">
        {TABS.map(([id, label]) => (
          <button
            key={id}
            onClick={() => { setType(id); setPage(1); }}
            className={`px-4 py-2 rounded-xl text-sm font-medium border transition ${
              type === id ? "bg-indigo-600 border-indigo-500 text-white" : "bg-slate-900 border-slate-800 text-slate-400 hover:text-white"
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      <TableCard
        loading={loading}
        error={error}
        onRetry={reload}
        isEmpty={items.length === 0}
        empty="Nothing posted here."
        footer={!loading && !error && <Pagination page={page} pages={pages} total={total} onPage={setPage} />}
      >
        <table className="w-full">
          <thead className="bg-slate-950/40">
            <tr>
              <Th>Title</Th>
              {type === "marketplace" ? <Th>Price</Th> : <Th>Type</Th>}
              <Th>Posted by</Th>
              <Th>Date</Th>
              <Th className="text-right">Actions</Th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-800">
            {items.map((i) => (
              <tr key={i._id} className="hover:bg-slate-800/30">
                <Td className="max-w-sm">
                  <p className="text-slate-100 font-medium truncate">{i.title}</p>
                  {i.description && <p className="text-xs text-slate-500 truncate">{i.description}</p>}
                </Td>
                <Td>{type === "marketplace" ? `৳ ${i.price}` : <Badge tone={i.type === "found" ? "green" : "amber"}>{i.type || "lost"}</Badge>}</Td>
                <Td>
                  <p>{i.userName || "-"}</p>
                  <p className="text-xs text-slate-500">{i.userEmail}</p>
                </Td>
                <Td>{formatDate(i.createdAt)}</Td>
                <Td className="text-right"><DangerButton onClick={() => remove(i)}>Remove</DangerButton></Td>
              </tr>
            ))}
          </tbody>
        </table>
      </TableCard>
    </div>
  );
}
