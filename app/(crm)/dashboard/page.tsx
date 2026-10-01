import { CalendarClock, CheckCircle2, CircleDollarSign, PhoneCall, PhoneMissed, Target, UsersRound } from "lucide-react";
import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { getDashboard, getMeta } from "@/lib/data";
import { rupiah } from "@/lib/utils";
import { DashboardFilter } from "@/components/dashboard-filter";
import { LeadTable } from "@/components/lead-table";

export default async function Dashboard({ searchParams }: { searchParams: Promise<Record<string,string|undefined>> }) {
  const [user, params, meta] = await Promise.all([requireUser(),searchParams,getMeta()]);
  const data = await getDashboard(user,params);
  const leadLink=(attention?:string)=>{const query=new URLSearchParams();for(const key of ["brand","source","ae","from","to"] as const)if(params[key])query.set(key,params[key]!);if(attention)query.set("attention",attention);return `/leads${query.size?`?${query}`:""}`;};
  const stats = [
    ["Total Lead",data.total,"pada periode ini",UsersRound,leadLink()],
    ["Belum Dihubungi",data.uncontacted,"belum ada aktivitas",PhoneMissed,leadLink("uncontacted")],
    ["Follow-up",data.followupDue,"jatuh tempo hari ini",PhoneCall,leadLink("followup-due")],
    ["Meeting",data.meeting,"sampai tahap lanjut",CalendarClock,leadLink("meeting")],
    ["Deal",data.deals,`${data.conversion.toFixed(1)}% konversi`,CheckCircle2,leadLink("deal")],
    ["Nilai Deal",rupiah(data.dealValue),"nilai transaksi",CircleDollarSign,leadLink("deal")]
  ] as const;
  return <>
    <div className="page-head"><div><div className="eyebrow">Ringkasan performa</div><h1>Selamat bekerja, {user.name.split(" ")[0]}.</h1><p className="subtle">Pantau lead yang perlu perhatian dan progres tim hari ini.</p></div>{data.overdue>0&&<span className="badge" style={{color:"#b33a3a",background:"#fff0f0"}}><CalendarClock size={13}/>{data.overdue} follow-up terlambat</span>}</div>
    <DashboardFilter meta={meta} values={params}/>
    <section className="grid stats-grid">{stats.map(([label,value,note,Icon,href])=><Link className="stat-card stat-card-link" href={href} key={label}><div className="stat-top"><span>{label}</span><span className="stat-icon"><Icon size={17}/></span></div><div className="stat-value" style={label==="Nilai Deal"?{fontSize:20,marginTop:18}:{}}>{value}</div><div className="stat-note">{note}</div></Link>)}</section>
    <section className="grid dashboard-main">
      <div className="card"><div className="card-head"><div><h2>Funnel penjualan</h2><span className="subtle">Distribusi lead per tahap aktif</span></div><Target size={19} color="#116a63"/></div><div className="funnel">{data.funnel.map((item)=><div className="funnel-row" key={item.name} style={{borderColor:item.color}}><span>{item.name}</span><strong>{item.count}</strong></div>)}</div></div>
      <div className="card"><div className="card-head"><div><h2>Sumber lead</h2><span className="subtle">Kontribusi kanal akuisisi</span></div></div>{data.bySource.map(item=><div className="bar-row" key={item.name}><span>{item.name}</span><div className="bar-track"><div className="bar-fill" style={{width:`${data.total?item.count/data.total*100:0}%`}}/></div><strong>{item.count}</strong></div>)}</div>
    </section>
    <section className="card" style={{marginTop:18}}><div className="card-head"><div><h2>Lead terbaru</h2><span className="subtle">Lead paling baru yang masuk ke CRM</span></div><Link className="btn btn-secondary btn-sm" href="/leads">Lihat semua</Link></div><LeadTable leads={data.recentLeads} compact/></section>
  </>;
}
