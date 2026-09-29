import type { Lead } from "@/lib/types";
export function StatusBadge({ lead }: { lead: Pick<Lead,"statusName"|"statusColor"> }) { return <span className="badge" style={{background:`${lead.statusColor}14`,color:lead.statusColor}}><span className="badge-dot" style={{background:lead.statusColor}}/>{lead.statusName}</span>; }
