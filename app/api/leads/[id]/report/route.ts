import { NextResponse } from "next/server";
import { z } from "zod";
import { apiUser } from "@/lib/auth";
import { saveLeadReport } from "@/lib/data";

const schema=z.object({
  statusId:z.coerce.number().positive(),
  assignedTo:z.coerce.number().positive().nullable().optional(),
  potentialValue:z.coerce.number().nonnegative().nullable().optional(),
  dealValue:z.coerce.number().nonnegative().nullable().optional(),
  lostReason:z.string().max(2000).optional(),
  type:z.enum(["WhatsApp","Telepon","Meeting","Penawaran","Catatan"]),
  note:z.string().trim().min(2),
  occurredAt:z.string().optional(),
  nextFollowup:z.string().nullable().optional()
});

export async function POST(request:Request,{params}:{params:Promise<{id:string}>}){
  try{
    const user=await apiUser(["ADMIN","AE","LEAD_AE"]);
    const {id}=await params;
    const input=schema.parse(await request.json());
    return NextResponse.json(await saveLeadReport(Number(id),input,user),{status:201});
  }catch(error){return NextResponse.json({error:error instanceof Error?error.message:"Data tidak valid"},{status:400});}
}
