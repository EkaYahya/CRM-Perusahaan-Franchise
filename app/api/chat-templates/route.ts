import { NextResponse } from "next/server";
import { z } from "zod";
import { apiUser } from "@/lib/auth";
import { createChatTemplate, deleteChatTemplate, getChatTemplates } from "@/lib/data";

const templateSchema=z.object({name:z.string().trim().min(2).max(100),category:z.string().trim().min(2).max(60),body:z.string().trim().min(2).max(4000)});

export async function GET(){
  try{return NextResponse.json(await getChatTemplates(await apiUser()));}
  catch{return NextResponse.json({error:"Tidak diizinkan"},{status:401});}
}

export async function POST(request:Request){
  try{return NextResponse.json(await createChatTemplate(templateSchema.parse(await request.json()),await apiUser(["ADMIN","AE","LEAD_AE"])),{status:201});}
  catch(error){return NextResponse.json({error:error instanceof Error?error.message:"Data tidak valid"},{status:400});}
}

export async function DELETE(request:Request){
  try{
    const user=await apiUser(["ADMIN","AE","LEAD_AE"]);
    const id=z.coerce.number().positive().parse(new URL(request.url).searchParams.get("id"));
    await deleteChatTemplate(id,user);
    return NextResponse.json({ok:true});
  }catch(error){return NextResponse.json({error:error instanceof Error?error.message:"Data tidak valid"},{status:400});}
}
