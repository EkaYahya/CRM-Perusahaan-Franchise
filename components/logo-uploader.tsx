"use client";

import Image from "next/image";
import { useRef, useState } from "react";
import { ImagePlus, LoaderCircle } from "lucide-react";
import { useRouter } from "next/navigation";

export function LogoUploader({kind,brandId,currentUrl,label,compact=false}:{kind:"site"|"brand";brandId?:number;currentUrl?:string;label:string;compact?:boolean}){
  const router=useRouter(),inputRef=useRef<HTMLInputElement>(null);const [loading,setLoading]=useState(false),[error,setError]=useState("");
  async function upload(file:File){setLoading(true);setError("");const data=new FormData();data.append("file",file);data.append("kind",kind);if(brandId)data.append("brandId",String(brandId));const response=await fetch("/api/admin/upload",{method:"POST",body:data});const body=await response.json();setLoading(false);if(!response.ok){setError(body.error||"Upload gagal");return;}router.refresh();}
  return <div className={`logo-uploader ${compact?"compact":""}`}><div className="logo-preview">{currentUrl?<Image src={currentUrl} alt={label} width={compact?38:64} height={compact?38:64} unoptimized/>:<span>{label.split(" ").map(word=>word[0]).slice(0,2).join("")}</span>}</div><div className="logo-upload-copy"><strong>{label}</strong>{!compact&&<span>PNG, JPG, atau WebP · maksimal 2 MB</span>}{error&&<span className="danger-text">{error}</span>}<button type="button" className="btn btn-secondary btn-sm" onClick={()=>inputRef.current?.click()} disabled={loading}>{loading?<LoaderCircle size={14}/>:<ImagePlus size={14}/>} {currentUrl?"Ganti logo":"Upload logo"}</button><input ref={inputRef} hidden type="file" accept="image/png,image/jpeg,image/webp" onChange={event=>event.target.files?.[0]&&upload(event.target.files[0])}/></div></div>;
}
