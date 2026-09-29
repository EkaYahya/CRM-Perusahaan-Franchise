import fs from "node:fs/promises";
import path from "node:path";
import { NextResponse } from "next/server";
import { uploadContentType, uploadDirectory, validUploadName } from "@/lib/uploads";

export const runtime="nodejs";

export async function GET(_:Request,{params}:{params:Promise<{filename:string}>}){
  const {filename}=await params;
  if(!validUploadName(filename)) return NextResponse.json({error:"File tidak valid"},{status:404});
  try{
    const file=await fs.readFile(path.join(uploadDirectory(),filename));
    return new NextResponse(new Uint8Array(file),{headers:{
      "Content-Type":uploadContentType(filename),
      "Cache-Control":"public, max-age=31536000, immutable",
      "X-Content-Type-Options":"nosniff"
    }});
  }catch{
    return NextResponse.json({error:"File tidak ditemukan"},{status:404});
  }
}
