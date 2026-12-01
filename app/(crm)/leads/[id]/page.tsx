import Link from "next/link";
import { ArrowLeft, Building2, Gavel, MapPin, Phone, Tag } from "lucide-react";
import { notFound } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { getLeadDetail, getMeta } from "@/lib/data";
import { displayPhone, formatDate, initials, rupiah } from "@/lib/utils";
import { StatusBadge } from "@/components/status-badge";
import { LeadActions } from "@/components/lead-actions";
import { EditLeadModal } from "@/components/edit-lead-modal";
import { BrandMark } from "@/components/brand-mark";
import { LeadDetailWorkspace } from "@/components/lead-detail-workspace";
import { WhatsappTemplateButton } from "@/components/whatsapp-template-button";

export default async function LeadDetailPage({params,searchParams}:{params:Promise<{id:string}>;searchParams:Promise<Record<string,string|undefined>>}){
  const [user,{id},meta,query]=await Promise.all([requireUser(),params,getMeta(),searchParams]);
  const detail=await getLeadDetail(Number(id),user);if(!detail)notFound();
  const {lead,activities,history}=detail;
  const readOnly=user.role==="MANAGEMENT"||(user.role==="LEAD_AE"&&lead.assignedTo!==user.id);
  const contactInfo=[["Nomor WhatsApp",displayPhone(lead.whatsapp)],["Kota",lead.city||"—"],["Paket diminati",lead.packageInterest||"—"],["Perkiraan budget",rupiah(lead.budget)],["Rencana lokasi",lead.businessLocation||"—"],["Nilai potensi",rupiah(lead.potentialValue)]];
  const attribution=[["Kampanye",lead.campaignName],["Ad set",lead.adset],["Iklan",lead.adName],["UTM source",lead.utmSource],["UTM medium",lead.utmMedium],["UTM campaign",lead.utmCampaign],["Landing page",lead.landingPage],["Click ID",lead.clickId]].filter(([,value])=>value);
  const summary=<div className="lead-section-stack">
    <section className="card lead-overview-card"><div className="resource-list"><div className="resource-row"><div className="resource-main"><Building2 size={16}/><div><div className="info-label">Penanggung jawab</div><strong>{lead.assignedName}</strong></div></div></div><div className="resource-row"><div className="resource-main"><MapPin size={16}/><div><div className="info-label">Follow-up berikutnya</div><strong>{formatDate(lead.nextFollowup)}</strong></div></div></div><div className="resource-row"><div className="resource-main"><Tag size={16}/><div><div className="info-label">Sumber</div><strong>{lead.source}</strong></div></div></div></div></section>
    <section className="card"><div className="card-head"><div><h2>Detail mitra</h2><span className="subtle">Masuk {formatDate(lead.enteredAt)} dari {lead.source}</span></div></div><div className="info-grid">{contactInfo.map(([label,value])=><div key={label}><div className="info-label">{label}</div><div className="info-value">{value}</div></div>)}<div className="span-2"><div className="info-label">Catatan kebutuhan</div><div className="info-value">{lead.needs||"Belum ada catatan."}</div></div></div></section>
    {attribution.length>0&&<section className="card"><div className="card-head"><div><h2>Atribusi pemasaran</h2><span className="subtle">Data sumber yang tersedia</span></div></div><div className="info-grid">{attribution.map(([label,value])=><div key={label}><div className="info-label">{label}</div><div className="info-value break-anywhere">{value}</div></div>)}</div></section>}
  </div>;
  const update=<LeadActions lead={lead} meta={meta} canAssign={user.role==="ADMIN"} readOnly={readOnly}/>;
  const timeline=<section className="card"><div className="card-head"><div><h2>Riwayat aktivitas</h2><span className="subtle">Aktivitas AE dan perubahan status</span></div></div>{!activities.length&&!history.length?<div className="empty"><Phone size={28}/><div>Belum ada aktivitas.</div></div>:<div className="timeline">{[...activities.map((activity)=>({...activity,kind:"activity"})),...history.map((item)=>({...item,kind:"history",occurredAt:item.changedAt}))].sort((a,b)=>String(b.occurredAt).localeCompare(String(a.occurredAt))).map((item)=><div className="timeline-item" key={`${item.kind}-${item.id}`}><span className="timeline-dot"/>{item.kind==="activity"?<><strong>{"type" in item?item.type:"Aktivitas"}</strong><div className="timeline-note">{"note" in item?item.note:""}</div>{"nextFollowup" in item&&item.nextFollowup&&<div className="timeline-followup">Follow-up: {formatDate(item.nextFollowup)}</div>}</>:<><strong>Perubahan status</strong><div className="timeline-note">{"fromStatus" in item?`${item.fromStatus} → ${item.toStatus}`:""}</div></>}<div className="timeline-time">{"userName" in item?item.userName:""} · {formatDate(String(item.occurredAt))}</div></div>)}</div>}</section>;
  return <>
    {query.auction==="claimed"&&<div className="auction-claimed-banner"><Gavel size={18}/><div><strong>Data lelang berhasil diambil!</strong><span>Lead ini sekarang menjadi tanggung jawab Anda dan statusnya sudah kembali ke Baru. Silakan mulai follow-up.</span></div></div>}
    <div className="page-head lead-detail-head"><div><Link href="/leads" className="back-link"><ArrowLeft size={14}/>Kembali ke daftar</Link><div className="profile-head"><div className="avatar">{initials(lead.name)}</div><div><h1>{lead.name}</h1><div className="actions"><StatusBadge lead={lead}/><BrandMark name={lead.brandName} color={lead.brandColor} logoUrl={lead.brandLogoUrl}/></div></div></div></div><div className="actions">{user.role==="ADMIN"&&<EditLeadModal lead={lead} meta={meta}/>}<WhatsappTemplateButton phone={lead.whatsapp} leadName={lead.name} brandName={lead.brandName} aeName={lead.assignedName}/></div></div>
    <LeadDetailWorkspace summary={summary} update={update} history={timeline}/>
  </>;
}
