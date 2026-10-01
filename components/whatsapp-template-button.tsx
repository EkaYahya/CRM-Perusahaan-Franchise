"use client";

import { useMemo, useState } from "react";
import { ExternalLink, LoaderCircle, MessageCircle, Plus, Send, Trash2, X } from "lucide-react";
import type { ChatTemplate } from "@/lib/types";

type Props={phone:string;leadName:string;brandName:string;aeName:string;className?:string;label?:string;iconOnly?:boolean};

function applyVariables(body:string,values:{name:string;brand:string;ae:string}){
  return body.replaceAll("{nama}",values.name).replaceAll("{brand}",values.brand).replaceAll("{ae}",values.ae);
}

export function WhatsappTemplateButton({phone,leadName,brandName,aeName,className="btn btn-primary",label="Buka WhatsApp",iconOnly=false}:Props){
  const [open,setOpen]=useState(false),[templates,setTemplates]=useState<ChatTemplate[]>([]),[selected,setSelected]=useState<number|null>(null),[message,setMessage]=useState(""),[loading,setLoading]=useState(false),[adding,setAdding]=useState(false),[error,setError]=useState("");
  const categories=useMemo(()=>Array.from(new Set(templates.map((item)=>item.category))),[templates]);
  async function load(){setLoading(true);setError("");try{const res=await fetch("/api/chat-templates");const body=await res.json();if(!res.ok)throw new Error(body.error||"Gagal memuat template");setTemplates(body);}catch(err){setError(err instanceof Error?err.message:"Gagal memuat template");}finally{setLoading(false);}}
  function choose(template:ChatTemplate){setSelected(template.id);setMessage(applyVariables(template.body,{name:leadName,brand:brandName,ae:aeName}));}
  function send(){const text=message.trim();window.open(`https://wa.me/${phone}${text?`?text=${encodeURIComponent(text)}`:""}`,"_blank","noopener,noreferrer");setOpen(false);}
  async function add(e:React.FormEvent<HTMLFormElement>){e.preventDefault();setLoading(true);setError("");const form=e.currentTarget,raw=Object.fromEntries(new FormData(form));try{const res=await fetch("/api/chat-templates",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(raw)});const body=await res.json();if(!res.ok)throw new Error(body.error||"Gagal menyimpan template");setTemplates((current)=>[...current,body]);form.reset();setAdding(false);choose(body);}catch(err){setError(err instanceof Error?err.message:"Gagal menyimpan template");}finally{setLoading(false);}}
  async function remove(id:number){setLoading(true);setError("");try{const res=await fetch(`/api/chat-templates?id=${id}`,{method:"DELETE"});const body=await res.json();if(!res.ok)throw new Error(body.error||"Gagal menghapus template");setTemplates((current)=>current.filter((item)=>item.id!==id));if(selected===id){setSelected(null);setMessage("");}}catch(err){setError(err instanceof Error?err.message:"Gagal menghapus template");}finally{setLoading(false);}}
  return <>
    <button type="button" className={className} onClick={()=>{setOpen(true);void load();}} title={label}><MessageCircle size={iconOnly?16:17}/>{!iconOnly&&<span>{label}</span>}</button>
    {open&&<div className="modal-backdrop whatsapp-backdrop" role="presentation" onMouseDown={(event)=>{if(event.target===event.currentTarget)setOpen(false)}}><div className="modal whatsapp-modal" role="dialog" aria-modal="true" aria-label="Pilih template WhatsApp">
      <div className="card-head"><div><h2>Kirim WhatsApp</h2><span className="subtle">Pilih template untuk {leadName}, lalu sesuaikan pesannya.</span></div><button className="icon-btn" type="button" onClick={()=>setOpen(false)} aria-label="Tutup"><X size={18}/></button></div>
      {loading&&!templates.length?<div className="empty"><LoaderCircle size={24}/><div>Memuat template...</div></div>:<>
        <div className="template-toolbar"><strong>Template chat</strong><button className="btn btn-secondary btn-sm" type="button" onClick={()=>setAdding((value)=>!value)}><Plus size={14}/>{adding?"Batal":"Template baru"}</button></div>
        {adding&&<form className="template-create" onSubmit={add}><div className="field"><label>Nama template</label><input className="input" name="name" required placeholder="Contoh: FU hari kedua"/></div><div className="field"><label>Kategori</label><input className="input" name="category" list="template-categories" required placeholder="Greeting, Follow Up, Promosi..."/><datalist id="template-categories">{categories.map((category)=><option key={category} value={category}/>)}</datalist></div><div className="field span-2"><label>Isi pesan</label><textarea name="body" required placeholder="Gunakan {nama}, {brand}, atau {ae}"/></div><button className="btn btn-primary span-2" disabled={loading}>Simpan template</button></form>}
        <div className="template-groups">{categories.map((category)=><section key={category}><div className="template-category">{category}</div><div className="template-options">{templates.filter((item)=>item.category===category).map((template)=><div className={`template-option ${selected===template.id?"active":""}`} key={template.id}><button type="button" onClick={()=>choose(template)}><strong>{template.name}</strong><span>{applyVariables(template.body,{name:leadName,brand:brandName,ae:aeName})}</span></button>{!template.builtIn&&<button className="template-delete" type="button" title="Hapus template" onClick={()=>void remove(template.id)}><Trash2 size={14}/></button>}</div>)}</div></section>)}</div>
        <div className="field template-message"><label>Pesan yang akan dikirim</label><textarea value={message} onChange={(event)=>setMessage(event.target.value)} placeholder="Pilih template atau tulis pesan sendiri..."/></div>
      </>}
      {error&&<div className="form-error">{error}</div>}
      <div className="whatsapp-actions"><button className="btn btn-secondary" type="button" onClick={()=>setOpen(false)}>Batal</button><button className="btn btn-whatsapp" type="button" onClick={send} disabled={loading}><Send size={16}/>Buka WhatsApp<ExternalLink size={13}/></button></div>
    </div></div>}
  </>;
}
