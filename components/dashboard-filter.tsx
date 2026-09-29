import { Filter } from "lucide-react";
import type { MetaData } from "@/lib/types";
import { SOURCES } from "@/lib/utils";
export function DashboardFilter({ meta, values }: { meta: MetaData; values: Record<string,string|undefined> }) {
  return <form className="filter-bar dashboard-filter">
    <input className="input" type="date" name="from" aria-label="Tanggal mulai" defaultValue={values.from}/>
    <input className="input" type="date" name="to" aria-label="Tanggal akhir" defaultValue={values.to}/>
    <select name="brand" defaultValue={values.brand||""}><option value="">Semua brand</option>{meta.brands.filter(b=>b.active).map(b=><option key={b.id} value={b.id}>{b.name}</option>)}</select>
    <select name="source" defaultValue={values.source||""}><option value="">Semua sumber</option>{SOURCES.map(s=><option key={s}>{s}</option>)}</select>
    <select name="ae" defaultValue={values.ae||""}><option value="">Semua AE</option>{meta.users.filter(u=>["AE","LEAD_AE"].includes(u.role)&&u.active).map(u=><option key={u.id} value={u.id}>{u.name}</option>)}</select>
    <button className="btn btn-secondary"><Filter size={15}/>Terapkan</button>
  </form>;
}
