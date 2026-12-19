// Bind once. No shell or helper process on the input path.
const ffi = require("koffi");
const {
  windowsTyping,
  windowsClick,
  waitForApprovalRelease,
  waitForEnterRelease,
} = require("./input-guard");
const { normalizeShortcut } = require("./commands");
const mac = process.platform === "darwin";
const keys = {
  enter: [36, 13],
  tab: [48, 9],
  space: [49, 32],
  escape: [53, 27],
  backspace: [51, 8],
  delete: [117, 46],
  left: [123, 37],
  right: [124, 39],
  down: [125, 40],
  up: [126, 38],
  home: [115, 36],
  end: [119, 35],
  pageup: [116, 33],
  pagedown: [121, 34],
  primary: [55, 17],
  ctrl: [59, 17],
  shift: [56, 16],
  alt: [58, 18],
  meta: [55, 91],
  "-": [27, 189],
  "=": [24, 187],
  ",": [43, 188],
  ".": [47, 190],
  "/": [44, 191],
  "[": [33, 219],
  "]": [30, 221],
};
[
  0, 11, 8, 2, 14, 3, 5, 4, 34, 38, 40, 37, 46, 45, 31, 35, 12, 15, 1, 17, 32,
  9, 13, 7, 16, 6,
].forEach((code, i) => (keys[String.fromCharCode(97 + i)] = [code, 65 + i]));
[29, 18, 19, 20, 21, 23, 22, 26, 28, 25].forEach(
  (code, i) => (keys[i] = [code, 48 + i]),
);

