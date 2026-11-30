"use strict";

const http = require("node:http");
const fs = require("node:fs");
const path = require("node:path");
const { spawn } = require("node:child_process");
const { DatabaseSync } = require("node:sqlite");

const root = __dirname;
const dataDirectory = path.join(root, "data");
const databasePath = path.join(dataDirectory, "college-finder.sqlite");
const assistantPath = path.join(root, "assistant.py");
const port = Number(process.env.PORT) || 3000;
const demoMode = process.env.DEMO_MODE === "true";
const publicFiles = new Map([
  ["/", "index.html"],
  ["/index.html", "index.html"],
  ["/style.css", "style.css"],
  ["/script.js", "script.js"]
]);

fs.mkdirSync(dataDirectory, { recursive: true });
const database = new DatabaseSync(databasePath);
database.exec(`
  CREATE TABLE IF NOT EXISTS app_settings (
    key TEXT PRIMARY KEY,
    value TEXT NOT NULL
  );
  CREATE TABLE IF NOT EXISTS contact_messages (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    phone TEXT NOT NULL,
    message TEXT NOT NULL,
    created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
  );
  CREATE TABLE IF NOT EXISTS student_profiles (
    phone TEXT PRIMARY KEY,
    education TEXT NOT NULL,
    completion_year INTEGER NOT NULL,
    min_fees INTEGER NOT NULL DEFAULT 0,
    max_fees INTEGER,
    course INTEGER NOT NULL,
    preferred_state TEXT NOT NULL DEFAULT '',
    college_type TEXT NOT NULL DEFAULT 'Any',
    hostel_required INTEGER NOT NULL DEFAULT 0,
    scholarship_interest INTEGER NOT NULL DEFAULT 0,
    updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
  );
`);
const profileColumns = new Set(database.prepare("PRAGMA table_info(student_profiles)").all().map(column => column.name));
for (const [column, definition] of [
  ["preferred_state", "TEXT NOT NULL DEFAULT ''"],
  ["college_type", "TEXT NOT NULL DEFAULT 'Any'"],
  ["hostel_required", "INTEGER NOT NULL DEFAULT 0"],
  ["scholarship_interest", "INTEGER NOT NULL DEFAULT 0"]
]) {
  if (!profileColumns.has(column)) database.exec(`ALTER TABLE student_profiles ADD COLUMN ${column} ${definition}`);
}
function sendJson(response, status, payload) {
  response.writeHead(status, { "Content-Type": "application/json; charset=utf-8" });
  response.end(JSON.stringify(payload));
}

function askPythonAssistant(payload) {
  return new Promise((resolve, reject) => {
    const configuredPython = process.env.PYTHON_EXECUTABLE;
    const executable = configuredPython || (process.platform === "win32" ? "py" : "python3");
    const args = configuredPython ? [assistantPath] :
      process.platform === "win32" ? ["-3", assistantPath] : [assistantPath];
    const child = spawn(executable, args, { cwd: root, windowsHide: true, stdio: ["pipe", "pipe", "pipe"] });
    let stdout = "";
    let stderr = "";
    let settled = false;
    const timeout = setTimeout(() => {
      settled = true;
      child.kill();
      reject(new Error("The AI took too long to respond. Try a shorter question."));
    }, 180_000);

    child.stdout.on("data", chunk => { stdout += chunk.toString(); });
    child.stderr.on("data", chunk => { stderr += chunk.toString(); });
    child.on("error", error => {
      clearTimeout(timeout);
      if (settled) return;
      settled = true;
      reject(new Error(`Python could not start: ${error.message}`));
    });
    child.on("close", code => {
      clearTimeout(timeout);
      if (settled) return;
      settled = true;
      if (code !== 0) return reject(new Error(stderr.trim() || "The local AI model failed to respond."));
      try {
        const result = JSON.parse(stdout);
        if (typeof result.reply !== "string" || !result.reply.trim()) throw new Error("The model returned an empty reply.");
        resolve(result);
      } catch (error) {
        reject(new Error(`Invalid response from the Python assistant: ${error.message}`));
      }
    });
    child.stdin.end(JSON.stringify(payload));
  });
}

