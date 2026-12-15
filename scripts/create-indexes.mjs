// Run once (safe to re-run):   npm run db:indexes
// Creates the collections, their (warn-only) schema validators and the indexes.
import { MongoClient } from "mongodb";
import dns from "node:dns";

const uri = process.env.MONGODB_URI;
if (!uri) {
  console.error("Set MONGODB_URI first, e.g.  node --env-file=.env.local scripts/create-indexes.mjs");
  process.exit(1);
}
if (process.env.NODE_ENV !== "production") dns.setServers(["1.1.1.1", "8.8.8.8"]);

const client = new MongoClient(uri);
const db = client.db(process.env.MONGODB_DB || "campus-flow");

const str = { bsonType: "string" };

// Validators use validationAction "warn": bad documents are LOGGED by MongoDB but never
// rejected, so existing data keeps working. Switch to "error" once your data is clean.
const validators = {
  courses: {
    required: ["courseCode", "courseName", "department", "semester"],
    properties: { courseCode: str, courseName: str, department: str, semester: str, credit: { bsonType: ["int", "double", "long", "decimal"] }, teacher: str, teacherEmail: str },
  },
  attendance: {
    required: ["courseCode", "studentEmail", "date", "status"],
    properties: { courseCode: str, studentEmail: str, date: { bsonType: "string", pattern: "^\\d{4}-\\d{2}-\\d{2}$" }, status: { enum: ["present", "absent", "late"] } },
  },
  classSchedule: {
    required: ["courseCode", "day", "startTime", "endTime", "room"],
    properties: { courseCode: str, day: str, startTime: str, endTime: str, building: str, room: str },
  },
  announcements: {
    required: ["courseCode", "message"],
    properties: { courseCode: str, message: { bsonType: "string", maxLength: 1000 } },
  },
  notifications: {
    required: ["userId", "title", "message"],
    properties: { userId: str, title: str, message: str, isRead: { bsonType: "bool" } },
  },
};

const indexes = {
  user: [[{ email: 1 }, { unique: true }], [{ role: 1, department: 1, semester: 1 }]],
  session: [[{ token: 1 }], [{ userId: 1 }]],
  account: [[{ userId: 1 }]],
  courses: [[{ department: 1, semester: 1 }], [{ teacherEmail: 1 }], [{ teacher: 1 }], [{ courseCode: 1 }]],
  classSchedule: [[{ day: 1, department: 1 }], [{ teacherEmail: 1, day: 1 }], [{ teacher: 1, day: 1 }], [{ building: 1, room: 1, day: 1 }], [{ courseCode: 1 }]],
  attendance: [[{ studentEmail: 1, date: -1 }], [{ courseCode: 1, date: 1 }]],
  announcements: [[{ courseCode: 1, createdAt: -1 }], [{ createdAt: -1 }], [{ teacherEmail: 1 }]],
  notifications: [[{ userId: 1, createdAt: -1 }], [{ userId: 1, isRead: 1 }]],
  marketplace: [[{ createdAt: -1 }], [{ userEmail: 1 }]],
  lost_found: [[{ createdAt: -1 }], [{ userEmail: 1 }]],
};

async function applyValidator(name, schema) {
  const validator = { $jsonSchema: { bsonType: "object", ...schema } };
  const options = { validator, validationLevel: "moderate", validationAction: "warn" };
  const exists = (await db.listCollections({ name }).toArray()).length > 0;
  if (exists) await db.command({ collMod: name, ...options });
  else await db.createCollection(name, options);
  console.log(`ok   validator ${name}`);
}

try {
  for (const [name, schema] of Object.entries(validators)) {
    try {
      await applyValidator(name, schema);
    } catch (err) {
      console.warn(`skip validator ${name} -`, err.message);
    }
  }

  for (const [name, list] of Object.entries(indexes)) {
    for (const [keys, options] of list) {
      try {
        await db.collection(name).createIndex(keys, options);
        console.log(`ok   index ${name}`, JSON.stringify(keys));
      } catch (err) {
        console.warn(`skip index ${name}`, JSON.stringify(keys), "-", err.message);
      }
    }
  }

  // One attendance record per (course, student, date). Unique if your data allows it.
  const key = { courseCode: 1, studentEmail: 1, date: 1 };
  try {
    await db.collection("attendance").createIndex(key, { unique: true });
    console.log("ok   unique attendance index");
  } catch (err) {
    console.warn("WARNING: duplicate attendance records exist, so the unique index was skipped.");
    console.warn("         Remove the duplicates, then run this script again.", `(${err.message})`);
  }
} finally {
  await client.close();
}
