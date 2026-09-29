import { NextResponse } from "next/server";
import { getPool, isDemoMode } from "@/lib/db";

export const dynamic="force-dynamic";

export async function GET(){
  if(isDemoMode()) return NextResponse.json({status:"ok",mode:"local-demo"},{headers:{"Cache-Control":"no-store"}});
  try{
    await getPool().query("SELECT 1");
    return NextResponse.json({status:"ok",database:"connected"},{headers:{"Cache-Control":"no-store"}});
  }catch{
    return NextResponse.json({status:"error",database:"unavailable"},{status:503,headers:{"Cache-Control":"no-store"}});
  }
}
