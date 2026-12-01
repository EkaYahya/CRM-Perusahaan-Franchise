import { NextResponse } from "next/server";
import { apiUser } from "@/lib/auth";
import { claimAuctionLead } from "@/lib/data";

export async function POST(_:Request,{params}:{params:Promise<{id:string}>}){
  try{
    const actor=await apiUser(["ADMIN","AE","LEAD_AE"]);
    const {id}=await params;
    const leadId=Number(id);
    if(!Number.isInteger(leadId)||leadId<1)throw new Error("Data lelang tidak valid");
    return NextResponse.json(await claimAuctionLead(leadId,actor));
  }catch(error){
    return NextResponse.json({error:error instanceof Error?error.message:"Gagal mengambil data lelang"},{status:400});
  }
}
