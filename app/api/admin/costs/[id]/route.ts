import { NextResponse } from "next/server";
import { apiUser } from "@/lib/auth";
import { deleteCampaignCost } from "@/lib/data";

export async function DELETE(_:Request,{params}:{params:Promise<{id:string}>}){
  try{const user=await apiUser(["ADMIN"]);const {id}=await params;await deleteCampaignCost(Number(id),user);return NextResponse.json({ok:true});}
  catch(error){return NextResponse.json({error:error instanceof Error?error.message:"Gagal menghapus biaya"},{status:400});}
}
