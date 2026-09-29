"use client";
import { useState } from "react";
import { LoaderCircle, Save } from "lucide-react";
import { useRouter } from "next/navigation";
import type { Lead, MetaData } from "@/lib/types";
import { ACTIVITY_TYPES } from "@/lib/utils";

export function LeadActions({ lead, meta, canAssign, readOnly }: { lead: Lead; meta: MetaData; canAssign: boolean; readOnly: boolean }) {
  const router=useRouter(); const [loading,setLoading]=useState(false); const [message,setMessage]=useState("");
  async function update(e:React.FormEvent<HTMLFormElement>){e.preventDefault();setLoading(true);setMessage("");const raw=Object.fromEntries(new FormData(e.currentTarget));const payload={statusId:Number(raw.statusId),potentialValue:raw.potentialValue?Number(raw.potentialValue):null,dealValue:raw.dealValue?Number(raw.dealValue):null,nextFollowup:raw.nextFollowup?new Date(String(raw.nextFollowup)).toISOString():null,lostReason:raw.lostReason,...(canAssign?{assignedTo:raw.assignedTo?Number(raw.assignedTo):null}:{})};const res=await fetch(`/api/leads/${lead.id}`,{method:"PATCH",headers:{"Content-Type":"application/json"},body:JSON.stringify(payload)});const body=await res.json();setLoading(false);setMessage(res.ok?"Perubahan disimpan":body.error||"Gagal menyimpan");if(res.ok)router.refresh();}
  async function activity(e:React.FormEvent<HTMLFormElement>){e.preventDefault();setLoading(true);setMessage("");const form=e.currentTarget,raw=Object.fromEntries(new FormData(form));const payload={...raw,nextFollowup:raw.nextFollowup?new Date(String(raw.nextFollowup)).toISOString():null};const res=await fetch(`/api/leads/${lead.id}/activities`,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(payload)});const body=await res.json();setLoading(false);setMessage(res.ok?"Aktivitas dicatat":body.error||"Gagal mencatat");if(res.ok){form.reset();router.refresh();}}
  if(readOnly)return <div className="card"><h2>Mode pantau</h2><div className="subtle">Progres lead ini dapat dilihat, tetapi hanya AE penanggung jawab yang dapat memperbaruinya.</div></div>;
  return <>
    <form className="card form-grid" onSubmit={update}><div className="card-head span-2"><div><h2>Kelola lead</h2><span className="subtle">Status, penanggung jawab, dan jadwal</span></div></div>
      {canAssign&&!lead.assignedTo&&<div className="assignment-alert span-2"><strong>Lead belum dibagikan</strong><span>Pilih AE di bawah, lalu tekan “Bagikan & simpan”.</span></div>}
      {canAssign&&<div className="field span-2"><label>AE penanggung jawab</label><select className={!lead.assignedTo?"assignment-select":""} name="assignedTo" defaultValue={lead.assignedTo||""}><option value="">Belum dibagikan</option>{meta.users.filter(u=>u.active&&["AE","LEAD_AE"].includes(u.role)).map(u=><option key={u.id} value={u.id}>{u.name}</option>)}</select><span className="field-help">Admin dapat membagikan atau memindahkan lead ke AE lain kapan saja.</span></div>}
      <div className="field span-2"><label>Status</label><select name="statusId" defaultValue={lead.statusId}>{meta.statuses.filter(s=>s.active).map(s=><option key={s.id} value={s.id}>{s.name}</option>)}</select></div>
      <div className="field span-2"><label>Follow-up berikutnya</label><input className="input" name="nextFollowup" type="datetime-local" defaultValue={lead.nextFollowup?lead.nextFollowup.slice(0,16):""}/></div>
      <div className="field"><label>Nilai potensi</label><input className="input" name="potentialValue" type="number" min="0" defaultValue={lead.potentialValue||""}/></div><div className="field"><label>Nilai deal</label><input className="input" name="dealValue" type="number" min="0" defaultValue={lead.dealValue||""}/></div>
      <div className="field span-2"><label>Alasan lost / tidak valid</label><textarea name="lostReason" defaultValue={lead.lostReason} style={{minHeight:70}}/></div>
      <button className="btn btn-primary span-2" disabled={loading}>{loading?<LoaderCircle size={16}/>:<Save size={16}/>} {canAssign&&!lead.assignedTo?"Bagikan & simpan":"Simpan perubahan"}</button>
    </form>
    <form className="card form-grid" style={{marginTop:18}} onSubmit={activity}><div className="card-head span-2"><div><h2>Catat aktivitas</h2><span className="subtle">WhatsApp tidak dicatat otomatis</span></div></div>
      <div className="field"><label>Jenis</label><select name="type">{ACTIVITY_TYPES.map(t=><option key={t}>{t}</option>)}</select></div><div className="field"><label>Waktu</label><input className="input" name="occurredAt" type="datetime-local"/></div>
      <div className="field span-2"><label>Hasil percakapan / catatan *</label><textarea name="note" required placeholder="Tuliskan hasil dan langkah berikutnya..."/></div><div className="field span-2"><label>Jadwal follow-up baru</label><input className="input" name="nextFollowup" type="datetime-local"/></div>
      <button className="btn btn-secondary span-2" disabled={loading}>Simpan aktivitas</button>{message&&<div className="span-2" style={{fontSize:11,color:message.includes("Gagal")?"#b93636":"#116a63"}}>{message}</div>}
    </form>
  </>;
}
