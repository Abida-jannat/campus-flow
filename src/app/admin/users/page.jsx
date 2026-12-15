"use client";

import { useContext, useState } from "react";
import toast from "react-hot-toast";
import { adminFetch } from "@/lib/admin-client";
import { AdminContext, useAdminList, useDebounced } from "@/components/admin/hooks";
import {
  PageHeader, SearchInput, FilterSelect, TableCard, Pagination, Th, Td, Badge, DangerButton, SoftButton, formatDate,
} from "@/components/admin/ui";

const ROLE_TONE = { admin: "indigo", teacher: "amber", student: "green" };

export default function AdminUsers() {
  const me = useContext(AdminContext);
  const [search, setSearch] = useState("");
  const [role, setRole] = useState("");
  const [status, setStatus] = useState("");
  const [page, setPage] = useState(1);
  const debounced = useDebounced(search);

  const { items, total, pages, loading, error, reload } = useAdminList("/users", { search: debounced, role, status, page, limit: 15 });

  const run = async (promise, doneMessage) => {
    const res = await promise;
    if (res.ok) {
      toast.success(doneMessage || res.message);
      reload();
    } else {
      toast.error(res.message);
    }
  };

  const changeRole = (user, newRole) => {
    if (newRole === user.role) return;
    if (!confirm(`Change ${user.name} from ${user.role} to ${newRole}?`)) return;
    run(adminFetch(`/users/${user._id}`, { method: "PATCH", body: { role: newRole } }), "Role updated");
  };

  const toggleSuspend = (user) => {
    const suspending = !user.disabled;
    if (suspending && !confirm(`Suspend ${user.name}? They will be logged out and blocked until reactivated.`)) return;
    run(
      adminFetch(`/users/${user._id}`, { method: "PATCH", body: { disabled: suspending } }),
      suspending ? "User suspended" : "User reactivated"
    );
  };

  const remove = (user) => {
    if (!confirm(`Permanently delete ${user.name} (${user.email})? This cannot be undone.`)) return;
    run(adminFetch(`/users/${user._id}`, { method: "DELETE" }), "User deleted");
  };

  const reset = (setter) => (value) => {
    setter(value);
    setPage(1);
  };

  return (
    <div>
      <PageHeader title="Users" subtitle="Manage students, teachers and administrators">
        <SearchInput value={search} onChange={reset(setSearch)} placeholder="Name, email or student ID..." />
        <FilterSelect label="Role" value={role} onChange={reset(setRole)} options={[["", "All roles"], ["student", "Students"], ["teacher", "Teachers"], ["admin", "Admins"]]} />
        <FilterSelect label="Status" value={status} onChange={reset(setStatus)} options={[["", "Any status"], ["active", "Active"], ["suspended", "Suspended"]]} />
      </PageHeader>

      <TableCard
        loading={loading}
        error={error}
        onRetry={reload}
        isEmpty={items.length === 0}
        empty="No users match your filters."
        footer={!loading && !error && <Pagination page={page} pages={pages} total={total} onPage={setPage} />}
      >
        <table className="w-full">
          <thead className="bg-slate-950/40">
            <tr>
              <Th>User</Th>
              <Th>Role</Th>
              <Th>Department</Th>
              <Th>Joined</Th>
              <Th>Status</Th>
              <Th className="text-right">Actions</Th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-800">
            {items.map((u) => {
              const isMe = u.email === me?.email;
              return (
                <tr key={u._id} className="hover:bg-slate-800/30">
                  <Td>
                    <p className="text-slate-100 font-medium">{u.name} {isMe && <span className="text-xs text-indigo-300">(you)</span>}</p>
                    <p className="text-xs text-slate-500">{u.email}{u.studentId ? ` · ${u.studentId}` : ""}</p>
                  </Td>
                  <Td>
                    <select
                      aria-label={`Role of ${u.name}`}
                      value={u.role}
                      disabled={isMe}
                      onChange={(e) => changeRole(u, e.target.value)}
                      className="bg-slate-950 border border-slate-800 rounded-lg px-2 py-1 text-xs text-slate-200 disabled:opacity-40"
                    >
                      <option value="student">student</option>
                      <option value="teacher">teacher</option>
                      <option value="admin">admin</option>
                    </select>
                  </Td>
                  <Td>{u.department ? `${u.department}${u.semester ? ` · ${u.semester}` : ""}` : "-"}</Td>
                  <Td>{formatDate(u.createdAt)}</Td>
                  <Td>{u.disabled ? <Badge tone="red">Suspended</Badge> : <Badge tone={ROLE_TONE[u.role] || "slate"}>Active</Badge>}</Td>
                  <Td className="text-right whitespace-nowrap space-x-2">
                    <SoftButton onClick={() => toggleSuspend(u)} disabled={isMe} title={isMe ? "You cannot suspend yourself" : ""}>
                      {u.disabled ? "Reactivate" : "Suspend"}
                    </SoftButton>
                    <DangerButton onClick={() => remove(u)} disabled={isMe} title={isMe ? "You cannot delete yourself" : ""}>
                      Delete
                    </DangerButton>
                  </Td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </TableCard>
    </div>
  );
}
