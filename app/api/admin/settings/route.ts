import { NextResponse } from "next/server";import { apiUser } from "@/lib/auth";import { saveSettings } from "@/lib/data";
export async function POST(request:Request){try{const user=await apiUser(["ADMIN"]);return NextResponse.json(await saveSettings(await request.json(),user));}catch(error){return NextResponse.json({error:error instanceof Error?error.message:"Gagal menyimpan"},{status:400})}}
