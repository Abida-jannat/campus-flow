// Creates the FIRST administrator (nobody can sign up as admin on the website).
//   1. Register a normal account on the website.
//   2. npm run admin:make -- you@example.com
//   3. Log in again: you are sent to /admin.
import { MongoClient } from "mongodb";
import dns from "node:dns";

const email = (process.argv[2] || "").trim().toLowerCase();
const uri = process.env.MONGODB_URI;

if (!email || !email.includes("@")) {
  console.error("Usage: npm run admin:make -- you@example.com");
  process.exit(1);
}
if (!uri) {
  console.error("MONGODB_URI is not set. Run through npm (it loads .env.local): npm run admin:make -- you@example.com");
  process.exit(1);
}
if (process.env.NODE_ENV !== "production") dns.setServers(["1.1.1.1", "8.8.8.8"]);

const client = new MongoClient(uri);
try {
  await client.connect();
  const db = client.db(process.env.MONGODB_DB || "campus-flow");
  const result = await db.collection("user").updateOne({ email }, { $set: { role: "admin", disabled: false } });

  if (result.matchedCount === 0) {
    console.error(`No account found for ${email}. Register it on the website first, then run this again.`);
    process.exitCode = 1;
  } else {
    console.log(`${email} is now an administrator. Log out and log in again to open /admin.`);
  }
} finally {
  await client.close();
}
