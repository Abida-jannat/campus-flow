// Run from the project folder:   node scripts/check-project.mjs
// Add --build to also run "npm run build" at the end.
//
// Checks that every update is really in your project, that the files agree with each
// other, and that everything is committed + pushed. Secrets are never printed.

import fs from "node:fs";
import path from "node:path";
import { execSync, spawnSync } from "node:child_process";

const root = process.cwd();
const src = path.join(root, "src");
let failures = 0;
let warnings = 0;

const ok = (m) => console.log(`  [ OK ]  ${m}`);
const fail = (m) => { failures++; console.log(`  [FAIL]  ${m}`); };
const warn = (m) => { warnings++; console.log(`  [warn]  ${m}`); };
const title = (m) => console.log(`\n== ${m} ==`);
const exists = (rel) => fs.existsSync(path.join(root, rel));
const read = (rel) => fs.readFileSync(path.join(root, rel), "utf8");

if (!exists("package.json") || !fs.existsSync(src)) {
  console.log("Run this from the project folder (the one that contains package.json and src).");
  process.exit(1);
}

/* ---------------------------------------------------------------- 1 */
title("1. Required files");
const REQUIRED = [
  "src/lib/api.js", "src/lib/api-client.js", "src/lib/auth.js", "src/lib/auth-client.js",
  "src/lib/errors.js", "src/lib/image.js", "src/lib/mongodb.js", "src/lib/options.js",
  "src/lib/queries.js", "src/lib/schemas.js", "src/lib/session.js", "src/proxy.js",
  "src/app/error.jsx", "src/app/not-found.jsx",
  "src/app/api/[...path]/route.js", "src/app/api/auth/[...all]/route.js",
  "src/app/api/ai/route.js", "src/app/api/attendance/route.js", "src/app/api/attendance/report/route.js",
  "src/app/api/classroom/route.js", "src/app/api/courses/route.js", "src/app/api/courses/[id]/route.js",
  "src/app/api/dashboard/route.js", "src/app/api/lost-found/route.js", "src/app/api/marketplace/route.js",
  "src/app/api/user/route.js",
  "src/app/api/student/announcements/route.js", "src/app/api/student/attendance/route.js",
  "src/app/api/student/class-schedule/route.js", "src/app/api/student/notifications/route.js",
  "src/app/api/student/todays-classes/route.js",
  "src/app/api/teacher/announcements/route.js", "src/app/api/teacher/courses/route.js",
  "src/app/api/teacher/schedule/route.js", "src/app/api/teacher/students/route.js",
  "src/app/api/teacher/summary/route.js",
  "src/app/teacher/attendance/page.jsx", "src/app/teacher/courses/page.jsx",
  "src/app/teacher/schedule/page.jsx", "src/app/teacher/settings/page.jsx",
  "src/app/dashboard/courses/page.jsx", "src/app/dashboard/courses/[id]/page.jsx",
  "src/app/dashboard/settings/page.jsx", "src/app/auth/register/page.jsx",
  "scripts/create-indexes.mjs", "scripts/make-admin.mjs",
  "src/lib/admin-token.js", "src/lib/admin-client.js", "src/app/api/admin/token/route.js",
  "src/components/admin/hooks.js", "src/components/admin/ui.jsx",
  "src/app/admin/layout.jsx", "src/app/admin/page.jsx", "src/app/admin/users/page.jsx",
  "src/app/admin/courses/page.jsx", "src/app/admin/announcements/page.jsx",
  "src/app/admin/listings/page.jsx", "src/app/admin/schedule/page.jsx", "src/app/admin/audit/page.jsx",
];
const missing = REQUIRED.filter((f) => !exists(f));
missing.length ? missing.forEach((f) => fail(`missing file: ${f}`)) : ok(`all ${REQUIRED.length} required files exist`);

const SHOULD_NOT_EXIST = [
  ["src/app/api/user/change-password", "public password route (security risk)"],
  ["src/app/api/rooms", "unused route"],
  ["src/app/api/teacher/attendance", "old public attendance route"],
];
SHOULD_NOT_EXIST.forEach(([f, why]) => exists(f) && fail(`old file still present: ${f} (${why}) - delete it`));

/* ---------------------------------------------------------------- 2 */
title("2. Files agree with each other (imports and exports)");

