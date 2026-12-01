"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { BarChart3, ContactRound, Gavel, LayoutDashboard, LogOut, Menu, Plus, Settings, SlidersHorizontal, Sparkles, UsersRound, WalletCards, X } from "lucide-react";
import Image from "next/image";
import type { AppSettings, Role, User } from "@/lib/types";
import { initials, roleLabel } from "@/lib/utils";

const nav = [
  { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { href: "/leads", label: "Daftar Lead", icon: ContactRound },
  { href: "/auction", label: "Obral Data Lama", icon: Gavel },
  { href: "/pipeline", label: "Pipeline", icon: SlidersHorizontal },
  { href: "/reports", label: "Laporan", icon: BarChart3, roles: ["ADMIN","MANAGEMENT","LEAD_AE"] as Role[] },
  { href: "/team", label: "Tim AE", icon: UsersRound, roles: ["LEAD_AE"] as Role[] },
  { href: "/ad-costs", label: "Biaya Iklan", icon: WalletCards, roles: ["ADMIN"] as Role[] },
  { href: "/settings", label: "Pengaturan", icon: Settings, roles: ["ADMIN"] as Role[] }
];

type AuctionShellData={available:number;claimedToday:number;showReminder:boolean;reminderKey:string};

export function AppShell({ children, user, settings, demo, auction }: { children: React.ReactNode; user: User; settings: AppSettings; demo: boolean; auction:AuctionShellData }) {
  const pathname = usePathname();
  const [mobileMenuOpen,setMobileMenuOpen]=useState(false);
  const [auctionReminderOpen,setAuctionReminderOpen]=useState(auction.showReminder);
  const allowed = nav.filter((item) => !item.roles || item.roles.includes(user.role));
  const canCreate=["ADMIN","AE","LEAD_AE"].includes(user.role);
  const mobileExtras=allowed.filter((item)=>!["/dashboard","/leads","/pipeline"].includes(item.href)&&(canCreate||item.href!=="/reports"));
  const active = (href: string) => pathname === href || pathname.startsWith(`${href}/`);
  function dismissAuctionReminder(){document.cookie=`auction_reminder_seen=${encodeURIComponent(auction.reminderKey)}; Max-Age=86400; Path=/; SameSite=Lax`;setAuctionReminderOpen(false);}
  return <div className="app-shell">
    <aside className="sidebar">
      <Link href="/dashboard" className="brand-lockup"><div className="brand-logo">{settings.logoUrl?<Image src={settings.logoUrl} alt="Logo website" width={40} height={40} unoptimized/>:"SM"}</div><div><strong>{settings.siteName}</strong><span>{settings.companyName}</span></div></Link>
      <nav className="nav-list">{allowed.map(({ href,label,icon:Icon }) => <Link key={href} href={href} className={`nav-link ${active(href)?"active":""}`}><Icon size={18}/><span>{label}</span>{href==="/auction"&&auction.available>0&&<b className="nav-count">{auction.available}</b>}</Link>)}</nav>
      <div className="sidebar-bottom">
        <div className="user-box"><div className="avatar">{initials(user.name)}</div><div><strong>{user.name}</strong><span>{roleLabel(user.role)}</span></div></div>
        <form action="/api/auth/logout" method="post"><button className="nav-link" style={{width:"100%",border:0,background:"transparent"}}><LogOut size={17}/>Keluar</button></form>
      </div>
    </aside>
    <main className="main-area">
      <header className="topbar"><div><div className="topbar-title">{settings.siteName}</div><div className="topbar-team">{settings.teamName}</div></div>{demo ? <span className="demo-badge">Mode demo · data sementara</span> : <span className="badge"><span className="badge-dot" style={{background:"#059669"}}/>MySQL terhubung</span>}</header>
      <div className="content">{children}</div>
    </main>
    {mobileMenuOpen&&<><button className="mobile-menu-backdrop" aria-label="Tutup menu" onClick={()=>setMobileMenuOpen(false)}/><section className="mobile-menu-sheet" aria-label="Menu akun"><div className="mobile-menu-head"><div className="user-box"><div className="avatar">{initials(user.name)}</div><div><strong>{user.name}</strong><span>{roleLabel(user.role)}</span></div></div><button className="icon-btn" onClick={()=>setMobileMenuOpen(false)} aria-label="Tutup menu"><X size={18}/></button></div>{mobileExtras.length>0&&<div className="mobile-menu-grid">{mobileExtras.map(({href,label,icon:Icon})=><Link key={href} href={href} className={active(href)?"active":""} onClick={()=>setMobileMenuOpen(false)}><Icon size={18}/><span>{label}</span>{href==="/auction"&&auction.available>0&&<b className="nav-count">{auction.available}</b>}</Link>)}</div>}<form action="/api/auth/logout" method="post"><button className="mobile-logout"><LogOut size={18}/><span>Keluar dari akun</span></button></form></section></>}
    {auctionReminderOpen&&<aside className="auction-reminder" role="dialog" aria-label="Pengingat obral data lama"><button className="auction-reminder-close" type="button" onClick={dismissAuctionReminder} aria-label="Tutup pengingat"><X size={16}/></button><div className="auction-reminder-icon"><Gavel size={23}/><Sparkles size={13}/></div><div><div className="auction-reminder-kicker">Panggilan obral data lama</div><h2>UDAH JAGO BOS, GA AMBIL DATA LAMA?</h2><p>Masih ada <b>{auction.available} data lama</b> yang menunggu jagoan baru. Hari ini Anda belum ambil satu pun.</p><div className="actions"><Link href="/auction" className="btn btn-auction" onClick={dismissAuctionReminder}><Gavel size={15}/>Gas lihat data lama</Link><button className="btn btn-reminder-later" type="button" onClick={dismissAuctionReminder}>Nanti dulu, Bos</button></div></div></aside>}
    <nav className="mobile-nav">
      <Link className={`mobile-link ${active("/dashboard")?"active":""}`} href="/dashboard"><LayoutDashboard size={20}/><span>Beranda</span></Link>
      <Link className={`mobile-link ${active("/leads")?"active":""}`} href="/leads"><UsersRound size={20}/><span>Lead</span></Link>
      {canCreate?<Link className="mobile-link primary" href="/leads?new=1"><span><Plus size={22}/></span><span>Tambah</span></Link>:<Link className={`mobile-link ${active("/reports")?"active":""}`} href="/reports"><BarChart3 size={20}/><span>Laporan</span></Link>}
      <Link className={`mobile-link ${active("/pipeline")?"active":""}`} href="/pipeline"><SlidersHorizontal size={20}/><span>Pipeline</span></Link>
      <button type="button" className={`mobile-link mobile-menu-trigger ${mobileMenuOpen?"active":""}`} onClick={()=>setMobileMenuOpen((open)=>!open)} aria-expanded={mobileMenuOpen}><Menu size={20}/><span>Menu</span></button>
    </nav>
  </div>;
}
