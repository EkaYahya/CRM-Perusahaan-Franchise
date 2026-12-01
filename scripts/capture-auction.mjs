import { spawn } from "node:child_process";
import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";

const base="http://localhost:3100",browserPath="C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe";
const profile=await fs.mkdtemp(path.join(os.tmpdir(),"crm-auction-")),output=path.join(process.cwd(),".artifacts","auction");
await fs.mkdir(output,{recursive:true});
const login=await fetch(`${base}/api/auth/login`,{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify({email:"ae@demo.id",password:"Demo123!"})});
const session=login.headers.get("set-cookie")?.match(/crm_session=([^;]+)/)?.[1];if(!session)throw new Error("Login AE gagal");
const browser=spawn(browserPath,["--headless=new","--remote-debugging-port=9225",`--user-data-dir=${profile}`,"--no-first-run","about:blank"],{stdio:"ignore"});
const delay=(ms)=>new Promise((resolve)=>setTimeout(resolve,ms));let target;
for(let i=0;i<40;i++){try{target=(await fetch("http://127.0.0.1:9225/json/list").then((response)=>response.json())).find((item)=>item.type==="page");if(target)break;}catch{}await delay(150);}
if(!target)throw new Error("Browser headless tidak siap");
const ws=new WebSocket(target.webSocketDebuggerUrl);await new Promise((resolve,reject)=>{ws.onopen=resolve;ws.onerror=reject;});let id=0;const pending=new Map();
ws.onmessage=(event)=>{const message=JSON.parse(event.data);if(message.id&&pending.has(message.id)){const item=pending.get(message.id);pending.delete(message.id);if(message.error)item.reject(new Error(message.error.message));else item.resolve(message.result);}};
const call=(method,params={})=>{const callId=++id;ws.send(JSON.stringify({id:callId,method,params}));return new Promise((resolve,reject)=>pending.set(callId,{resolve,reject}));};
await call("Page.enable");await call("Network.enable");await call("Network.setCookie",{name:"crm_session",value:session,url:base,httpOnly:true,sameSite:"Lax"});
async function navigate(route,width,height){await call("Emulation.setDeviceMetricsOverride",{width,height,deviceScaleFactor:1,mobile:width<821});await call("Page.navigate",{url:`${base}${route}`});await delay(1200);}
async function screenshot(name){const shot=await call("Page.captureScreenshot",{format:"png",captureBeyondViewport:false,fromSurface:true});await fs.writeFile(path.join(output,name),Buffer.from(shot.data,"base64"));}
async function evaluate(expression){return (await call("Runtime.evaluate",{expression,returnByValue:true,awaitPromise:true})).result.value;}
await navigate("/dashboard",1440,900);await screenshot("auction-reminder-desktop.png");
await evaluate("document.querySelector('.auction-reminder-close')?.click()");await delay(250);
await navigate("/auction",1440,900);await screenshot("auction-desktop.png");
await navigate("/auction",390,844);await screenshot("auction-mobile.png");
const before=await evaluate("document.querySelectorAll('.auction-card').length");
await evaluate("document.querySelector('.auction-card .btn-auction')?.click()");await delay(250);await screenshot("auction-confirm-mobile.png");
await evaluate("document.querySelector('.auction-confirm .btn-auction')?.click()");
let claimState;
for(let attempt=0;attempt<80;attempt++){
  claimState=await evaluate("({href:location.href,claimed:!!document.querySelector('.auction-claimed-banner'),cards:document.querySelectorAll('.auction-card').length})");
  if(claimState.claimed)break;
  await delay(250);
}
const after=claimState?.cards??before;await screenshot("auction-claimed-mobile.png");
if(!claimState?.claimed)throw new Error(`Klaim UI gagal: ${JSON.stringify(claimState)}`);
ws.close();browser.kill();await new Promise((resolve)=>browser.once("exit",resolve));await fs.rm(profile,{recursive:true,force:true}).catch(()=>{});
console.log(`QA obral data lama berhasil. Kartu sebelum: ${before}, sesudah: ${after}. Screenshot: ${output}`);