function quartz() {
  const lib = ffi.load(
    "/System/Library/Frameworks/ApplicationServices.framework/ApplicationServices",
  );
  const point = ffi.struct("SkyPoint", { x: "double", y: "double" });
  const mouse = lib.func("CGEventCreateMouseEvent", "void *", [
    "void *",
    "int",
    point,
    "int",
  ]);
  const wheel = lib.func(
    "void *CGEventCreateScrollWheelEvent(void *, int, uint32_t, ...)",
  );
  const keyboard = lib.func(
    "void *CGEventCreateKeyboardEvent(void *, uint16_t, bool)",
  );
  const unicode = lib.func(
    "void CGEventKeyboardSetUnicodeString(void *, unsigned long, const void *)",
  );
  const flags = lib.func("void CGEventSetFlags(void *, uint64_t)");
  const field = lib.func(
    "void CGEventSetIntegerValueField(void *, int, int64_t)",
  );
  const post = lib.func("void CGEventPost(int, void *)");
  const release = lib.func("void CFRelease(void *)");
  const idle = lib.func(
    "double CGEventSourceSecondsSinceLastEventType(int, uint32_t)",
  );
  const held = lib.func("bool CGEventSourceButtonState(int, uint32_t)");
  const emit = (e) => {
    post(0, e);
    release(e);
  };
  return {
    typing: () => idle(1, 10) < 0.032,
    pressing: () => [0, 1, 2].some((button) => held(1, button)),
    move: (p) => emit(mouse(null, 5, p, 0)),
    click(p, button, count) {
      const right = button === "right";
      for (let i = 1; i <= count; i++)
        for (const type of right ? [3, 4] : [1, 2]) {
          const e = mouse(null, type, p, +right);
          field(e, 1, i);
          emit(e);
        }
    },
    scroll: (dy) => emit(wheel(null, 0, 1, "int", -dy)),
    key(code, down, mask) {
      const e = keyboard(null, code, down);
      flags(e, mask);
      emit(e);
    },
    type(value) {
      for (const chunk of value.match(/.{1,12}/gsu) || []) {
        for (const down of [true, false]) {
          const e = keyboard(null, 0, down);
          flags(e, 0);
          unicode(e, chunk.length, Buffer.from(chunk, "utf16le"));
          emit(e);
        }
      }
    },
  };
}
function windows() {
  const lib = ffi.load("user32.dll");
  const gdi = ffi.load("gdi32.dll");
  const k32 = ffi.load("kernel32.dll");
  const move = lib.func("int SetCursorPos(int, int)");
  const mouse = lib.func(
    "void mouse_event(uint32_t, uint32_t, uint32_t, uint32_t, uintptr_t)",
  );
  const send = lib.func("uint32_t SendInput(uint32_t, const void *, int)");
  const active = lib.func("void *GetForegroundWindow()");
  const focus = lib.func("int SetForegroundWindow(void *)");
  const held = lib.func("int16_t GetAsyncKeyState(int)");
  const metric = lib.func("int GetSystemMetrics(int)");
  const clip = lib.func("int ClipCursor(const void *)");
  const affinity = lib.func(
    "int GetWindowDisplayAffinity(void *, _Out_ uint32_t *)",
  );
  const getDC = lib.func("void *GetDC(void *)");
  const releaseDC = lib.func("int ReleaseDC(void *, void *)");
  const createDC = gdi.func("void *CreateCompatibleDC(void *)");
  const deleteDC = gdi.func("int DeleteDC(void *)");
  const createBitmap = gdi.func(
    "void *CreateCompatibleBitmap(void *, int, int)",
  );
  const selectObject = gdi.func("void *SelectObject(void *, void *)");
  const deleteObject = gdi.func("int DeleteObject(void *)");
  const bitBlt = gdi.func(
    "int BitBlt(void *, int, int, int, int, void *, int, int, uint32_t)",
  );
  const getDIBits = gdi.func(
    "int GetDIBits(void *, void *, uint32_t, uint32_t, void *, void *, uint32_t)",
  );
  const device = lib.func(
    "int EnumDisplayDevicesW(const void *, uint32_t, void *, uint32_t)",
  );
  const getTopWindow = lib.func("void *GetTopWindow(void *)");
  const getWindow = lib.func("void *GetWindow(void *, uint32_t)");
  const isWindowVisible = lib.func("int IsWindowVisible(void *hwnd)");
  const getWindowTextLength = lib.func("int GetWindowTextLengthW(void *hwnd)");
  const getWindowText = lib.func(
    "int GetWindowTextW(void *hwnd, void *buf, int maxCount)",
  );
  const isIconic = lib.func("int IsIconic(void *hwnd)");
  const isZoomed = lib.func("int IsZoomed(void *hwnd)");
  const getWindowLong = lib.func(
    "int32_t GetWindowLongW(void *hwnd, int nIndex)",
  );
  const getWindowPid = lib.func(
    "uint32_t GetWindowThreadProcessId(void *hwnd, _Out_ uint32_t *pid)",
  );
  const showWindow = lib.func("int ShowWindow(void *hwnd, int nCmdShow)");
  const postMessage = lib.func(
    "int PostMessageW(void *hwnd, uint32_t msg, uintptr_t wParam, intptr_t lParam)",
  );
  const openProcess = k32.func(
    "void *OpenProcess(uint32_t access, int inherit, uint32_t pid)",
  );
  const closeHandle = k32.func("int CloseHandle(void *handle)");
  const queryImageName = k32.func(
    "int QueryFullProcessImageNameW(void *hProc, uint32_t flags, void *buf, _Inout_ uint32_t *size)",
  );
  function processName(pid) {
    const h = openProcess(0x1000, 0, pid);
    if (!h) return "";
    try {
      const buf = Buffer.alloc(1024);
      const sz = [512];
      if (!queryImageName(h, 0, buf, sz)) return "";
      const full = buf.toString("utf16le", 0, sz[0] * 2);
      return full.split(/[\\/]/).pop() || "";
    } finally {
      closeHandle(h);
    }
  }
  const hiddenHosts = new Set([
    "textinputhost.exe",
    "shellexperiencehost.exe",
    "searchhost.exe",
    "startmenuexperiencehost.exe",
  ]);
  // Page Up through the arrows and Delete share scan codes with the keypad.
  // Without the extended flag, Num Lock makes Windows release Shift around them.
  const extended = new Set([33, 34, 35, 36, 37, 38, 39, 40, 46]);
  function key(code, down, unicode = false) {
    const b = Buffer.alloc(40);
    b.writeUInt32LE(1);
    b.writeUInt16LE(code, unicode ? 10 : 8);
    b.writeUInt32LE(
      (unicode ? 4 : extended.has(code) ? 1 : 0) | (down ? 0 : 2),
      12,
    );
    if (!send(1, b, 40)) throw Error("Windows blocked input to this window.");
  }
  return {
    active,
    focus,
    typing: () => windowsTyping(held),
    pressing: () => [1, 2, 4].some((button) => held(button) < 0),
    enterHeld: () => held(13) < 0,
    // The number Windows gives the main display, or null if that's unclear.
    // Chromium numbers the screens it captures in the same order.
    primaryScreen() {
      const main = [];
      for (let i = 0; i < 64; i++) {
        const info = Buffer.alloc(840); // DISPLAY_DEVICEW
        info.writeUInt32LE(info.length);
        if (!device(null, i, info, 0)) break;
        // Switched on (1) and main (4).
        if ((info.readUInt32LE(324) & 5) === 5) main.push(i);
      }
      return main.length === 1 ? main[0] : null;
    },
    // Did Windows agree to leave this window out of pictures of the screen?
    leftOut(handle) {
      const value = [0];
      return (
        !!affinity(ffi.decode(handle, "void *"), value) && value[0] === 0x11
      );
    },
    waitForApprovalRelease: (options) => waitForApprovalRelease(held, options),
    waitForEnterRelease: (options) => waitForEnterRelease(held, options),
    move: (p) => {
      if (!move(p.x, p.y)) throw Error("Windows could not move the pointer.");
    },
    // Keep the pointer on one spot for a moment. A click goes wherever it is
    // when the app gets to it, and a hand on the mouse would move that.
    pin({ x, y }) {
      const area = Buffer.alloc(16);
      [x, y, x + 1, y + 1].forEach((v, i) => area.writeInt32LE(v, i * 4));
      clip(area);
    },
    unpin: () => clip(null),
    // The click also carries its own position.
    click(p, button, count) {
      const flag = button === "right" ? 8 : 2;
      const area = [76, 77, 78, 79].map((index) => metric(index));
      const events = windowsClick(p, area, flag, count);
      const size = events.length / 40;
      if (send(size, events, 40) !== size)
        throw Error("Windows blocked input to this window.");
    },
    scroll: (dy) => mouse(2048, 0, 0, -dy >>> 0, 0),
    key: (code, down) => key(code, down),
    type(value) {
      for (let i = 0; i < value.length; i++)
        for (const down of [true, false]) key(value.charCodeAt(i), down, true);
    },
    captureScreen(bounds) {
      const x = bounds ? Math.round(bounds.x) : metric(76);
      const y = bounds ? Math.round(bounds.y) : metric(77);
      const width = Math.max(1, bounds ? Math.round(bounds.width) : metric(0));
      const height = Math.max(
        1,
        bounds ? Math.round(bounds.height) : metric(1),
      );
      const screenDC = getDC(null);
      if (!screenDC) throw Error("Opensky couldn’t see the screen.");
      const memDC = createDC(screenDC);
      const bitmapHandle = createBitmap(screenDC, width, height);
      const previous = selectObject(memDC, bitmapHandle);
      try {
        if (
          !bitBlt(
            memDC,
            0,
            0,
            width,
            height,
            screenDC,
            x,
            y,
            0x00cc0020 | 0x40000000,
          )
        )
          throw Error("Opensky couldn’t see the screen.");
        const bmi = Buffer.alloc(40);
        bmi.writeUInt32LE(40, 0);
        bmi.writeInt32LE(width, 4);
        bmi.writeInt32LE(-height, 8);
        bmi.writeUInt16LE(1, 12);
        bmi.writeUInt16LE(32, 14);
        const bitmap = Buffer.alloc(width * height * 4);
        if (!getDIBits(memDC, bitmapHandle, 0, height, bitmap, bmi, 0))
          throw Error("Opensky couldn’t see the screen.");
        return { width, height, bitmap };
      } finally {
        selectObject(memDC, previous);
        deleteObject(bitmapHandle);
        deleteDC(memDC);
        releaseDC(null, screenDC);
      }
    },
    listWindows() {
      const items = [];
      let hwnd = getTopWindow(null);
      for (let i = 0; i < 512 && hwnd; i++, hwnd = getWindow(hwnd, 2)) {
        if (!isWindowVisible(hwnd)) continue;
        const exStyle = getWindowLong(hwnd, -20);
        if (exStyle & 0x00000080) continue;
        const len = getWindowTextLength(hwnd);
        if (len <= 0) continue;
        const buf = Buffer.alloc((len + 1) * 2);
        const read = getWindowText(hwnd, buf, len + 1);
        const title = buf.toString("utf16le", 0, read * 2).trim();
        if (!title) continue;
        const pid = [0];
        getWindowPid(hwnd, pid);
        if (pid[0] === process.pid) continue;
        const proc = pid[0] ? processName(pid[0]) : "";
        if (hiddenHosts.has(proc.toLowerCase())) continue;
        const state = isIconic(hwnd)
          ? "minimized"
          : isZoomed(hwnd)
            ? "maximized"
            : "normal";
        items.push({ hwnd, pid: pid[0], proc, state, title });
      }
      return items;
    },
    controlWindow(op, query = "") {
      const all = this.listWindows();
      const q = String(query || "")
        .trim()
        .toLowerCase();
      let matches;
      if (!q && ["maximize", "minimize", "restore", "close"].includes(op)) {
        const fg = active();
        const found = all.find((w) => w.hwnd === fg) || all[0];
        matches = found ? [found] : [];
      } else if (!q || q === "all") {
        matches = op === "list" ? all : [];
      } else {
        matches = all.filter(
          (w) =>
            w.title.toLowerCase().includes(q) ||
            w.proc.toLowerCase().includes(q) ||
            w.proc.replace(/\.exe$/i, "").toLowerCase() === q ||
            String(w.pid) === q,
        );
      }
      if (op === "list") return { ok: true, windows: all };
      if (!matches.length)
        return {
          ok: false,
          matches: [],
          windows: all,
          message: `No open window matched "${query || "active"}".`,
        };
      const results = [];
      for (const w of matches) {
        let applied = false;
        if (op === "focus" || op === "restore") {
          if (w.state === "minimized" || op === "restore")
            showWindow(w.hwnd, 9);
          applied = !!focus(w.hwnd);
          if (!applied) showWindow(w.hwnd, 5);
          applied = true;
        } else if (op === "maximize") {
          if (w.state === "minimized") showWindow(w.hwnd, 9);
          showWindow(w.hwnd, 3);
          focus(w.hwnd);
          applied = true;
        } else if (op === "minimize") {
          applied = !!showWindow(w.hwnd, 6) || true;
        } else if (op === "close") {
          applied = !!postMessage(w.hwnd, 0x0010, 0, 0);
        }
        results.push({ pid: w.pid, proc: w.proc, title: w.title, applied });
      }
      return { ok: true, matches: results, windows: all };
    },
  };
}
const driver = mac ? quartz() : windows();
driver.press = (value) => {
  const chord = normalizeShortcut(value).split("+");
  const modifiers = {
    primary: 1 << 20,
    meta: 1 << 20,
    shift: 1 << 17,
    ctrl: 1 << 18,
    alt: 1 << 19,
  };
  if (
    chord.length > 5 ||
    chord.some(
      (k, i) =>
        !Object.hasOwn(keys, k) ||
        (i < chord.length - 1 && !Object.hasOwn(modifiers, k)),
    )
  )
    throw Error("Unsupported shortcut");
  let mask = 0;
  const held = [];
  try {
    for (const k of chord) {
      mask |= modifiers[k] || 0;
      driver.key(keys[k][mac ? 0 : 1], true, mask);
      held.unshift(k);
    }
  } finally {
    for (const k of held) {
      mask &= ~(modifiers[k] || 0);
      driver.key(keys[k][mac ? 0 : 1], false, mask);
    }
  }
};
module.exports = driver;
