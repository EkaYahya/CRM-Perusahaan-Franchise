"use client";

import { useState } from "react";
import { LoaderCircle, Save } from "lucide-react";
import { useRouter } from "next/navigation";
import type { Lead, MetaData } from "@/lib/types";
import { ACTIVITY_TYPES } from "@/lib/utils";
import { CurrencyInput } from "@/components/currency-input";

function localDateTime(value?:string|null){
  const date=value?new Date(value):new Date();
  const offset=date.getTimezoneOffset()*60_000;
  return new Date(date.getTime()-offset).toISOString().slice(0,16);
}

export function LeadActions({lead,meta,canAssign,readOnly}:{lead:Lead;meta:MetaData;canAssign:boolean;readOnly:boolean}){
  const router=useRouter();
  const [loading,setLoading]=useState(false),[message,setMessage]=useState(""),[statusId,setStatusId]=useState(lead.statusId),[assignedTo,setAssignedTo]=useState(lead.assignedTo?String(lead.assignedTo):"");
  const status=meta.statuses.find((item)=>item.id===statusId);
  const terminal=status&&["deal","lost","tidak-valid"].includes(status.slug);
  const lost=status&&["lost","tidak-valid"].includes(status.slug);
  async function submit(event:React.FormEvent<HTMLFormElement>){
    event.preventDefault();setLoading(true);setMessage("");
    const raw=Object.fromEntries(new FormData(event.currentTarget));
    const payload={statusId:Number(raw.statusId),potentialValue:raw.potentialValue?Number(raw.potentialValue):null,dealValue:raw.dealValue?Number(raw.dealValue):null,lostReason:String(raw.lostReason||""),type:raw.type,note:raw.note,occurredAt:raw.occurredAt?new Date(String(raw.occurredAt)).toISOString():undefined,nextFollowup:terminal?null:(raw.nextFollowup?new Date(String(raw.nextFollowup)).toISOString():null),...(canAssign?{assignedTo:raw.assignedTo?Number(raw.assignedTo):null}:{})};
    try{
      const res=await fetch(`/api/leads/${lead.id}/report`,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(payload)}),body=await res.json();
      setMessage(res.ok?"Update dan aktivitas berhasil disimpan.":body.error||"Gagal menyimpan laporan");
      if(res.ok)router.refresh();
    }catch{setMessage("Tidak dapat terhubung ke server.");}finally{setLoading(false);}
  }
  async function saveAssignment(){
    setLoading(true);setMessage("");
    try{
      const res=await fetch(`/api/leads/${lead.id}`,{method:"PATCH",headers:{"Content-Type":"application/json"},body:JSON.stringify({assignedTo:assignedTo?Number(assignedTo):null})}),body=await res.json();
      setMessage(res.ok?"Pembagian lead berhasil disimpan.":body.error||"Gagal menyimpan pembagian");
      if(res.ok)router.refresh();
    }catch{setMessage("Tidak dapat terhubung ke server.");}finally{setLoading(false);}
  }
  if(readOnly)return <div className="card"><h2>Mode pantau</h2><div className="subtle">Progres lead ini dapat dilihat, tetapi hanya AE penanggung jawab yang dapat memperbaruinya.</div></div>;
  return <form className="card form-grid lead-report-form" onSubmit={submit}>
    <div className="card-head span-2"><div><h2>Update lead & aktivitas</h2><span className="subtle">Satu kali simpan untuk status, hasil komunikasi, dan follow-up berikutnya.</span></div></div>
    {canAssign&&!lead.assignedTo&&<div className="assignment-alert span-2"><strong>Lead belum dibagikan</strong><span>Pilih AE penanggung jawab sebelum menyimpan laporan.</span></div>}
    {canAssign&&<div className="field span-2"><label>AE penanggung jawab</label><div className="assignment-control"><select className={!lead.assignedTo?"assignment-select":""} name="assignedTo" value={assignedTo} onChange={(event)=>setAssignedTo(event.target.value)}><option value="">Belum dibagikan</option>{meta.users.filter((user)=>user.active&&["AE","LEAD_AE"].includes(user.role)).map((user)=><option key={user.id} value={user.id}>{user.name}</option>)}</select><button className="btn btn-secondary" type="button" onClick={saveAssignment} disabled={loading}>Simpan pembagian</button></div><span className="field-help">Pembagian saja tidak dihitung sebagai aktivitas menghubungi mitra.</span></div>}
    <div className="field span-2"><label>Status setelah aktivitas</label><select name="statusId" value={statusId} onChange={(event)=>setStatusId(Number(event.target.value))}>{meta.statuses.filter((item)=>item.active).map((item)=><option key={item.id} value={item.id}>{item.name}</option>)}</select></div>
    <div className="field"><label>Jenis aktivitas</label><select name="type">{ACTIVITY_TYPES.map((type)=><option key={type}>{type}</option>)}</select></div>
    <div className="field"><label>Waktu aktivitas</label><input className="input" name="occurredAt" type="datetime-local" defaultValue={localDateTime()}/></div>
    <div className="field span-2"><label>Hasil percakapan / catatan *</label><textarea name="note" required placeholder="Tuliskan respons mitra dan langkah berikutnya..."/></div>
    {!terminal&&<div className="field span-2 followup-field"><label>Follow-up berikutnya *</label><input className="input" name="nextFollowup" type="datetime-local" defaultValue={lead.nextFollowup?localDateTime(lead.nextFollowup):""} required/><span className="field-help">Jadwal ini menjadi dasar laporan follow-up di dashboard.</span></div>}
    <div className="field"><label>Nilai potensi</label><CurrencyInput name="potentialValue" defaultValue={lead.potentialValue}/></div>
    <div className="field"><label>Nilai deal</label><CurrencyInput name="dealValue" defaultValue={lead.dealValue}/></div>
    {lost&&<div className="field span-2"><label>Alasan {status?.name.toLowerCase()}</label><textarea name="lostReason" defaultValue={lead.lostReason} required placeholder="Jelaskan alasan agar dapat dievaluasi."/></div>}
    <button className="btn btn-primary span-2 lead-report-submit" disabled={loading}>{loading?<LoaderCircle className="spin" size={16}/>:<Save size={16}/>}Simpan update & aktivitas</button>
    {message&&<div className={`span-2 ${message.includes("berhasil")?"form-success":"form-error"}`}>{message}</div>}
  </form>;
}
