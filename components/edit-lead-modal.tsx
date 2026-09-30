"use client";

import { useState } from "react";
import { LoaderCircle, Pencil, Save, X } from "lucide-react";
import { useRouter } from "next/navigation";
import type { Lead, MetaData } from "@/lib/types";
import { SOURCES } from "@/lib/utils";
import { CurrencyInput } from "@/components/currency-input";

export function EditLeadModal({lead,meta}:{lead:Lead;meta:MetaData}){
  const router=useRouter();
  const [open,setOpen]=useState(false),[loading,setLoading]=useState(false),[error,setError]=useState("");
  async function submit(event:React.FormEvent<HTMLFormElement>){
    event.preventDefault();setLoading(true);setError("");
    const raw=Object.fromEntries(new FormData(event.currentTarget));
    const payload={...raw,brandId:Number(raw.brandId),campaignId:raw.campaignId?Number(raw.campaignId):null,budget:raw.budget?Number(raw.budget):null};
    const response=await fetch(`/api/leads/${lead.id}`,{method:"PATCH",headers:{"Content-Type":"application/json"},body:JSON.stringify(payload)});
    const body=await response.json();setLoading(false);
    if(!response.ok){setError(body.error||"Informasi lead gagal disimpan");return;}
    setOpen(false);router.refresh();
  }
  return <><button className="btn btn-secondary" onClick={()=>setOpen(true)}><Pencil size={16}/>Ubah informasi</button>{open&&<div className="modal-backdrop" onMouseDown={event=>{if(event.target===event.currentTarget)setOpen(false)}}><div className="modal"><div className="modal-head"><div><h2>Ubah informasi lead</h2><span className="subtle">Gunakan untuk memperbaiki salah input. Perubahan tidak menghapus riwayat aktivitas.</span></div><button className="icon-btn" onClick={()=>setOpen(false)}><X size={18}/></button></div><form className="form-grid" onSubmit={submit}>
    <div className="section-label">Kontak dan minat</div>
    <div className="field"><label>Nama *</label><input className="input" name="name" defaultValue={lead.name} required/></div>
    <div className="field"><label>Nomor WhatsApp *</label><input className="input" name="whatsapp" defaultValue={lead.whatsapp} required/></div>
    <div className="field"><label>Kota</label><input className="input" name="city" defaultValue={lead.city}/></div>
    <div className="field"><label>Brand *</label><select name="brandId" defaultValue={lead.brandId}>{meta.brands.filter(brand=>brand.active||brand.id===lead.brandId).map(brand=><option value={brand.id} key={brand.id}>{brand.name}</option>)}</select></div>
    <div className="field"><label>Paket diminati</label><input className="input" name="packageInterest" defaultValue={lead.packageInterest}/></div>
    <div className="field"><label>Perkiraan budget</label><CurrencyInput name="budget" defaultValue={lead.budget}/></div>
    <div className="field span-2"><label>Rencana lokasi usaha</label><input className="input" name="businessLocation" defaultValue={lead.businessLocation}/></div>
    <div className="field span-2"><label>Catatan kebutuhan</label><textarea name="needs" defaultValue={lead.needs}/></div>
    <div className="section-label">Sumber dan atribusi</div>
    <div className="field"><label>Sumber</label><select name="source" defaultValue={lead.source}>{SOURCES.map(source=><option key={source}>{source}</option>)}</select></div>
    <div className="field"><label>Kampanye</label><select name="campaignId" defaultValue={lead.campaignId||""}><option value="">Tanpa kampanye</option>{meta.campaigns.filter(campaign=>campaign.active||campaign.id===lead.campaignId).map(campaign=><option value={campaign.id} key={campaign.id}>{campaign.name}</option>)}</select></div>
    <div className="field"><label>Ad set</label><input className="input" name="adset" defaultValue={lead.adset}/></div>
    <div className="field"><label>Nama iklan</label><input className="input" name="adName" defaultValue={lead.adName}/></div>
    <div className="field span-2"><label>Landing page</label><input className="input" name="landingPage" defaultValue={lead.landingPage}/></div>
    <div className="field"><label>UTM source</label><input className="input" name="utmSource" defaultValue={lead.utmSource}/></div>
    <div className="field"><label>UTM medium</label><input className="input" name="utmMedium" defaultValue={lead.utmMedium}/></div>
    <div className="field"><label>UTM campaign</label><input className="input" name="utmCampaign" defaultValue={lead.utmCampaign}/></div>
    <div className="field"><label>UTM content</label><input className="input" name="utmContent" defaultValue={lead.utmContent}/></div>
    <div className="field"><label>UTM term</label><input className="input" name="utmTerm" defaultValue={lead.utmTerm}/></div>
    <div className="field"><label>Click ID</label><input className="input" name="clickId" defaultValue={lead.clickId}/></div>
    {error&&<div className="span-2 form-error">{error}</div>}
    <div className="actions span-2 modal-actions"><button type="button" className="btn btn-secondary" onClick={()=>setOpen(false)}>Batal</button><button className="btn btn-primary" disabled={loading}>{loading?<LoaderCircle size={16}/>:<Save size={16}/>}Simpan informasi</button></div>
  </form></div></div>}</>;
}
