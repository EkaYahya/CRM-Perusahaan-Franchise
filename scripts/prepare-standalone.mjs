import fs from "node:fs/promises";
import path from "node:path";

const root=process.cwd();
const standalone=path.join(root,".next","standalone");

await fs.access(path.join(standalone,"server.js"));
await fs.rm(path.join(standalone,".next","static"),{recursive:true,force:true});
await fs.cp(path.join(root,".next","static"),path.join(standalone,".next","static"),{recursive:true});
await fs.rm(path.join(standalone,"public"),{recursive:true,force:true});
await fs.cp(path.join(root,"public"),path.join(standalone,"public"),{
  recursive:true,
  filter(source){
    const relative=path.relative(path.join(root,"public"),source);
    return !relative.startsWith(`uploads${path.sep}`);
  }
});
await fs.mkdir(path.join(standalone,"public","uploads"),{recursive:true});
await fs.cp(path.join(root,"deploy"),path.join(standalone,"deploy"),{recursive:true});
await fs.cp(path.join(root,"database"),path.join(standalone,"database"),{recursive:true});
await fs.mkdir(path.join(standalone,"scripts"),{recursive:true});
await fs.copyFile(path.join(root,"scripts","init-db.mjs"),path.join(standalone,"scripts","init-db.mjs"));
await fs.copyFile(path.join(root,".env.production.example"),path.join(standalone,".env.production.example"));
await fs.copyFile(path.join(root,".env.cpanel.example"),path.join(standalone,".env.cpanel.example"));
await fs.copyFile(path.join(root,"package-lock.json"),path.join(standalone,"package-lock.json"));
await fs.copyFile(path.join(root,"README.md"),path.join(standalone,"README.md"));
console.log(`Paket deploy siap di ${standalone}`);
