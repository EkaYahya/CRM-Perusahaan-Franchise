import Link from "next/link";
import { AlertTriangle, CheckCircle2, Clock3, Search, UserCheck, UsersRound } from "lucide-react";
import { requireUser } from "@/lib/auth";
import { getMeta, getTeamOverview } from "@/lib/data";
import { LeadTable } from "@/components/lead-table";

export default async function TeamPage({searchParams}:{searchParams:Promise<Record<string,string|undefined>>}){
  const [user,params,meta]=await Promise.all([requireUser(["LEAD_AE"]),searchParams,getMeta()]);
  const data=await getTeamOverview(user,params);
  const subordinateUsers=meta.users.filter((member)=>member.id===user.id||member.managerId===user.id);
  const totals={lead:data.leads.length,contacted:data.members.reduce((sum,item)=>sum+item.contacted,0),deals:data.members.reduce((sum,item)=>sum+item.deals,0),overdue:data.members.reduce((sum,item)=>sum+item.overdue,0)};
  return <>
    <div className="page-head"><div><div className="eyebrow">Monitoring tim</div><h1>Tim AE Saya</h1><p className="subtle">Pantau seluruh lead, progres, dan follow-up AE di bawah koordinasi Anda.</p></div></div>
    <section className="grid team-summary">
      <div className="stat-card"><div className="stat-top">Total lead<UsersRound size={17}/></div><div className="stat-value">{totals.lead}</div><div className="stat-note">di seluruh tim</div></div>
      <div className="stat-card"><div className="stat-top">Sudah dihubungi<UserCheck size={17}/></div><div className="stat-value">{totals.contacted}</div><div className="stat-note">memiliki progres</div></div>
      <div className="stat-card"><div className="stat-top">Deal<CheckCircle2 size={17}/></div><div className="stat-value">{totals.deals}</div><div className="stat-note">berhasil dikonversi</div></div>
      <div className="stat-card"><div className="stat-top">Terlambat<AlertTriangle size={17}/></div><div className="stat-value">{totals.overdue}</div><div className="stat-note">follow-up perlu tindakan</div></div>
    </section>
    <section className="grid member-progress-grid">{data.members.map((member)=><article className="card member-progress" key={member.id}><div className="member-progress-head"><div className="avatar">{member.name.split(" ").map(word=>word[0]).slice(0,2).join("")}</div><div><h2>{member.name}</h2><span className="subtle">{member.id===user.id?"Lead AE · lead pribadi":"Account Executive"}</span></div><strong>{member.conversion.toFixed(0)}%</strong></div><div className="progress-track"><span style={{width:`${member.conversion}%`}}/></div><div className="member-metrics"><span><strong>{member.total}</strong> Lead</span><span><strong>{member.interested}</strong> Tertarik+</span><span><strong>{member.deals}</strong> Deal</span><span className={member.overdue?"danger-text":""}><strong>{member.overdue}</strong> Terlambat</span></div><Link className="btn btn-secondary btn-sm" href={`/team?ae=${member.id}`}>Lihat lead</Link></article>)}</section>
    <section className="card" style={{marginTop:18}}><div className="card-head"><div><h2>Lead tim</h2><span className="subtle">Klik lead untuk melihat detail dan progres. Lead milik AE bersifat pantauan.</span></div><Clock3 size={18} color="#116a63"/></div><form className="filter-bar team-filter"><div className="search-field"><Search size={16}/><input className="input" name="q" defaultValue={params.q} placeholder="Cari nama, WhatsApp, kota..."/></div><select name="ae" defaultValue={params.ae||""}><option value="">Semua anggota</option>{subordinateUsers.map(member=><option value={member.id} key={member.id}>{member.name}</option>)}</select><select name="brand" defaultValue={params.brand||""}><option value="">Semua brand</option>{meta.brands.filter(brand=>brand.active).map(brand=><option value={brand.id} key={brand.id}>{brand.name}</option>)}</select><select name="status" defaultValue={params.status||""}><option value="">Semua status</option>{meta.statuses.filter(status=>status.active).map(status=><option value={status.id} key={status.id}>{status.name}</option>)}</select><button className="btn btn-secondary">Terapkan</button></form><LeadTable leads={data.leads}/></section>
  </>;
}