async function readJson(request) {
  const chunks = [];
  let size = 0;
  for await (const chunk of request) {
    size += chunk.length;
    if (size > 16_384) throw new Error("Request body is too large.");
    chunks.push(chunk);
  }
  try {
    return JSON.parse(Buffer.concat(chunks).toString("utf8"));
  } catch {
    throw new Error("Send a valid JSON request.");
  }
}

const server = http.createServer(async (request, response) => {
  const url = new URL(request.url, `http://${request.headers.host || "localhost"}`);

  if (url.pathname === "/api/chat" && request.method === "POST") {
    if (demoMode) return sendJson(response, 503, { error: "AI chat is unavailable in this public demo. Run the app locally with Ollama for AI replies." });
    try {
      const body = await readJson(request);
      const question = typeof body.question === "string" ? body.question.trim() : "";
      if (!question || question.length > 2000) return sendJson(response, 400, { error: "Enter a question up to 2,000 characters." });
      const history = Array.isArray(body.history) ? body.history.slice(-6).map(item => ({
        role: item.role === "assistant" ? "assistant" : "user",
        content: typeof item.content === "string" ? item.content.slice(0, 600) : ""
      })).filter(item => item.content) : [];
      const profile = body.profile && typeof body.profile === "object" ? {
        education: String(body.profile.education || "").slice(0, 40),
        course: Number.isInteger(body.profile.course) ? body.profile.course : null,
        minFees: Number.isFinite(body.profile.minFees) ? body.profile.minFees : null,
        maxFees: Number.isFinite(body.profile.maxFees) ? body.profile.maxFees : null,
        preferredState: String(body.profile.preferredState || "").slice(0, 80),
        collegeType: String(body.profile.collegeType || "Any").slice(0, 20)
      } : null;
      const result = await askPythonAssistant({ question, history, profile });
      return sendJson(response, 200, result);
    } catch (error) {
      return sendJson(response, 503, { error: error.message || "The AI assistant is unavailable." });
    }
  }

  if (url.pathname === "/api/contact-info" && request.method === "GET") {
    return sendJson(response, 200, { phone: process.env.CONTACT_PHONE || "" });
  }

  if (url.pathname === "/api/health" && request.method === "GET") {
    database.prepare("SELECT 1").get();
    return sendJson(response, 200, { status: "ok", database: "connected", demoMode, ai: demoMode ? "sample-data assistant" : "local Ollama" });
  }

  if (url.pathname === "/api/profile" && request.method === "GET") {
    if (demoMode) return sendJson(response, 503, { error: "Profile storage is disabled in this public demo." });
    const phone = url.searchParams.get("phone") || "";
    if (!/^[6-9]\d{9}$/.test(phone)) return sendJson(response, 400, { error: "A valid 10-digit Indian mobile number is required." });
    const row = database.prepare("SELECT education, completion_year, min_fees, max_fees, course, preferred_state, college_type, hostel_required, scholarship_interest FROM student_profiles WHERE phone = ?")
      .get(phone);
    const profile = row ? {
      education: row.education,
      year: row.completion_year,
      minFees: row.min_fees,
      maxFees: row.max_fees,
      course: row.course,
      preferredState: row.preferred_state,
      collegeType: row.college_type,
      hostelRequired: Boolean(row.hostel_required),
      scholarshipInterest: Boolean(row.scholarship_interest)
    } : null;
    return sendJson(response, 200, { profile });
  }

  if (url.pathname === "/api/profile" && request.method === "PUT") {
    if (demoMode) return sendJson(response, 503, { error: "Profile storage is disabled in this public demo." });
    try {
      const body = await readJson(request);
      const phone = typeof body.phone === "string" ? body.phone.trim() : "";
      const education = typeof body.education === "string" ? body.education.trim() : "";
      const year = Number(body.year);
      const minFees = Number(body.minFees);
      const maxFees = body.maxFees === null ? null : Number(body.maxFees);
      const course = Number(body.course);
      const preferredState = typeof body.preferredState === "string" ? body.preferredState.trim() : "";
      const collegeType = typeof body.collegeType === "string" ? body.collegeType : "Any";
      const hostelRequired = body.hostelRequired === true ? 1 : 0;
      const scholarshipInterest = body.scholarshipInterest === true ? 1 : 0;
      if (!/^[6-9]\d{9}$/.test(phone)) return sendJson(response, 400, { error: "A valid 10-digit Indian mobile number is required." });
      if (!education || education.length > 40) return sendJson(response, 400, { error: "Education is required." });
      if (!Number.isInteger(year) || year < 2000 || year > 2035) return sendJson(response, 400, { error: "Enter a valid completion year." });
      if (!Number.isSafeInteger(minFees) || minFees < 0 || (maxFees !== null && (!Number.isSafeInteger(maxFees) || maxFees < minFees))) return sendJson(response, 400, { error: "Enter a valid fee range." });
      if (!Number.isInteger(course) || course < 0 || course > 5) return sendJson(response, 400, { error: "Select a valid course." });
      if (preferredState.length > 80) return sendJson(response, 400, { error: "Preferred state is too long." });
      if (!["Any", "Government", "Private"].includes(collegeType)) return sendJson(response, 400, { error: "Select a valid institution ownership type." });

      database.prepare(`
        INSERT INTO student_profiles (phone, education, completion_year, min_fees, max_fees, course, preferred_state, college_type, hostel_required, scholarship_interest, updated_at)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
        ON CONFLICT(phone) DO UPDATE SET
          education = excluded.education,
          completion_year = excluded.completion_year,
          min_fees = excluded.min_fees,
          max_fees = excluded.max_fees,
          course = excluded.course,
            preferred_state = excluded.preferred_state,
            college_type = excluded.college_type,
            hostel_required = excluded.hostel_required,
            scholarship_interest = excluded.scholarship_interest,
          updated_at = excluded.updated_at
          `).run(phone, education, year, minFees, maxFees, course, preferredState, collegeType, hostelRequired, scholarshipInterest);
          return sendJson(response, 200, { profile: { education, year, minFees, maxFees, course, preferredState, collegeType, hostelRequired: Boolean(hostelRequired), scholarshipInterest: Boolean(scholarshipInterest) } });
    } catch (error) {
      const status = error.message === "Request body is too large." ? 413 : 400;
      return sendJson(response, status, { error: error.message });
    }
  }

  if (url.pathname === "/api/messages" && request.method === "POST") {
    if (demoMode) return sendJson(response, 503, { error: "Contact message storage is disabled in this public demo." });
    try {
      const body = await readJson(request);
      const name = typeof body.name === "string" ? body.name.trim() : "";
      const phone = typeof body.phone === "string" ? body.phone.trim() : "";
      const message = typeof body.message === "string" ? body.message.trim() : "";
      if (!name || name.length > 80) return sendJson(response, 400, { error: "Name is required and must be 80 characters or fewer." });
      if (!/^[6-9]\d{9}$/.test(phone)) return sendJson(response, 400, { error: "Enter a valid 10-digit Indian mobile number." });
      if (!message || message.length > 2000) return sendJson(response, 400, { error: "Message is required and must be 2,000 characters or fewer." });

      const result = database.prepare(
        "INSERT INTO contact_messages (name, phone, message) VALUES (?, ?, ?)"
      ).run(name, phone, message);
      return sendJson(response, 201, { id: Number(result.lastInsertRowid) });
    } catch (error) {
      const status = error.message === "Request body is too large." ? 413 : 400;
      return sendJson(response, status, { error: error.message });
    }
  }

  if (url.pathname.startsWith("/api/")) return sendJson(response, 404, { error: "API route not found." });
  if (request.method !== "GET" && request.method !== "HEAD") {
    return sendJson(response, 405, { error: "Method not allowed." });
  }

  const filename = publicFiles.get(url.pathname);
  if (!filename) return sendJson(response, 404, { error: "Page not found." });
  const contentType = filename.endsWith(".css") ? "text/css; charset=utf-8" :
    filename.endsWith(".js") ? "text/javascript; charset=utf-8" : "text/html; charset=utf-8";
  response.writeHead(200, { "Content-Type": contentType });
  if (request.method === "HEAD") return response.end();
  return fs.createReadStream(path.join(root, filename)).pipe(response);
});

server.listen(port, "0.0.0.0", () => {
  console.log(`College Finder is running at http://localhost:${port}`);
  console.log(`SQLite database: ${databasePath}`);
});

function closeServer() {
  server.close(() => {
    database.close();
    process.exit(0);
  });
}
process.on("SIGINT", closeServer);
process.on("SIGTERM", closeServer);