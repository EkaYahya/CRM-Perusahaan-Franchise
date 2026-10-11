import { spawn } from "node:child_process";
import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { pathToFileURL } from "node:url";

const base = "http://localhost:3100";
const browserPath = "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe";
const profile = await fs.mkdtemp(path.join(os.tmpdir(), "crm-ae-manual-"));
const output = path.join(process.cwd(), ".artifacts", "manual-ae");
await fs.mkdir(output, { recursive: true });

const login = await fetch(`${base}/api/auth/login`, {
  method: "POST",
  headers: { "content-type": "application/json" },
  body: JSON.stringify({ email: "ae@demo.id", password: "Demo123!" })
});
if (!login.ok) throw new Error(`Login AE gagal: ${login.status}`);
const session = login.headers.get("set-cookie")?.match(/crm_session=([^;]+)/)?.[1];
if (!session) throw new Error("Cookie sesi AE tidak ditemukan");

const browser = spawn(browserPath, [
  "--headless=new",
  "--remote-debugging-port=9224",
  `--user-data-dir=${profile}`,
  "--no-first-run",
  "--no-default-browser-check",
  "about:blank"
], { stdio: "ignore" });
const delay = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
let target;
for (let attempt = 0; attempt < 40; attempt++) {
  try {
    const list = await fetch("http://127.0.0.1:9224/json/list").then((response) => response.json());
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

const captures = [
  ["ae-dashboard.png", "/dashboard", 1440, 900, false],
  ["ae-leads.png", "/leads", 1440, 900, false],
  ["ae-leads-mobile.png", "/leads", 390, 844, true],
  ["ae-add-lead-mobile.png", "/leads?new=1", 390, 844, true],
  ["ae-lead-detail.png", "/leads/1", 1440, 1000, false],
  ["ae-lead-detail-mobile.png", "/leads/1", 390, 844, true],
  ["ae-lead-update-mobile.png", "/leads/1", 390, 844, true, "update"],
  ["ae-whatsapp-template-mobile.png", "/leads/1", 390, 844, true, "whatsapp"],
  ["ae-pipeline.png", "/pipeline", 1440, 900, false],
  ["ae-mobile-menu.png", "/dashboard", 390, 844, true, "menu"]
];

for (const [name, route, width, height, mobile, action] of captures) {
  await call("Emulation.setDeviceMetricsOverride", { width, height, deviceScaleFactor: 1, mobile });
  await call("Page.navigate", { url: `${base}${route}` });
  await delay(850);
  if (action === "menu") {
    await call("Runtime.evaluate", { expression: "document.querySelector('.mobile-menu-trigger')?.click()" });
    await delay(250);
  }
  if (action === "update") {
    await call("Runtime.evaluate", { expression: "document.querySelectorAll('.lead-mobile-tabs button')[1]?.click()" });
    await delay(250);
  }
  if (action === "whatsapp") {
    await call("Runtime.evaluate", { expression: "document.querySelector('.lead-detail-head button')?.click()" });
    await delay(1600);
    await call("Runtime.evaluate", { expression: "document.querySelector('.template-option button')?.click()" });
    await delay(200);
  }
  const screenshot = await call("Page.captureScreenshot", { format: "png", captureBeyondViewport: false, fromSurface: true });
  await fs.writeFile(path.join(output, name), Buffer.from(screenshot.data, "base64"));
}

await call("Emulation.clearDeviceMetricsOverride");
const manualPath = path.join(process.cwd(), "docs", "Manual-Book-CRM-Khusus-AE.html");
await call("Page.navigate", { url: pathToFileURL(manualPath).href });
await delay(1600);
const pdf = await call("Page.printToPDF", { printBackground: true, preferCSSPageSize: true });
await fs.writeFile(path.join(process.cwd(), "docs", "Manual-Book-CRM-Khusus-AE-20261011.pdf"), Buffer.from(pdf.data, "base64"));

ws.close();
browser.kill();
await new Promise((resolve) => browser.once("exit", resolve));
await fs.rm(profile, { recursive: true, force: true }).catch(() => {});
console.log(`Screenshot AE tersimpan di ${output}. PDF manual versi terbaru berhasil dibuat.`);
