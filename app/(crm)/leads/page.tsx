import Link from "next/link";
import { Download, Search, Upload, X } from "lucide-react";
import { requireUser } from "@/lib/auth";
import { getMeta, listLeads } from "@/lib/data";
import { SOURCES } from "@/lib/utils";
import { LeadTable } from "@/components/lead-table";
import { NewLeadModal } from "@/components/new-lead-modal";

export default async function LeadsPage({ searchParams }: { searchParams: Promise<Record<string,string|undefined>> }) {
  const [user,params,meta]=await Promise.all([requireUser(),searchParams,getMeta()]);
  const leads=await listLeads(user,params);
  const attentionLabels:Record<string,string>={uncontacted:"Belum dihubungi — belum memiliki catatan aktivitas", "followup-due":"Follow-up jatuh tempo sampai hari ini",meeting:"Lead pada tahap meeting dan sesudahnya",deal:"Lead berstatus deal"};
  const clearParams=new URLSearchParams(Object.entries(params).filter(([key,value])=>key!=="attention"&&value) as [string,string][]);
  return <><div className="page-head"><div><div className="eyebrow">Database lead</div><h1>{user.role==="AE"?"Lead Saya":user.role==="LEAD_AE"?"Lead Tim Saya":"Semua Lead"}</h1><p className="subtle">Cari, filter, bagikan, dan tindak lanjuti peluang kemitraan.</p></div><div className="actions">{user.role==="ADMIN"&&<a className="btn btn-secondary" href="/import"><Upload size={16}/><span>Impor</span></a>}<a className="btn btn-secondary" href={`/api/export/leads?${new URLSearchParams(Object.entries(params).filter(([,v])=>v) as [string,string][]).toString()}`}><Download size={16}/><span>CSV</span></a>{["ADMIN","AE","LEAD_AE"].includes(user.role)&&<NewLeadModal meta={meta} canAssign={user.role==="ADMIN"}/>}</div></div>
  {params.attention&&attentionLabels[params.attention]&&<div className="active-filter"><span><strong>Filter dashboard:</strong> {attentionLabels[params.attention]}</span><Link href={`/leads${clearParams.size?`?${clearParams}`:""}`}><X size={14}/>Hapus filter</Link></div>}
  <form className="filter-bar">{params.attention&&<input type="hidden" name="attention" value={params.attention}/>}<div style={{position:"relative"}}><Search size={16} style={{position:"absolute",left:12,top:13,color:"#7b8b8f"}}/><input className="input" name="q" defaultValue={params.q} placeholder="Cari nama, WhatsApp, kota..." style={{paddingLeft:38}}/></div><select name="brand" defaultValue={params.brand||""}><option value="">Semua brand</option>{meta.brands.map(b=><option value={b.id} key={b.id}>{b.name}</option>)}</select><select name="source" defaultValue={params.source||""}><option value="">Semua sumber</option>{SOURCES.map(s=><option key={s}>{s}</option>)}</select><select name="status" defaultValue={params.status||""}><option value="">Semua status</option>{meta.statuses.map(s=><option value={s.id} key={s.id}>{s.name}</option>)}</select>{["ADMIN","MANAGEMENT","LEAD_AE"].includes(user.role)&&<select name="ae" defaultValue={params.ae||""}><option value="">Semua AE</option>{meta.users.filter(member=>["AE","LEAD_AE"].includes(member.role)&&(user.role!=="LEAD_AE"||member.id===user.id||member.managerId===user.id)).map(member=><option value={member.id} key={member.id}>{member.name}</option>)}</select>}<button className="btn btn-secondary">Terapkan</button></form>
  <section className="card"><div className="card-head"><div><h2>{leads.length} lead ditemukan</h2><span className="subtle">Urut berdasarkan lead terbaru</span></div></div><LeadTable leads={leads}/></section></>;
}
