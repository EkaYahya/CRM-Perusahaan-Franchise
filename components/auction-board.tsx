"use client";

import Link from "next/link";
import { useState } from "react";
import { Gavel, LoaderCircle, MapPin, PackageOpen, RefreshCcw, ShieldCheck, UserRound, X } from "lucide-react";
import { useRouter } from "next/navigation";
import type { AuctionLead } from "@/lib/types";
import { formatDate, rupiah } from "@/lib/utils";
import { BrandMark } from "@/components/brand-mark";

export function AuctionBoard({leads,canClaim}:{leads:AuctionLead[];canClaim:boolean}){
  const router=useRouter();
  const [selected,setSelected]=useState<AuctionLead|null>(null),[loading,setLoading]=useState(false),[notice,setNotice]=useState<{text:string;leadId?:number}|null>(null);
  async function claim(){
    if(!selected)return;setLoading(true);setNotice(null);
    try{
      const response=await fetch(`/api/auction/${selected.id}/claim`,{method:"POST"}),body=await response.json();
      if(!response.ok)throw new Error(body.error||"Gagal mengambil data lama");
      setSelected(null);router.push(`/leads/${body.leadId}?auction=claimed`);
    }catch(error){setNotice({text:error instanceof Error?error.message:"Gagal mengambil data lama"});setSelected(null);}finally{setLoading(false);}
  }
  if(!leads.length)return <div className="auction-empty"><PackageOpen size={42}/><h2>Obral data lama sedang kosong</h2><p>Belum ada lead Lost/Drop atau lead dari AE nonaktif yang bisa diambil.</p></div>;
  return <>
    {notice&&<div className={`auction-notice ${notice.leadId?"success":"error"}`}><span>{notice.text}</span>{notice.leadId&&<Link href={`/leads/${notice.leadId}`}>Buka lead</Link>}<button type="button" onClick={()=>setNotice(null)} aria-label="Tutup"><X size={15}/></button></div>}
    <div className="auction-grid">{leads.map((lead)=><article className="auction-card" key={lead.id}>
      <div className="auction-card-head"><div><BrandMark name={lead.brandName} color={lead.brandColor} logoUrl={lead.brandLogoUrl}/><h2>{lead.name}</h2><span><MapPin size={13}/>{lead.city||"Kota belum diisi"}</span></div><div className="auction-reasons">{lead.reasons.includes("LOST")&&<span className="auction-reason lost"><RefreshCcw size={12}/>Lost / Drop</span>}{lead.reasons.includes("INACTIVE_AE")&&<span className="auction-reason inactive"><UserRound size={12}/>AE nonaktif</span>}</div></div>
      <div className="auction-info-grid"><div><span>Status terakhir</span><strong>{lead.statusName}</strong></div><div><span>AE sebelumnya</span><strong>{lead.previousAssigneeName}</strong></div><div><span>Paket diminati</span><strong>{lead.packageInterest||"—"}</strong></div><div><span>Potensi</span><strong>{rupiah(lead.potentialValue)}</strong></div><div><span>Aktivitas terakhir</span><strong>{formatDate(lead.lastActivityAt)}</strong></div><div><span>Sumber</span><strong>{lead.source}</strong></div></div>
      <div className="auction-card-foot"><span><ShieldCheck size={14}/>Kontak terbuka setelah diklaim</span><button className="btn btn-auction" type="button" disabled={!canClaim} onClick={()=>setSelected(lead)}><Gavel size={16}/>{canClaim?"Ambil data":"Mode pantau"}</button></div>
    </article>)}</div>
    {selected&&<div className="modal-backdrop" role="presentation" onMouseDown={(event)=>{if(event.target===event.currentTarget&&!loading)setSelected(null)}}><section className="modal auction-confirm" role="dialog" aria-modal="true" aria-label="Konfirmasi ambil data lama"><div className="auction-confirm-icon"><Gavel size={24}/></div><h2>Ambil lead {selected.name}?</h2><p>Lead akan menjadi tanggung jawab Anda dan statusnya direset ke <b>Baru</b>. Riwayat lama tetap tersimpan untuk referensi.</p><div className="auction-confirm-detail"><BrandMark name={selected.brandName} color={selected.brandColor} logoUrl={selected.brandLogoUrl}/><span>{selected.city||"Kota belum diisi"} · {rupiah(selected.potentialValue)}</span></div><div className="modal-actions actions"><button className="btn btn-secondary" type="button" disabled={loading} onClick={()=>setSelected(null)}>Batal</button><button className="btn btn-auction" type="button" disabled={loading} onClick={claim}>{loading?<LoaderCircle className="spin" size={16}/>:<Gavel size={16}/>}Ya, ambil data</button></div></section></div>}
  </>;
}
