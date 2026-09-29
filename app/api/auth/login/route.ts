import { NextResponse } from "next/server";
import { z } from "zod";
import { SESSION_COOKIE } from "@/lib/auth";
import { authenticateUser, createSession } from "@/lib/data";

const schema = z.object({ email: z.email(), password: z.string().min(6) });
export async function POST(request: Request) {
  try {
    const input = schema.parse(await request.json());
    const user = await authenticateUser(input.email,input.password);
    if (!user) return NextResponse.json({error:"Email atau kata sandi tidak sesuai"},{status:401});
    const session = await createSession(user.id);
    const response = NextResponse.json({user});
    response.cookies.set(SESSION_COOKIE,session.token,{httpOnly:true,sameSite:"lax",secure:process.env.NODE_ENV==="production"||new URL(request.url).protocol==="https:",expires:new Date(session.expiresAt),path:"/"});
    return response;
  } catch { return NextResponse.json({error:"Data login tidak valid"},{status:400}); }
}
