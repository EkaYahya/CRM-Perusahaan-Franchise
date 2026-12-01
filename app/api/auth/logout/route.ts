import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { deleteSession } from "@/lib/data";
import { SESSION_COOKIE } from "@/lib/auth";
export async function POST(request: Request) { const jar=await cookies(); await deleteSession(jar.get(SESSION_COOKIE)?.value); const baseUrl=process.env.APP_URL?.trim()||request.url; const res=NextResponse.redirect(new URL("/login",baseUrl),303); res.cookies.delete(SESSION_COOKIE); res.cookies.delete("auction_reminder_seen"); return res; }
