"use client";

import { useEffect, useState, useCallback } from "react";
import Link from "next/link";
import { BookOpen, Search, PlayCircle, User, AlertTriangle, RefreshCw } from "lucide-react";
import { apiFetch } from "@/lib/api-client";

export default function CoursesPage() {
  const [courses, setCourses] = useState([]);
  const [filters, setFilters] = useState({ department: "", semester: "" });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [searchTerm, setSearchTerm] = useState("");

  const loadCourses = useCallback(async () => {
    setLoading(true);
    setError("");
    const res = await apiFetch("/api/courses");
    if (res.ok) {
      setCourses(res.data.courses || []);
      setFilters(res.data.filters || { department: "", semester: "" });
    } else {
      setError(res.message);
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- standard fetch-on-mount pattern
    loadCourses();
  }, [loadCourses]);

  const q = searchTerm.trim().toLowerCase();
 
  const filteredCourses = courses.filter(
    (course) =>
      !q ||
      course.courseName?.toLowerCase().includes(q) ||
      course.courseCode?.toLowerCase().includes(q) ||
      course.teacher?.toLowerCase().includes(q)
  );

  const hasProfile = filters.department && filters.semester;

  return (
    <div className="p-8 space-y-8">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-white">My Courses</h1>
          <p className="text-slate-400 mt-1">
            {hasProfile
              ? `Courses for ${filters.department} · ${filters.semester}`
              : "Courses added by your department faculty members."}
          </p>
        </div>

        <div className="relative w-full md:w-80">
          <Search size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            placeholder="Search by course name, code or teacher..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full bg-slate-900 border border-slate-800 rounded-2xl py-3 pl-12 pr-4 text-white placeholder:text-slate-500 outline-none focus:border-indigo-500 transition"
          />
        </div>
      </div>

      {loading && <p className="text-slate-400 text-center py-12">Loading courses...</p>}

      {!loading && error && (
        <div className="max-w-lg mx-auto text-center py-12">
          <AlertTriangle className="mx-auto text-amber-400 mb-3" size={30} />
          <p className="text-slate-300 mb-4">{error}</p>
          <button
            onClick={loadCourses}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-sm font-medium transition"
          >
            <RefreshCw size={16} /> Try again
          </button>
        </div>
      )}

      {!loading && !error && courses.length === 0 && (
        <div className="max-w-xl mx-auto text-center py-12 text-sm text-slate-400 space-y-3">
          <p className="text-slate-300 text-base">No courses found for you yet.</p>
          {hasProfile ? (
            <p>
              You are registered in <strong className="text-slate-200">{filters.department}</strong> ·{" "}
              <strong className="text-slate-200">{filters.semester}</strong>. A course appears here when a
              teacher adds it with exactly the same department and semester.
            </p>
          ) : (
            <p>Your profile has no department or semester yet, so we can&apos;t match courses to you.</p>
          )}
          <Link href="/dashboard/settings" className="inline-block text-indigo-400 hover:text-indigo-300">
            Check my department and semester in Settings →
          </Link>
        </div>
      )}

      {!loading && !error && courses.length > 0 && filteredCourses.length === 0 && (
        <p className="text-slate-500 text-center py-12">No courses match your search.</p>
      )}

      {!loading && !error && filteredCourses.length > 0 && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {filteredCourses.map((course) => (
            <div
              key={course._id}
              className="bg-slate-900/60 border border-slate-800 rounded-3xl p-6 hover:border-indigo-500/50 transition flex flex-col justify-between space-y-6"
            >
              <div>
                <div className="flex items-center justify-between">
                  <span className="px-3 py-1 rounded-xl bg-indigo-600/20 border border-indigo-500/30 text-indigo-400 text-xs font-semibold">
                    {course.courseCode}
                  </span>
                  <span className="px-3 py-1 rounded-xl text-xs font-semibold bg-slate-800 text-slate-300 border border-slate-700">
                    {course.credit} credits
                  </span>
                </div>

                <h3 className="text-lg font-bold text-white mt-4">{course.courseName}</h3>
                <p className="flex items-center gap-1.5 text-xs text-slate-400 mt-2">
                  <User size={13} className="text-indigo-400" />
                  Instructor: <span className="text-slate-300">{course.teacher || "Not assigned"}</span>
                </p>
                <p className="text-xs text-slate-500 mt-1">
                  {course.department} · {course.semester}
                </p>
              </div>

              <div className="flex items-center justify-between pt-4 border-t border-slate-800/80 text-xs text-slate-400">
                <div className="flex items-center gap-1.5">
                  <BookOpen size={15} className="text-indigo-400" />
                  <span>Course details</span>
                </div>

                <Link
                  href={`/dashboard/courses/${course._id}`}
                  className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-medium transition"
                >
                  <PlayCircle size={16} />
                  <span>View Details</span>
                </Link>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
