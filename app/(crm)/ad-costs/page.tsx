import { CalendarDays, CircleDollarSign, Filter } from "lucide-react";
import { requireUser } from "@/lib/auth";
import { getDailyCampaignCosts, getMeta } from "@/lib/data";
import { rupiah } from "@/lib/utils";
import { DailyCostsPanel } from "@/components/daily-costs-panel";

function jakartaToday(){return new Intl.DateTimeFormat("en-CA",{timeZone:"Asia/Jakarta",year:"numeric",month:"2-digit",day:"2-digit"}).format(new Date());}
export default async function AdCostsPage({searchParams}:{searchParams:Promise<Record<string,string|undefined>>}){
  const [user,params,meta]=await Promise.all([requireUser(["ADMIN"]),searchParams,getMeta()]);const today=jakartaToday();const month=params.month||today.slice(0,7);const costs=await getDailyCampaignCosts(user,{month,campaign:params.campaign});const total=costs.reduce((sum,item)=>sum+item.amount,0);const todayTotal=costs.filter(item=>item.date===today).reduce((sum,item)=>sum+item.amount,0);
  return <><div className="page-head"><div><div className="eyebrow">Pengeluaran iklan</div><h1>Biaya Iklan Harian</h1><p className="subtle">Catat biaya aktual setiap kampanye per hari agar CPL dan biaya per deal akurat.</p></div></div><section className="grid cost-summary"><div className="stat-card"><div className="stat-top">Biaya hari ini<CalendarDays size={17}/></div><div className="stat-value cost-value">{rupiah(todayTotal)}</div><div className="stat-note">{today}</div></div><div className="stat-card"><div className="stat-top">Total pada filter<CircleDollarSign size={17}/></div><div className="stat-value cost-value">{rupiah(total)}</div><div className="stat-note">{costs.length} pencatatan harian</div></div></section><form className="cost-filter"><input className="input" type="month" name="month" defaultValue={month}/><select name="campaign" defaultValue={params.campaign||""}><option value="">Semua kampanye</option>{meta.campaigns.map(campaign=><option value={campaign.id} key={campaign.id}>{campaign.name}</option>)}</select><button className="btn btn-secondary"><Filter size={15}/>Terapkan</button></form><DailyCostsPanel campaigns={meta.campaigns} costs={costs} today={today}/></>;
}
