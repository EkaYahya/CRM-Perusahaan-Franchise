"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { BarChart3, ContactRound, LayoutDashboard, LogOut, Plus, Settings, SlidersHorizontal, UserRound, UsersRound, WalletCards } from "lucide-react";
import Image from "next/image";
import type { AppSettings, Role, User } from "@/lib/types";
import { initials, roleLabel } from "@/lib/utils";

const nav = [
  { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { href: "/leads", label: "Daftar Lead", icon: ContactRound },
  { href: "/pipeline", label: "Pipeline", icon: SlidersHorizontal },
  { href: "/reports", label: "Laporan", icon: BarChart3, roles: ["ADMIN","MANAGEMENT","LEAD_AE"] as Role[] },
  { href: "/team", label: "Tim AE", icon: UsersRound, roles: ["LEAD_AE"] as Role[] },
  { href: "/ad-costs", label: "Biaya Iklan", icon: WalletCards, roles: ["ADMIN"] as Role[] },
  { href: "/settings", label: "Pengaturan", icon: Settings, roles: ["ADMIN"] as Role[] }
];

export function AppShell({ children, user, settings, demo }: { children: React.ReactNode; user: User; settings: AppSettings; demo: boolean }) {
  const pathname = usePathname();
  const allowed = nav.filter((item) => !item.roles || item.roles.includes(user.role));
  const active = (href: string) => pathname === href || pathname.startsWith(`${href}/`);
  return <div className="app-shell">
    <aside className="sidebar">
      <Link href="/dashboard" className="brand-lockup"><div className="brand-logo">{settings.logoUrl?<Image src={settings.logoUrl} alt="Logo website" width={40} height={40} unoptimized/>:"SM"}</div><div><strong>{settings.siteName}</strong><span>{settings.companyName}</span></div></Link>
      <nav className="nav-list">{allowed.map(({ href,label,icon:Icon }) => <Link key={href} href={href} className={`nav-link ${active(href)?"active":""}`}><Icon size={18}/>{label}</Link>)}</nav>
      <div className="sidebar-bottom">
        <div className="user-box"><div className="avatar">{initials(user.name)}</div><div><strong>{user.name}</strong><span>{roleLabel(user.role)}</span></div></div>
        <form action="/api/auth/logout" method="post"><button className="nav-link" style={{width:"100%",border:0,background:"transparent"}}><LogOut size={17}/>Keluar</button></form>
      </div>
    </aside>
    <main className="main-area">
      <header className="topbar"><div><div className="topbar-title">{settings.siteName}</div><div className="topbar-team">{settings.teamName}</div></div>{demo ? <span className="demo-badge">Mode demo · data sementara</span> : <span className="badge"><span className="badge-dot" style={{background:"#059669"}}/>MySQL terhubung</span>}</header>
      <div className="content">{children}</div>
    </main>
    <nav className={`mobile-nav ${["LEAD_AE","ADMIN"].includes(user.role)?"six":""}`}>
      <Link className={`mobile-link ${active("/dashboard")?"active":""}`} href="/dashboard"><LayoutDashboard size={20}/><span>Beranda</span></Link>
      <Link className={`mobile-link ${active("/leads")?"active":""}`} href="/leads"><UsersRound size={20}/><span>Lead</span></Link>
      {["ADMIN","AE","LEAD_AE"].includes(user.role)?<Link className="mobile-link primary" href="/leads?new=1"><span><Plus size={22}/></span><span>Tambah</span></Link>:<span aria-hidden="true"/>}
      <Link className={`mobile-link ${active("/pipeline")?"active":""}`} href="/pipeline"><SlidersHorizontal size={20}/><span>Pipeline</span></Link>
      {user.role==="ADMIN"&&<><Link className={`mobile-link ${active("/ad-costs")?"active":""}`} href="/ad-costs"><WalletCards size={20}/><span>Biaya</span></Link><Link className={`mobile-link ${active("/settings")?"active":""}`} href="/settings"><Settings size={20}/><span>Setting</span></Link></>}
      {user.role==="MANAGEMENT"&&<Link className={`mobile-link ${active("/reports")?"active":""}`} href="/reports"><BarChart3 size={20}/><span>Laporan</span></Link>}
      {user.role==="LEAD_AE"&&<><Link className={`mobile-link ${active("/reports")?"active":""}`} href="/reports"><BarChart3 size={20}/><span>Laporan</span></Link><Link className={`mobile-link ${active("/team")?"active":""}`} href="/team"><UsersRound size={20}/><span>Tim AE</span></Link></>}
      {user.role==="AE"&&<Link className={`mobile-link ${active("/leads")?"active":""}`} href="/leads"><UserRound size={20}/><span>Lead Saya</span></Link>}
    </nav>
  </div>;
}
