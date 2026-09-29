"use client";
import { useState } from "react";
import { ArrowRight, LoaderCircle } from "lucide-react";
import { useRouter } from "next/navigation";

export function LoginForm({demo=false}:{demo?:boolean}) {
  const router = useRouter();
  const [loading,setLoading] = useState(false); const [error,setError] = useState("");
  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault(); setLoading(true); setError(""); const data = new FormData(e.currentTarget);
    const res = await fetch("/api/auth/login",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(Object.fromEntries(data))});
    const body = await res.json(); setLoading(false);
    if (!res.ok) return setError(body.error || "Gagal masuk");
    router.push("/dashboard"); router.refresh();
  }
  return <form onSubmit={submit}>
    <div className="field"><label>Email</label><input className="input" name="email" type="email" defaultValue={demo?"admin@demo.id":""} required autoComplete="email"/></div>
    <div className="field"><label>Kata sandi</label><input className="input" name="password" type="password" defaultValue={demo?"Demo123!":""} required autoComplete="current-password"/></div>
    {error && <div style={{color:"#b93636",fontSize:12}}>{error}</div>}
    <button className="btn btn-primary" disabled={loading}>{loading?<LoaderCircle className="spin" size={17}/>:<>Masuk <ArrowRight size={17}/></>}</button>
  </form>;
}
