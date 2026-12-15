import { route, ok, notFound, badRequest } from "@/lib/api";
import { teacherFilter, pct } from "@/lib/queries";

// Turns rows like { _id: { key: "s1@x.com", status: "late" }, n: 2 } into
// Map("s1@x.com" -> { present, absent, late, total }). Done in JS so it works on every server.
function pivot(rows) {
  const map = new Map();
  for (const { _id, n } of rows) {
    const entry = map.get(_id.key) || { present: 0, absent: 0, late: 0, total: 0 };
    if (_id.status in entry && _id.status !== "total") entry[_id.status] += n;
    entry.total += n;
    map.set(_id.key, entry);
  }
  return map;
}

const AT_RISK_BELOW = 75;

// GET /api/attendance/report?courseCode=CSE101
// Per-student totals + per-day history for one of the teacher's courses.
export const GET = route(
  async ({ db, user, query }) => {
    const courseCode = query.get("courseCode");
    if (!courseCode) throw badRequest("Course code is required");

    const course = await db.collection("courses").findOne({ courseCode, ...teacherFilter(user) });
    if (!course) throw notFound("Course not found, or it does not belong to you");

    const match = { $match: { courseCode: course.courseCode } };

    const [roster, perStudent, perDate] = await Promise.all([
      db
        .collection("user")
        .find({ role: "student", department: course.department, semester: course.semester })
        .project({ name: 1, email: 1, studentId: 1 })
        .sort({ name: 1 })
        .toArray(),
      db
        .collection("attendance")
        .aggregate([match, { $group: { _id: { key: "$studentEmail", status: "$status" }, n: { $sum: 1 } } }])
        .toArray(),
      db
        .collection("attendance")
        .aggregate([match, { $group: { _id: { key: "$date", status: "$status" }, n: { $sum: 1 } } }])
        .toArray(),
    ]);

    const byEmail = pivot(perStudent);
    const byDate = pivot(perDate);

    const students = roster.map((s) => {
      const r = byEmail.get(s.email) || { present: 0, absent: 0, late: 0, total: 0 };
      const percentage = pct(r.present + r.late, r.total);
      return {
        name: s.name,
        email: s.email,
        studentId: s.studentId || "",
        present: r.present,
        absent: r.absent,
        late: r.late,
        total: r.total,
        percentage,
        atRisk: r.total > 0 && percentage < AT_RISK_BELOW,
      };
    });

    const sessions = [...byDate.entries()]
      .sort(([a], [b]) => (a < b ? 1 : -1)) // newest first
      .slice(0, 90)
      .map(([date, r]) => ({
        date,
        present: r.present,
        absent: r.absent,
        late: r.late,
        total: r.total,
        percentage: pct(r.present + r.late, r.total),
      }));

    const classesHeld = sessions.length;
    const average = students.length
      ? Math.round(students.reduce((sum, s) => sum + s.percentage, 0) / students.length)
      : 0;

    return ok({
      course: { courseCode: course.courseCode, courseName: course.courseName },
      threshold: AT_RISK_BELOW,
      classesHeld,
      averagePercentage: average,
      atRiskCount: students.filter((s) => s.atRisk).length,
      students,
      sessions,
    });
  },
  { access: "teacher" }
);
