import bcrypt from "bcryptjs";
import type { Activity, AppSettings, AuctionClaim, Brand, Campaign, ChatTemplate, DailyCampaignCost, HistoryItem, Lead, PipelineStatus, Role, User } from "@/lib/types";

export interface DemoUser extends User { passwordHash: string }
interface DemoSession { userId: number; expiresAt: number }

export interface DemoStore {
  settings: AppSettings;
  users: DemoUser[];
  brands: Brand[];
  statuses: PipelineStatus[];
  campaigns: Campaign[];
  campaignCosts: DailyCampaignCost[];
  leads: Lead[];
  activities: Activity[];
  chatTemplates: ChatTemplate[];
  auctionClaims: AuctionClaim[];
  history: HistoryItem[];
  sessions: Map<string, DemoSession>;
  ids: { lead: number; activity: number; history: number; user: number; brand: number; status: number; campaign: number; cost: number; template: number; auctionClaim: number };
}

const iso = (days: number, hour = 9) => {
  const date = new Date();
  date.setDate(date.getDate() + days);
  date.setHours(hour, 0, 0, 0);
  return date.toISOString();
};

const brands: Brand[] = [
  { id: 1, name: "Kopi Menteng", color: "#B9793B", active: true, logoUrl: "" },
  { id: 2, name: "Juara Bahari", color: "#167C80", active: true, logoUrl: "" },
  { id: 3, name: "Honey Bunny", color: "#D66B82", active: true, logoUrl: "" },
  { id: 4, name: "Teman Nongkrong", color: "#6B5CB5", active: true, logoUrl: "" }
];

const statuses: PipelineStatus[] = [
  [1, "Baru", "baru", "#2563EB"], [2, "Sudah Dihubungi", "sudah-dihubungi", "#0891B2"],
  [3, "Tertarik", "tertarik", "#7C3AED"], [4, "Meeting Dijadwalkan", "meeting-dijadwalkan", "#D97706"],
  [5, "Penawaran Dikirim", "penawaran-dikirim", "#EA580C"], [6, "Negosiasi", "negosiasi", "#DB2777"],
  [7, "Deal", "deal", "#059669"], [8, "Lost", "lost", "#DC2626"], [9, "Tidak Valid", "tidak-valid", "#64748B"]
].map(([id, name, slug, color], index) => ({ id: Number(id), name: String(name), slug: String(slug), color: String(color), position: index + 1, active: true }));

const passwordHash = bcrypt.hashSync("Demo123!", 10);
const users: DemoUser[] = [
  { id: 1, name: "Admin DM", email: "admin@demo.id", role: "ADMIN", active: true, managerId: null, passwordHash },
  { id: 2, name: "Alya Putri", email: "ae@demo.id", role: "AE", active: true, managerId: 3, managerName: "Raka Pratama", passwordHash },
  { id: 3, name: "Raka Pratama", email: "lead@demo.id", role: "LEAD_AE", active: true, managerId: null, passwordHash },
  { id: 4, name: "Manajemen", email: "management@demo.id", role: "MANAGEMENT", active: true, managerId: null, passwordHash },
  { id: 5, name: "Dimas Nonaktif", email: "dimas-nonaktif@demo.id", role: "AE", active: false, managerId: 3, managerName: "Raka Pratama", passwordHash }
];

const leadSeed = [
  [1,"Nadia Rahma","6281211112201","Jakarta",1,"Paket Mini",150000000,"Google Ads",1,2,"Sudah Dihubungi",-2,180000000],
  [2,"Bambang S","6281299122202","Bekasi",2,"Paket Resto",300000000,"Meta Ads",4,3,"Meeting Dijadwalkan",0,350000000],
  [3,"Dewi Lestari","6281391112203","Bandung",3,"Paket Booth",100000000,"Website",3,2,"Tertarik",1,120000000],
  [4,"Muhammad Arif","6285791112204","Depok",1,"Paket Lengkap",500000000,"Referral",7,3,"Deal",null,480000000],
  [5,"Siska Permata","6287791112205","Tangerang",4,"Paket Basic",90000000,"Meta Ads",1,null,"Baru",null,100000000],
  [6,"Fajar Hidayat","6282291112206","Bogor",2,"Paket Resto",250000000,"Google Ads",6,2,"Negosiasi",2,280000000],
  [7,"Vina Amelia","6289691112207","Surabaya",3,"Paket Kios",175000000,"Organik",8,2,"Lost",null,190000000],
  [8,"Rizky Ananda","6281591112208","Semarang",4,"Paket Plus",210000000,"Website",5,3,"Penawaran Dikirim",-1,230000000],
  [9,"Galih Prakoso","6281291112209","Cirebon",2,"Paket Resto",225000000,"Referral",3,5,"Tertarik",-4,250000000]
] as const;

