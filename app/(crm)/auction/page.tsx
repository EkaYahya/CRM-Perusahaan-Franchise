import { Gavel, RefreshCcw, Search, Trophy, UserRoundX } from "lucide-react";
import { requireUser } from "@/lib/auth";
import { getAuctionSummary, getMeta, listAuctionLeads } from "@/lib/data";
import { AuctionBoard } from "@/components/auction-board";

export default async function AuctionPage({searchParams}:{searchParams:Promise<Record<string,string|undefined>>}){
  const [user,params,meta]=await Promise.all([requireUser(),searchParams,getMeta()]);
  const leads=await listAuctionLeads(user,params),summary=await getAuctionSummary(user,leads);
  const canClaim=["ADMIN","AE","LEAD_AE"].includes(user.role);
  const stats=[
    ["Stok data lama",summary.available,"siap diperebutkan",Gavel],
    ["Lost / Drop",summary.lost,"data recycle",RefreshCcw],
    ["AE nonaktif",summary.inactiveAe,"perlu pemilik baru",UserRoundX],
    ["Klaim Anda",summary.claimedToday,"hari ini",Trophy]
  ] as const;
  return <>
    <div className="page-head auction-page-head"><div><div className="eyebrow">Recycle lead</div><h1>Obral Data Lama</h1><p className="subtle">Ambil peluang lama yang masih layak dicoba kembali. Siapa cepat, dia dapat.</p></div><span className="auction-rules"><Gavel size={16}/>Status kembali ke Baru · riwayat tetap aman</span></div>
    <section className="grid auction-stats">{stats.map(([label,value,note,Icon])=><div className="stat-card" key={label}><div className="stat-top"><span>{label}</span><span className="stat-icon"><Icon size={17}/></span></div><div className="stat-value">{value}</div><div className="stat-note">{note}</div></div>)}</section>
    <form className="auction-filter"><div className="search-field"><Search size={16}/><input className="input" name="q" defaultValue={params.q} placeholder="Cari nama, kota, brand, atau paket..."/></div><select name="brand" defaultValue={params.brand||""}><option value="">Semua brand</option>{meta.brands.filter((brand)=>brand.active).map((brand)=><option value={brand.id} key={brand.id}>{brand.name}</option>)}</select><select name="reason" defaultValue={params.reason||""}><option value="">Semua alasan</option><option value="lost">Lost / Drop</option><option value="inactive">AE nonaktif</option></select><button className="btn btn-secondary">Terapkan</button></form>
    {!canClaim&&<div className="active-filter"><span><strong>Mode pantau:</strong> akun Management dapat melihat stok data lama, tetapi tidak mengambil kepemilikan lead.</span></div>}
    <AuctionBoard leads={leads} canClaim={canClaim}/>
  </>;
}