function walk(dir, out = []) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) walk(p, out);
    else if (/\.(js|jsx|mjs)$/.test(e.name)) out.push(p);
  }
  return out;
}
const files = walk(src);

function resolveAlias(spec) {
  const base = path.join(src, spec);
  for (const ext of ["", ".js", ".jsx", ".mjs", "/index.js", "/index.jsx"]) {
    const p = base + ext;
    if (fs.existsSync(p) && fs.statSync(p).isFile()) return p;
  }
  return null;
}

function exportsOf(file) {
  const s = fs.readFileSync(file, "utf8");
  const names = new Set();
  for (const m of s.matchAll(/export\s+(?:async\s+)?(?:function\*?|const|let|var|class)\s+(\w+)/g)) names.add(m[1]);
  for (const m of s.matchAll(/export\s*\{([^}]*)\}/g))
    m[1].split(",").map((x) => x.trim()).filter(Boolean)
      .forEach((x) => names.add(x.split(/\s+as\s+/).pop().trim()));
  if (/export\s+default\b/.test(s)) names.add("default");
  return names;
}
const exportCache = new Map();
const getExports = (f) => exportCache.get(f) ?? (exportCache.set(f, exportsOf(f)), exportCache.get(f));

let importProblems = 0;
for (const file of files) {
  const s = fs.readFileSync(file, "utf8");
  const rel = path.relative(root, file).replaceAll("\\", "/");
  for (const m of s.matchAll(/^import\s+([^;]*?)\s+from\s+["']([^"']+)["']/gm)) {
    const [, clause, spec] = m;
    if (!spec.startsWith("@/")) continue;
    const target = resolveAlias(spec.slice(2));
    if (!target) {
      importProblems++;
      fail(`${rel}: cannot resolve "${spec}" (file missing or not copied)`);
      continue;
    }
    const named = clause.match(/\{([^}]*)\}/);
    if (named) {
      const have = getExports(target);
      for (const raw of named[1].split(",")) {
        const name = raw.trim().split(/\s+as\s+/)[0].trim();
        if (name && !have.has(name)) {
          importProblems++;
          fail(`${rel}: imports "${name}" from ${spec}, but that file does not export it (files from different versions?)`);
        }
      }
    }
    if (/^\w+$/.test(clause.trim()) && !getExports(target).has("default")) {
      importProblems++;
      fail(`${rel}: default import from ${spec}, but that file has no default export`);
    }
  }
}
if (!importProblems) ok(`all imports in ${files.length} source files resolve and match their exports`);

const LEGACY = /\b(requireUser|requireTeacher|todayISO)\b/;
for (const file of files) {
  const rel = path.relative(root, file).replaceAll("\\", "/");
  if (rel === "src/lib/session.js") continue;
  if (LEGACY.test(fs.readFileSync(file, "utf8"))) fail(`${rel}: uses an old helper (requireUser/requireTeacher/todayISO) - replace with the new file`);
}

/* ---------------------------------------------------------------- 3 */
title("3. Files are the latest version");
const MARKERS = [
  ["src/lib/api.js", "x-request-id", "request tracing"],
  ["src/lib/mongodb.js", "export async function getDb", "shared database connection"],
  ["src/lib/mongodb.js", "export const mongoClient", "shared database connection"],
  ["src/app/api/attendance/route.js", "bulkWrite", "attendance save"],
  ["src/app/api/attendance/report/route.js", "atRisk", "attendance report"],
  ["src/app/api/teacher/schedule/route.js", "timesOverlap", "schedule clash check"],
  ["src/app/api/teacher/courses/route.js", "attendanceCount", "safe course delete"],
  ["src/app/teacher/attendance/page.jsx", "/api/attendance/report", "attendance reports tab"],
  ["src/app/teacher/schedule/page.jsx", "apiFetch", "schedule page (safe errors)"],
  ["src/app/dashboard/courses/page.jsx", "courseName", "student courses page (correct field names)"],
  ["src/app/dashboard/courses/[id]/page.jsx", "/api/courses/", "student course detail"],
  ["src/app/auth/register/page.jsx", "DEPARTMENTS", "shared department list"],
  ["src/app/teacher/courses/page.jsx", "DEPARTMENTS", "shared department list"],
  ["src/app/dashboard/settings/page.jsx", "SEMESTERS", "student can change semester"],
  ["src/lib/auth.js", "disabled", "suspended accounts"],
  ["src/lib/api.js", "suspended", "suspended accounts are blocked"],
  ["src/proxy.js", "/admin/:path*", "admin pages protected"],
];
let stale = 0;
const reported = new Set();
for (const [f, needle, what] of MARKERS) {
  if (!exists(f)) continue;
  if (!read(f).includes(needle) && !reported.has(f)) {
    reported.add(f);
    stale++;
    fail(`${f} is an OLD version (missing: ${what})`);
  }
}
if (!stale) ok("all updated files contain the new code");