function makeLead(row: typeof leadSeed[number]): Lead {
  const [id,name,whatsapp,city,brandId,pkg,budget,source,statusId,assignedTo,statusName,follow,potential] = row;
  const brand = brands.find((item) => item.id === brandId)!;
  const status = statuses.find((item) => item.id === statusId)!;
  const assignee = users.find((item) => item.id === assignedTo);
  return {
    id, contactId: id, name, whatsapp, city, brandId, brandName: brand.name, brandColor: brand.color, brandLogoUrl: brand.logoUrl,
    packageInterest: pkg, budget, businessLocation: city, needs: "Informasi skema kemitraan dan estimasi balik modal.",
    enteredAt: iso(-id, 8 + id), source, campaignId: source.includes("Ads") ? (source === "Google Ads" ? 1 : 2) : null,
    campaignName: source === "Google Ads" ? "Search Kemitraan Q3" : source === "Meta Ads" ? "Leads Franchise Jabodetabek" : "",
    adset: "", adName: "", landingPage: "", utmSource: source === "Google Ads" ? "google" : source === "Meta Ads" ? "facebook" : "",
    utmMedium: source.includes("Ads") ? "cpc" : "", utmCampaign: "", utmContent: "", utmTerm: "", clickId: "",
    assignedTo: assignedTo as number | null, assignedName: assignee?.name || "Belum dibagikan", statusId, statusName, statusSlug: status.slug,
    statusColor: status.color, potentialValue: potential, dealValue: status.slug === "deal" ? 465000000 : null,
    nextFollowup: follow === null ? null : iso(follow as number, 10), lostReason: status.slug === "lost" ? "Belum siap modal tahun ini" : "",
    createdAt: iso(-id, 8 + id), updatedAt: iso(-Math.min(id, 2), 14)
  };
}

function createStore(): DemoStore {
  const leads = leadSeed.map(makeLead);
  return {
    settings: { companyName: "PT Sukses Makmur Intertama", siteName: "CRM Lead Kemitraan", teamName: "DM Eka Yahya", autoAssign: false, timezone: "Asia/Jakarta", logoUrl: "" },
    users, brands, statuses,
    campaigns: [
      { id: 1, name: "Search Kemitraan Q3", source: "Google Ads", active: true },
      { id: 2, name: "Leads Franchise Jabodetabek", source: "Meta Ads", active: true }
    ],
    campaignCosts: [
      { id: 1, campaignId: 1, campaignName: "Search Kemitraan Q3", source: "Google Ads", date: iso(-1).slice(0,10), amount: 750000, notes: "Data biaya demo", createdByName: "Admin DM" },
      { id: 2, campaignId: 2, campaignName: "Leads Franchise Jabodetabek", source: "Meta Ads", date: iso(-1).slice(0,10), amount: 625000, notes: "Data biaya demo", createdByName: "Admin DM" }
    ],
    leads,
    activities: [
      { id: 1, leadId: 1, type: "WhatsApp", note: "Sudah kirim company profile. Menunggu waktu untuk telepon.", occurredAt: iso(-1, 10), nextFollowup: iso(-2, 10), userName: "Alya Putri" },
      { id: 2, leadId: 2, type: "Telepon", note: "Tertarik area Bekasi, meeting daring disepakati.", occurredAt: iso(-1, 13), nextFollowup: iso(0, 10), userName: "Raka Pratama" },
      { id: 3, leadId: 4, type: "Penawaran", note: "Deal paket lengkap setelah revisi penawaran.", occurredAt: iso(-1, 15), nextFollowup: null, userName: "Raka Pratama" }
    ],
    chatTemplates: [],
    auctionClaims: [],
    history: leads.filter((l) => l.statusId !== 1).map((l, i) => ({ id: i + 1, leadId: l.id, fromStatus: "Baru", toStatus: l.statusName, changedAt: l.updatedAt, userName: l.assignedName })),
    sessions: new Map(), ids: { lead: 10, activity: 4, history: 9, user: 6, brand: 5, status: 10, campaign: 3, cost: 3, template: 1, auctionClaim: 1 }
  };
}

const globalDemo = globalThis as unknown as { crmDemoStore?: DemoStore };

function migrateDemoStore(store: DemoStore) {
  // Turbopack mempertahankan global state ketika hot reload. Lengkapi field yang
  // baru ditambahkan tanpa menghapus lead atau aktivitas demo yang sedang dipakai.
  if (!Array.isArray(store.campaignCosts)) store.campaignCosts = createStore().campaignCosts;
  if (!Array.isArray(store.chatTemplates)) store.chatTemplates = [];
  if (!Array.isArray(store.auctionClaims)) store.auctionClaims = [];
  if (typeof store.settings.logoUrl !== "string") store.settings.logoUrl = "";
  for (const brand of store.brands) {
    if (typeof brand.logoUrl !== "string") brand.logoUrl = "";
  }
  for (const lead of store.leads) {
    if (typeof lead.brandLogoUrl !== "string") {
      lead.brandLogoUrl = store.brands.find((brand) => brand.id === lead.brandId)?.logoUrl || "";
    }
  }
  if (typeof store.ids.cost !== "number") {
    store.ids.cost = Math.max(0, ...store.campaignCosts.map((item) => item.id)) + 1;
  }
  if (typeof store.ids.template !== "number") {
    store.ids.template = Math.max(0, ...store.chatTemplates.map((item) => item.id)) + 1;
  }
  if (typeof store.ids.auctionClaim !== "number") {
    store.ids.auctionClaim = Math.max(0, ...store.auctionClaims.map((item) => item.id)) + 1;
  }
  return store;
}

export function getDemoStore() {
  if (!globalDemo.crmDemoStore) globalDemo.crmDemoStore = createStore();
  return migrateDemoStore(globalDemo.crmDemoStore);
}

export function canSeeAll(role: Role, reportingScope = false) {
  return role === "ADMIN" || role === "MANAGEMENT" || (role === "LEAD_AE" && reportingScope);
}
