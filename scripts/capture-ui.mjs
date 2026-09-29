import { spawn } from "node:child_process";
import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";

const base = "http://localhost:3100";
const email = process.env.CAPTURE_EMAIL || "lead@demo.id";
const browserPath = "C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe";
const profile = await fs.mkdtemp(path.join(os.tmpdir(), "crm-ui-"));
const output = path.join(process.cwd(), ".artifacts");
await fs.mkdir(output, { recursive: true });

const login = await fetch(`${base}/api/auth/login`, {
  method: "POST",
  headers: { "content-type": "application/json" },
  body: JSON.stringify({ email, password: "Demo123!" })
});
if (!login.ok) throw new Error(`Login gagal: ${login.status}`);
const session = login.headers.get("set-cookie")?.match(/crm_session=([^;]+)/)?.[1];
if (!session) throw new Error("Cookie sesi tidak ditemukan");

const browser = spawn(browserPath, ["--headless=new", "--remote-debugging-port=9222", `--user-data-dir=${profile}`, "--no-first-run", "--no-default-browser-check", "about:blank"], { stdio: "ignore" });
const delay = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
let target;
for (let attempt = 0; attempt < 30; attempt++) {
  try {
    const list = await fetch("http://127.0.0.1:9222/json/list").then((response) => response.json());
    target = list.find((item) => item.type === "page");
    if (target) break;
  } catch {}
  await delay(150);
}
if (!target) throw new Error("Browser headless tidak siap");

const ws = new WebSocket(target.webSocketDebuggerUrl);
await new Promise((resolve, reject) => { ws.onopen = resolve; ws.onerror = reject; });
let id = 0;
const pending = new Map();
ws.onmessage = (event) => {
  const message = JSON.parse(event.data);
  if (message.id && pending.has(message.id)) {
    const { resolve, reject } = pending.get(message.id);
    pending.delete(message.id);
    if (message.error) reject(new Error(message.error.message));
    else resolve(message.result);
  }
};
function call(method, params = {}) {
  const callId = ++id;
  ws.send(JSON.stringify({ id: callId, method, params }));
  return new Promise((resolve, reject) => pending.set(callId, { resolve, reject }));
}

await call("Page.enable");
await call("Network.enable");
await call("Network.setCookie", { name: "crm_session", value: session, url: base, httpOnly: true, sameSite: "Lax" });

const captures = email.startsWith("admin") ? [
  ["ad-costs-desktop.png", "/ad-costs", 1440, 900, false],
  ["ad-costs-mobile.png", "/ad-costs", 390, 844, true],
  ["mobile-menu-admin.png", "/dashboard", 390, 844, true, "menu"],
  ["settings-logo-desktop.png", "/settings", 1440, 900, false]
] : [
  ["team-mobile.png", "/team", 390, 844, true],
  ["pipeline-desktop.png", "/pipeline", 1440, 900, false],
  ["pipeline-mobile.png", "/pipeline", 390, 844, true],
  ["reports-desktop.png", "/reports", 1440, 900, false]
];

for (const [name, route, width, height, mobile, action] of captures) {
  await call("Emulation.setDeviceMetricsOverride", { width, height, deviceScaleFactor: 1, mobile });
  await call("Page.navigate", { url: `${base}${route}` });
  await delay(900);
  if (action === "menu") {
    await call("Runtime.evaluate", { expression: "document.querySelector('.mobile-menu-trigger')?.click()" });
    await delay(250);
  }
  const screenshot = await call("Page.captureScreenshot", { format: "png", captureBeyondViewport: false, fromSurface: true });
  await fs.writeFile(path.join(output, name), Buffer.from(screenshot.data, "base64"));
}

ws.close();
browser.kill();
await new Promise((resolve) => browser.once("exit", resolve));
await fs.rm(profile, { recursive: true, force: true }).catch(() => {});
console.log(`Screenshot tersimpan di ${output}`);
