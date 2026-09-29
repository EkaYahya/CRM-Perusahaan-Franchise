"use client";
import { useState } from "react";
import { LoaderCircle, Plus, X } from "lucide-react";
import { useRouter, useSearchParams } from "next/navigation";
import type { MetaData } from "@/lib/types";
import { SOURCES } from "@/lib/utils";

export function NewLeadModal({ meta, canAssign = false }: { meta: MetaData; canAssign?: boolean }) {
  const router=useRouter(), params=useSearchParams();
  const [open,setOpen]=useState(false),[loading,setLoading]=useState(false),[message,setMessage]=useState("");
  const isOpen=open||params.get("new")==="1";
  function close(){setOpen(false);if(params.get("new"))router.replace("/leads")}
  async function submit(e:React.FormEvent<HTMLFormElement>){e.preventDefault();setLoading(true);setMessage("");const form=new FormData(e.currentTarget);const raw=Object.fromEntries(form);const payload={...raw,brandId:Number(raw.brandId),assignedTo:raw.assignedTo?Number(raw.assignedTo):null,budget:raw.budget?Number(raw.budget):null,potentialValue:raw.potentialValue?Number(raw.potentialValue):null};const res=await fetch("/api/leads",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(payload)});const body=await res.json();setLoading(false);if(!res.ok)return setMessage(body.error||"Gagal menyimpan");if(body.duplicate){setMessage("Kontak ini sudah tercatat untuk brand yang sama.");return;}close();router.push(`/leads/${body.lead.id}`);router.refresh();}
  return <><button className="btn btn-primary" onClick={()=>setOpen(true)}><Plus size={17}/>Tambah Lead</button>{isOpen&&<div className="modal-backdrop" onMouseDown={e=>{if(e.target===e.currentTarget)close()}}><div className="modal"><div className="modal-head"><div><h2>Tambah lead baru</h2><span className="subtle">Nomor WhatsApp akan dicek otomatis. {canAssign?"Pilih AE atau gunakan pembagian otomatis.":"Lead otomatis ditugaskan kepada Anda."}</span></div><button className="icon-btn" onClick={close}><X size={18}/></button></div><form className="form-grid" onSubmit={submit}>
    <div className="section-label">Informasi kontak</div>
    <div className="field"><label>Nama *</label><input className="input" name="name" required/></div><div className="field"><label>WhatsApp *</label><input className="input" name="whatsapp" placeholder="08xxxxxxxxxx" required/></div>
    <div className="field"><label>Kota</label><input className="input" name="city"/></div><div className="field"><label>Brand *</label><select name="brandId" required defaultValue=""><option value="" disabled>Pilih brand</option>{meta.brands.filter(b=>b.active).map(b=><option value={b.id} key={b.id}>{b.name}</option>)}</select></div>
    <div className="field"><label>Paket diminati</label><input className="input" name="packageInterest"/></div><div className="field"><label>Perkiraan budget</label><input className="input" name="budget" type="number" min="0" placeholder="Contoh: 150000000"/></div>
    <div className="field span-2"><label>Rencana lokasi usaha</label><input className="input" name="businessLocation"/></div><div className="field span-2"><label>Catatan kebutuhan</label><textarea name="needs"/></div>
    <div className="section-label">Akuisisi & penugasan</div>
    <div className="field"><label>Sumber *</label><select name="source" required>{SOURCES.map(s=><option key={s}>{s}</option>)}</select></div><div className="field"><label>Kampanye</label><select name="campaignId" defaultValue=""><option value="">Tanpa kampanye</option>{meta.campaigns.filter(c=>c.active).map(c=><option value={c.id} key={c.id}>{c.name}</option>)}</select></div>
    {canAssign&&<div className="field"><label>AE penanggung jawab</label><select name="assignedTo" defaultValue=""><option value="">Belum dibagikan / otomatis</option>{meta.users.filter(u=>u.active&&["AE","LEAD_AE"].includes(u.role)).map(u=><option value={u.id} key={u.id}>{u.name}</option>)}</select></div>}<div className={`field ${canAssign?"":"span-2"}`}><label>Nilai potensi</label><input className="input" name="potentialValue" type="number" min="0"/></div>
    {message&&<div className="span-2" style={{color:"#b93636",fontSize:12}}>{message}</div>}<div className="actions span-2" style={{justifyContent:"flex-end"}}><button type="button" className="btn btn-secondary" onClick={close}>Batal</button><button className="btn btn-primary" disabled={loading}>{loading?<LoaderCircle size={17}/>:"Simpan lead"}</button></div>
  </form></div></div>}</>;
}
