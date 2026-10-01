import Link from "next/link";
import { CalendarClock, PencilLine } from "lucide-react";
import type { Lead } from "@/lib/types";
import { displayPhone, formatDate, initials, rupiah } from "@/lib/utils";
import { StatusBadge } from "@/components/status-badge";
import { BrandMark } from "@/components/brand-mark";
import { WhatsappTemplateButton } from "@/components/whatsapp-template-button";

export function LeadTable({leads,compact=false}:{leads:Lead[];compact?:boolean}){
  if(!leads.length)return <div className="empty"><CalendarClock size={30}/><div>Belum ada lead pada filter ini.</div></div>;
  return <>
    <div className="table-wrap lead-desktop-table"><table><thead><tr><th>Lead</th><th>Brand</th><th>Status</th>{!compact&&<th>AE</th>}<th>Potensi</th><th>Follow-up</th><th/></tr></thead><tbody>{leads.map((lead)=><tr key={lead.id}>
      <td><Link href={`/leads/${lead.id}`} className="person-cell"><div className="avatar">{initials(lead.name)}</div><div><strong>{lead.name}</strong><span>{displayPhone(lead.whatsapp)} · {lead.city||"—"}</span></div></Link></td>
      <td><BrandMark name={lead.brandName} color={lead.brandColor} logoUrl={lead.brandLogoUrl}/></td><td><StatusBadge lead={lead}/></td>{!compact&&<td>{lead.assignedName}</td>}<td>{rupiah(lead.potentialValue)}</td><td><span className={lead.nextFollowup&&new Date(lead.nextFollowup)<new Date()?"overdue-text":""}>{formatDate(lead.nextFollowup)}</span></td>
      <td><WhatsappTemplateButton phone={lead.whatsapp} leadName={lead.name} brandName={lead.brandName} aeName={lead.assignedName} className="icon-btn" label="Buka WhatsApp" iconOnly/></td>
    </tr>)}</tbody></table></div>
    <div className="lead-mobile-list">{leads.map((lead)=><article className="lead-mobile-card" key={lead.id}>
      <div className="lead-mobile-card-head"><div><Link href={`/leads/${lead.id}`}><strong>{lead.name}</strong></Link><span>{lead.city||"Kota belum diisi"}</span></div><StatusBadge lead={lead}/></div>
      <div className="lead-mobile-brand"><BrandMark name={lead.brandName} color={lead.brandColor} logoUrl={lead.brandLogoUrl}/></div>
      <div className="lead-mobile-meta"><div><span>AE</span><strong>{lead.assignedName}</strong></div><div><span>Follow-up</span><strong className={lead.nextFollowup&&new Date(lead.nextFollowup)<new Date()?"overdue-text":""}>{formatDate(lead.nextFollowup)}</strong></div></div>
      <div className="lead-mobile-actions"><WhatsappTemplateButton phone={lead.whatsapp} leadName={lead.name} brandName={lead.brandName} aeName={lead.assignedName} className="btn btn-whatsapp" label="WhatsApp"/><Link href={`/leads/${lead.id}`} className="btn btn-primary"><PencilLine size={16}/>Update</Link></div>
    </article>)}</div>
  </>;
}
