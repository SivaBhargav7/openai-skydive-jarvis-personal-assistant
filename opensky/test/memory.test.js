const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const {
  readMemory,
  remember,
  forget,
  memorySection,
} = require("../app/memory");
const { local, validate } = require("../app/commands");

test("remember creates MEMORY.md, deduplicates notes, and forget removes matches", (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "opensky-memory-"));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  const file = path.join(dir, "MEMORY.md");

  assert.equal(readMemory(file), "");
  assert.equal(memorySection(file), "");

  const day = new Date("2026-12-18T12:00:00Z");
  assert.equal(
    remember(file, "Working on the Jarvis desktop project", day),
    true,
  );
  assert.equal(
    remember(file, "working on the jarvis desktop project", day),
    false,
  );
  assert.equal(remember(file, "Prefer British English voice", day), true);

  const saved = readMemory(file);
  assert.match(saved, /- \[2026-12-18\] Working on the Jarvis desktop project/);
  assert.match(saved, /- \[2026-12-18\] Prefer British English voice/);
  assert.match(memorySection(file), /^Persistent memory \(from MEMORY\.md/);

  assert.equal(forget(file, "british english"), 1);
  assert.doesNotMatch(readMemory(file), /British English/);
  assert.match(readMemory(file), /Jarvis desktop project/);
});

test("commands validate remember/forget and local shortcuts require explicit colon", () => {
  assert.deepEqual(
    validate([
      { action: "remember", effect: "none", text: "Active repo is Jarvis" },
      { action: "forget", effect: "none", text: "old note" },
    ]),
    [
      { action: "remember", effect: "none", text: "Active repo is Jarvis" },
      { action: "forget", effect: "none", text: "old note" },
    ],
  );
  assert.throws(() =>
    validate([{ action: "remember", effect: "none", text: "" }]),
  );
  assert.deepEqual(local("remember: Working on Jarvis"), {
    action: "remember",
    text: "Working on Jarvis",
  });
  assert.deepEqual(local("forget memory: Jarvis"), {
    action: "forget",
    text: "Jarvis",
  });
  assert.equal(local("remember we are working on Jarvis"), undefined);
});

test("commands validate shell action and local shell:/bash: prefixes", () => {
  assert.deepEqual(
    validate([
      {
        action: "shell",
        effect: "run",
        text: "echo hello",
        shell: "bash",
      },
    ]),
    [{ action: "shell", effect: "run", text: "echo hello", shell: "bash" }],
  );
  assert.throws(
    () =>
      validate([{ action: "shell", effect: "run", text: "x", shell: "zsh" }]),
    /Unsupported shell/,
  );
  assert.deepEqual(local("shell: Get-Date"), {
    action: "shell",
    text: "Get-Date",
    shell: "powershell",
  });
  assert.deepEqual(local("bash: ls -la"), {
    action: "shell",
    text: "ls -la",
    shell: "bash",
  });
});

test("commands validate window actions, @ref clicks, and refHints resolution", () => {
  const { refHints, resolveRef } = require("../app/controls/map");
  assert.deepEqual(
    validate([
      { action: "window", effect: "none", op: "list" },
      { action: "window", effect: "none", op: "maximize", text: "Chrome" },
      { action: "click", effect: "none", ref: "@2" },
    ]),
    [
      { action: "window", effect: "none", op: "list" },
      { action: "window", effect: "none", op: "maximize", text: "Chrome" },
      { action: "click", effect: "none", ref: "@2" },
    ],
  );
  assert.throws(
    () => validate([{ action: "window", effect: "none", op: "explode" }]),
    /Unsupported window op/,
  );
  assert.throws(
    () => validate([{ action: "click", effect: "none", ref: "bad" }]),
    /Invalid ref/,
  );
  const items = [
    { role: "button", name: "Close", x: 980, y: 18 },
    { role: "button", name: "Search", x: 500, y: 300 },
  ];
  assert.match(refHints(items), /@1\[button\] "Close" \(980,18\)/);
  assert.equal(resolveRef(items, "@2").name, "Search");
  assert.equal(resolveRef(items, "@99"), null);
});
