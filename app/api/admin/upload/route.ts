import crypto from "node:crypto";
import fs from "node:fs/promises";
import path from "node:path";
import { NextResponse } from "next/server";
import { apiUser } from "@/lib/auth";
import { saveSettings, updateAdminResource } from "@/lib/data";
import { uploadDirectory } from "@/lib/uploads";

export const runtime="nodejs";

function imageExtension(buffer:Buffer){
  if(buffer.length>=8&&buffer.subarray(0,8).equals(Buffer.from([0x89,0x50,0x4e,0x47,0x0d,0x0a,0x1a,0x0a])))return "png";
  if(buffer.length>=3&&buffer[0]===0xff&&buffer[1]===0xd8&&buffer[2]===0xff)return "jpg";
  if(buffer.length>=12&&buffer.toString("ascii",0,4)==="RIFF"&&buffer.toString("ascii",8,12)==="WEBP")return "webp";
  return null;
}

export async function POST(request:Request){
  try{
    const user=await apiUser(["ADMIN"]);const form=await request.formData();const file=form.get("file");const kind=String(form.get("kind")||"");
    if(!(file instanceof File))throw new Error("Pilih file gambar terlebih dahulu");
    if(file.size>2*1024*1024)throw new Error("Ukuran gambar maksimal 2 MB");
    const buffer=Buffer.from(await file.arrayBuffer());const extension=imageExtension(buffer);
    if(!extension)throw new Error("Format logo harus PNG, JPG, atau WebP");
    const folder=uploadDirectory();await fs.mkdir(folder,{recursive:true});
    const filename=`${kind==="site"?"site":"brand"}-${crypto.randomUUID()}.${extension}`;await fs.writeFile(path.join(folder,filename),buffer);
    const url=`/api/uploads/${filename}`;
    if(kind==="site")await saveSettings({logoUrl:url},user);
    else if(kind==="brand"){const brandId=Number(form.get("brandId"));if(!brandId)throw new Error("Brand tidak valid");await updateAdminResource("brand",brandId,{logoUrl:url},user);}
    else throw new Error("Jenis logo tidak dikenali");
    return NextResponse.json({url});
  }catch(error){return NextResponse.json({error:error instanceof Error?error.message:"Upload gagal"},{status:400});}
}
