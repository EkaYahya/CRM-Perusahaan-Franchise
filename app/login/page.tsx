import { CheckCircle2, LockKeyhole, ShieldCheck, Zap } from "lucide-react";
import { redirect } from "next/navigation";
import { currentUser } from "@/lib/auth";
import { getSettings } from "@/lib/data";
import { isDemoMode } from "@/lib/db";
import { LoginForm } from "@/components/login-form";
import Image from "next/image";

export const dynamic = "force-dynamic";

export default async function LoginPage() {
  if (await currentUser()) redirect("/dashboard");
  const demo=isDemoMode();
  const settings = await getSettings();
  return <main className="login-page">
    <section className="login-visual">
      <div className="brand-lockup" style={{padding:0}}><div className="brand-logo">{settings.logoUrl?<Image src={settings.logoUrl} alt="Logo website" width={40} height={40} unoptimized/>:"SM"}</div><div><strong>{settings.siteName}</strong><span>{settings.companyName}</span></div></div>
      <div><div className="eyebrow" style={{color:"#77c4ba"}}>Satu ruang kerja untuk semua lead</div><h1>Ubah setiap percakapan menjadi peluang.</h1><p>Pantau sumber lead, percepat tindak lanjut AE, dan ukur hasil setiap kampanye dari satu tempat.</p></div>
      <div className="login-points"><span><Zap size={15}/>Cepat</span><span><ShieldCheck size={15}/>Aman</span><span><CheckCircle2 size={15}/>Terukur</span></div>
    </section>
    <section className="login-panel"><div className="login-card"><LockKeyhole size={28} color="#116a63"/><h2>Selamat datang</h2><p className="subtle">Masuk menggunakan akun anggota tim Anda.</p><LoginForm demo={demo}/>{demo && <div className="demo-credentials"><strong>Akun demo</strong><br/>Admin: admin@demo.id<br/>AE: ae@demo.id<br/>Lead AE: lead@demo.id<br/>Manajemen: management@demo.id<br/>Kata sandi semua akun: <strong>Demo123!</strong></div>}</div></section>
  </main>;
}
