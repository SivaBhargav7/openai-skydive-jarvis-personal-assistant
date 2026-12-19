const fs = require("node:fs");
const path = require("node:path");

const header =
  "# Jarvis Memory\n\nPersistent notes, active project context, and preferences remembered across sessions.\n\n## Notes\n";

function defaultMemoryPath(userData, packaged = false) {
  return packaged
    ? path.join(userData, "MEMORY.md")
    : path.resolve(__dirname, "../../MEMORY.md");
}

function readMemory(file, maxChars = 4000) {
  if (!file) return "";
  try {
    const raw = fs.readFileSync(file, "utf8").trim();
    if (!raw) return "";
    if (raw.length <= maxChars) return raw;
    return "...\n" + raw.slice(-maxChars);
  } catch {
    return "";
  }
}

function normalizeNote(text) {
  return String(text || "")
    .replace(/\s+/g, " ")
    .trim();
}

function remember(file, text, now = new Date()) {
  const note = normalizeNote(text);
  if (!file || !note) return false;
  fs.mkdirSync(path.dirname(file), { recursive: true });
  const current = fs.existsSync(file) ? fs.readFileSync(file, "utf8") : header;
  const normalized = note.toLowerCase();
  const exists = current.split(/\r?\n/).some((line) => {
    const stripped = line
      .replace(/^\s*-\s*(?:\[\d{4}-\d{2}-\d{2}\]\s*)?/, "")
      .trim()
      .toLowerCase();
    return stripped && stripped === normalized;
  });
  if (exists) return false;
  const date = now.toISOString().slice(0, 10);
  const sep = current.endsWith("\n") || !current ? "" : "\n";
  const prefix = current.includes("## Notes") ? "" : "\n## Notes\n";
  fs.writeFileSync(
    file,
    `${current}${sep}${prefix}- [${date}] ${note}\n`,
    "utf8",
  );
  return true;
}

function forget(file, query) {
  const target = normalizeNote(query).toLowerCase();
  if (!file || !target || !fs.existsSync(file)) return 0;
  const lines = fs.readFileSync(file, "utf8").split(/\r?\n/);
  let removed = 0;
  const kept = lines.filter((line) => {
    if (/^\s*-\s+/.test(line) && line.toLowerCase().includes(target)) {
      removed++;
      return false;
    }
    return true;
  });
  if (removed > 0) {
    fs.writeFileSync(file, kept.join("\n").replace(/\n*$/, "\n"), "utf8");
  }
  return removed;
}

function memorySection(file, maxChars = 4000) {
  const content = readMemory(file, maxChars);
  return content
    ? "Persistent memory (from MEMORY.md — use this context across sessions):\n" +
        content
    : "";
}

module.exports = {
  defaultMemoryPath,
  readMemory,
  remember,
  forget,
  memorySection,
};
