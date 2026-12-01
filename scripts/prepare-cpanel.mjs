import fs from "node:fs/promises";
import path from "node:path";
import { spawnSync } from "node:child_process";

const root=process.cwd();
const release=path.join(root,"DEPLOY-CPANEL-BARU");
const stage=path.join(release,"cpanel-package");
const standalone=path.join(root,".next","standalone");
const archive=path.join(release,"crm-smi-cpanel.tar.gz");

await fs.access(path.join(standalone,"server.js"));
await fs.mkdir(release,{recursive:true});
await fs.rm(stage,{recursive:true,force:true});
await fs.rm(archive,{force:true});
await fs.mkdir(stage,{recursive:true});

await fs.cp(standalone,stage,{
  recursive:true,
  filter(source){
    const relative=path.relative(standalone,source);
    const segments=relative.split(path.sep);
    return !segments.includes("node_modules")&&segments[0]!=="tmp";
  }
});
await fs.rm(path.join(stage,".next","static"),{recursive:true,force:true});
await fs.cp(path.join(root,".next","static"),path.join(stage,".next","static"),{recursive:true});
await fs.rm(path.join(stage,"public"),{recursive:true,force:true});
await fs.cp(path.join(root,"public"),path.join(stage,"public"),{
  recursive:true,
  filter(source){
    const relative=path.relative(path.join(root,"public"),source);
    return !relative.startsWith(`uploads${path.sep}`);
  }
});
await fs.mkdir(path.join(stage,"public","uploads"),{recursive:true});
await fs.cp(path.join(root,"database"),path.join(stage,"database"),{recursive:true});
await fs.mkdir(path.join(stage,"scripts"),{recursive:true});
await fs.copyFile(path.join(root,"scripts","init-db.mjs"),path.join(stage,"scripts","init-db.mjs"));
await fs.copyFile(path.join(root,"deploy","app.js"),path.join(stage,"app.js"));
await fs.copyFile(path.join(root,"deploy","package.cpanel.json"),path.join(stage,"package.json"));
await fs.copyFile(path.join(root,".env.cpanel.example"),path.join(stage,".env.example"));
await fs.copyFile(path.join(root,"deploy","CPANEL-MANUAL.md"),path.join(stage,"PETUNJUK-CPANEL.md"));

const lock=spawnSync("npm",["install","--package-lock-only","--ignore-scripts","--legacy-peer-deps","--no-audit","--no-fund"],{
  cwd:stage,
  shell:process.platform==="win32",
  stdio:"inherit"
});
if(lock.status!==0)throw new Error("Gagal membuat package-lock produksi");

const packed=spawnSync("tar",["-czf",archive,"-C",stage,"."],{stdio:"inherit"});
if(packed.status!==0)throw new Error("Gagal membuat arsip cPanel");
await fs.rm(stage,{recursive:true,force:true});
console.log(`Paket cPanel siap: ${archive}`);
