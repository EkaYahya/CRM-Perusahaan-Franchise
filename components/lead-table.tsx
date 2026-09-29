import Link from "next/link";
import { CalendarClock, MessageCircle } from "lucide-react";
import type { Lead } from "@/lib/types";
import { displayPhone, formatDate, initials, rupiah } from "@/lib/utils";
import { StatusBadge } from "@/components/status-badge";
import { BrandMark } from "@/components/brand-mark";

export function LeadTable({ leads, compact=false }: { leads: Lead[]; compact?: boolean }) {
  if (!leads.length) return <div className="empty"><CalendarClock size={30}/><div>Belum ada lead pada filter ini.</div></div>;
  return <div className="table-wrap"><table><thead><tr><th>Lead</th><th>Brand</th><th>Status</th>{!compact&&<th>AE</th>}<th>Potensi</th><th>Follow-up</th><th/></tr></thead><tbody>
    {leads.map((lead)=><tr key={lead.id}>
      <td><Link href={`/leads/${lead.id}`} className="person-cell"><div className="avatar">{initials(lead.name)}</div><div><strong>{lead.name}</strong><span>{displayPhone(lead.whatsapp)} · {lead.city||"—"}</span></div></Link></td>
      <td><BrandMark name={lead.brandName} color={lead.brandColor} logoUrl={lead.brandLogoUrl}/></td>
      <td><StatusBadge lead={lead}/></td>
      {!compact&&<td>{lead.assignedName}</td>}
      <td>{rupiah(lead.potentialValue)}</td><td><span style={lead.nextFollowup&&new Date(lead.nextFollowup)<new Date()?{color:"#c53b3b",fontWeight:700}:{}}>{formatDate(lead.nextFollowup)}</span></td>
      <td><a className="icon-btn" href={`https://wa.me/${lead.whatsapp}`} target="_blank" rel="noreferrer" title="Buka WhatsApp"><MessageCircle size={16}/></a></td>
    </tr>)}
  </tbody></table></div>;
}