/* ---------------------------------------------------------------- 4 */
title("4. Environment file (.env.local) - values are not shown");
if (!exists(".env.local")) {
  fail(".env.local not found");
} else {
  const env = {};
  for (const line of read(".env.local").split(/\r?\n/)) {
    const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)$/);
    if (m) env[m[1]] = m[2].trim().replace(/^["']|["']$/g, "");
  }
  const uri = env.MONGODB_URI || "";
  if (!uri) fail("MONGODB_URI is missing");
  else if (!/^mongodb(\+srv)?:\/\//.test(uri)) fail("MONGODB_URI must start with mongodb:// or mongodb+srv:// (is the name written twice?)");
  else if (/MONGODB_URI\s*=|\s/.test(uri)) fail("MONGODB_URI contains extra text or spaces");
  else if (/[<>]/.test(uri)) fail("MONGODB_URI still contains < > around the username or password");
  else ok(`MONGODB_URI looks valid (${uri.startsWith("mongodb+srv") ? "srv" : "standard"} format)`);
  for (const k of ["BETTER_AUTH_SECRET", "BETTER_AUTH_URL"]) env[k] ? ok(`${k} is set`) : fail(`${k} is missing`);
  env.GROQ_API_KEY ? ok("GROQ_API_KEY is set") : warn("GROQ_API_KEY missing - the AI assistant will not work");
}

/* ---------------------------------------------------------------- 5 */
title("5. Git - everything committed and pushed (Vercel builds from GitHub)");
const git = (cmd) => execSync(`git ${cmd}`, { cwd: root, stdio: ["ignore", "pipe", "ignore"] }).toString();
try {
  git("rev-parse --is-inside-work-tree");
  const tracked = new Set(git("ls-files").split(/\r?\n/).filter(Boolean));
  const untracked = REQUIRED.filter((f) => exists(f) && !tracked.has(f));
  untracked.length
    ? untracked.forEach((f) => fail(`not in git (Vercel will not have it): ${f}  ->  git add .`))
    : ok("every required file is tracked by git");

  const dirty = git("status --porcelain").split(/\r?\n/).filter(Boolean);
  dirty.length ? fail(`${dirty.length} file(s) have uncommitted changes  ->  git add . ; git commit -m "update"`) : ok("nothing left uncommitted");

  try {
    const ahead = Number(git("rev-list --count @{u}..HEAD").trim());
    ahead > 0 ? fail(`${ahead} commit(s) not pushed yet  ->  git push`) : ok("everything is pushed to GitHub");
  } catch {
    warn("no upstream branch set, cannot tell if everything is pushed (try: git push -u origin main)");
  }
  if (tracked.has(".env.local") || tracked.has(".env")) fail("an .env file is committed to git - remove it and change your passwords!");
  else ok("no .env file is committed (secrets are safe)");
} catch {
  warn("this folder is not a git repository (or git is not installed), skipping git checks");
}

/* ---------------------------------------------------------------- summary */
console.log("\n------------------------------------------------");
if (failures === 0) {
  console.log(`RESULT: all checks passed${warnings ? ` (${warnings} warning(s))` : ""}.`);
  console.log("Next: npm run build   ->   git push   ->   check the Vercel deployment turns green.");
} else {
  console.log(`RESULT: ${failures} problem(s) found. Fix the [FAIL] lines above, then run this check again.`);
}

if (process.argv.includes("--build")) {
  if (failures) {
    console.log("\nSkipping the build because of the problems above.");
  } else {
    console.log("\nRunning: npm run build ...\n");
    const r = spawnSync("npm", ["run", "build"], { cwd: root, stdio: "inherit", shell: true });
    console.log(r.status === 0 ? "\nBUILD PASSED" : "\nBUILD FAILED - send me the first red error.");
    process.exit(r.status ?? 1);
  }
}
process.exit(failures ? 1 : 0);
