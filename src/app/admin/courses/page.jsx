"use client";

import { useState, useEffect } from "react";
import toast from "react-hot-toast";
import { adminFetch } from "@/lib/admin-client";
import { useAdminList, useDebounced } from "@/components/admin/hooks";
import { PageHeader, SearchInput, FilterSelect, TableCard, Pagination, Th, Td, Badge, DangerButton } from "@/components/admin/ui";
import { DEPARTMENTS, SEMESTERS } from "@/lib/options";

export default function AdminCourses() {
  const [search, setSearch] = useState("");
  const [department, setDepartment] = useState("");
  const [semester, setSemester] = useState("");
  const [page, setPage] = useState(1);
  const [teachers, setTeachers] = useState([]);
  const debounced = useDebounced(search);

  const { items, total, pages, loading, error, reload } = useAdminList("/courses", { search: debounced, department, semester, page, limit: 15 });

  useEffect(() => {
    (async () => {
      const res = await adminFetch("/users?role=teacher&status=active&limit=50");
      if (res.ok) setTeachers(res.data.items || []);
    })();
  }, []);

  const run = async (promise, message) => {
    const res = await promise;
    if (res.ok) {
      toast.success(message || res.message);
      reload();
      return true;
    }
    toast.error(res.message);
    return res;
  };

  const reassign = (course, email) => {
    if (!email || email === course.teacherEmail) return;
    const t = teachers.find((x) => x.email === email);
    if (!confirm(`Give ${course.courseCode} to ${t?.name || email}?`)) return;
    run(adminFetch(`/courses/${course._id}`, { method: "PATCH", body: { teacherEmail: email } }), "Teacher changed");
  };

  const remove = async (course) => {
    if (!confirm(`Delete ${course.courseCode} - ${course.courseName}? Its class schedule and announcements will be removed too.`)) return;
    const res = await adminFetch(`/courses/${course._id}`, { method: "DELETE" });
    if (res.ok) {
      toast.success("Course deleted");
      reload();
      return;
    }
    // The server protects attendance history; ask before erasing it.
    if (res.status === 409 && res.data?.error?.details?.attendanceCount) {
      if (!confirm(`${res.message}\n\nDelete the course AND its attendance records?`)) return;
      run(adminFetch(`/courses/${course._id}?force=true`, { method: "DELETE" }), "Course and attendance deleted");
      return;
    }
    toast.error(res.message);
  };

  const reset = (setter) => (value) => {
    setter(value);
    setPage(1);
  };

  return (
    <div>
      <PageHeader title="Courses" subtitle="Every course in the university">
        <SearchInput value={search} onChange={reset(setSearch)} placeholder="Code, name or teacher..." />
        <FilterSelect label="Department" value={department} onChange={reset(setDepartment)} options={[["", "All departments"], ...DEPARTMENTS.map((d) => [d.value, d.value])]} />
        <FilterSelect label="Semester" value={semester} onChange={reset(setSemester)} options={[["", "All semesters"], ...SEMESTERS.map((s) => [s, s])]} />
      </PageHeader>

      <TableCard
        loading={loading}
        error={error}
        onRetry={reload}
        isEmpty={items.length === 0}
        empty="No courses found."
        footer={!loading && !error && <Pagination page={page} pages={pages} total={total} onPage={setPage} />}
      >
        <table className="w-full">
          <thead className="bg-slate-950/40">
            <tr>
              <Th>Course</Th>
              <Th>Department</Th>
              <Th>Teacher</Th>
              <Th>Students</Th>
              <Th className="text-right">Actions</Th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-800">
            {items.map((c) => (
              <tr key={c._id} className="hover:bg-slate-800/30">
                <Td>
                  <p className="text-slate-100 font-medium">{c.courseName}</p>
                  <p className="text-xs text-slate-500">{c.courseCode} · {c.credit} credits</p>
                </Td>
                <Td>{c.department} · {c.semester}</Td>
                <Td>
                  <select
                    aria-label={`Teacher of ${c.courseCode}`}
                    value={c.teacherEmail || ""}
                    onChange={(e) => reassign(c, e.target.value)}
                    className="bg-slate-950 border border-slate-800 rounded-lg px-2 py-1 text-xs text-slate-200 max-w-[190px]"
                  >
                    {!c.teacherEmail && <option value="">{c.teacher || "Not assigned"}</option>}
                    {c.teacherEmail && !teachers.some((t) => t.email === c.teacherEmail) && <option value={c.teacherEmail}>{c.teacher}</option>}
                    {teachers.map((t) => (
                      <option key={t._id} value={t.email}>{t.name}</option>
                    ))}
                  </select>
                </Td>
                <Td><Badge tone="indigo">{c.studentCount}</Badge></Td>
                <Td className="text-right"><DangerButton onClick={() => remove(c)}>Delete</DangerButton></Td>
              </tr>
            ))}
          </tbody>
        </table>
      </TableCard>
    </div>
  );
}
