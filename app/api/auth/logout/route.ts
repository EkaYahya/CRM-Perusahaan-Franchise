import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { deleteSession } from "@/lib/data";
import { SESSION_COOKIE } from "@/lib/auth";
export async function POST(request: Request) { const jar=await cookies(); await deleteSession(jar.get(SESSION_COOKIE)?.value); const res=NextResponse.redirect(new URL("/login",request.url),303); res.cookies.delete(SESSION_COOKIE); return res; }
