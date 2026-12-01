import bcrypt from "bcryptjs";
import crypto from "node:crypto";
import type { ResultSetHeader, RowDataPacket } from "mysql2";
import { getPool, isDemoMode } from "@/lib/db";
import { canSeeAll, getDemoStore } from "@/lib/demo-store";
import type { Activity, AppSettings, AuctionLead, AuctionReason, AuctionSummary, Brand, Campaign, CampaignMetric, ChatTemplate, DailyCampaignCost, DashboardData, HistoryItem, Lead, LeadInput, MetaData, PipelineStatus, Role, TeamMemberProgress, User } from "@/lib/types";
import { normalizePhone } from "@/lib/utils";

export interface LeadFilters {
  q?: string; brand?: string; source?: string; status?: string; ae?: string;
  from?: string; to?: string; attention?: string; limit?: number;
}

const dateIso = (value: unknown) => value ? new Date(value as string).toISOString() : null;
const bool = (value: unknown) => Boolean(Number(value));
const cleanUser = (user: User & { passwordHash?: string }): User => ({ id: user.id, name: user.name, email: user.email, role: user.role, active: user.active, managerId: user.managerId ?? null, managerName: user.managerName || "" });
const terminalStatuses = new Set(["deal","lost","tidak-valid"]);

function jakartaDayBounds() {
  const parts = new Intl.DateTimeFormat("en-CA", { timeZone:"Asia/Jakarta", year:"numeric", month:"2-digit", day:"2-digit" }).formatToParts(new Date());
  const value = Object.fromEntries(parts.map((part) => [part.type,part.value]));
  const day = `${value.year}-${value.month}-${value.day}`;
  return { day, start:new Date(`${day}T00:00:00+07:00`), end:new Date(`${day}T23:59:59.999+07:00`) };
}

export async function authenticateUser(email: string, password: string): Promise<User | null> {
  if (isDemoMode()) {
    const user = getDemoStore().users.find((item) => item.email.toLowerCase() === email.toLowerCase() && item.active);
    return user && await bcrypt.compare(password, user.passwordHash) ? cleanUser(user) : null;
  }
  const [rows] = await getPool().execute<RowDataPacket[]>("SELECT id,name,email,role,active,manager_id managerId,password_hash passwordHash FROM users WHERE email=? AND active=TRUE LIMIT 1", [email]);
  const user = rows[0] as (User & { passwordHash: string }) | undefined;
  return user && await bcrypt.compare(password, user.passwordHash) ? cleanUser({ ...user, active: bool(user.active) }) : null;
}

export async function createSession(userId: number) {
  const token = crypto.randomBytes(32).toString("hex");
  const tokenHash = crypto.createHash("sha256").update(token).digest("hex");
  const expiresAt = Date.now() + 1000 * 60 * 60 * 24 * 7;
  if (isDemoMode()) getDemoStore().sessions.set(tokenHash, { userId, expiresAt });
  else await getPool().execute("INSERT INTO sessions (user_id,token_hash,expires_at) VALUES (?,?,?)", [userId, tokenHash, new Date(expiresAt)]);
  return { token, expiresAt };
}

export async function getUserBySession(token?: string): Promise<User | null> {
  if (!token) return null;
  const hash = crypto.createHash("sha256").update(token).digest("hex");
  if (isDemoMode()) {
    const session = getDemoStore().sessions.get(hash);
    if (!session || session.expiresAt < Date.now()) return null;
    const user = getDemoStore().users.find((item) => item.id === session.userId && item.active);
    return user ? cleanUser(user) : null;
  }
  const [rows] = await getPool().execute<RowDataPacket[]>(`SELECT u.id,u.name,u.email,u.role,u.active,u.manager_id managerId FROM sessions s JOIN users u ON u.id=s.user_id WHERE s.token_hash=? AND s.expires_at>NOW() AND u.active=TRUE LIMIT 1`, [hash]);
  const user = rows[0] as User | undefined;
  return user ? { ...user, active: bool(user.active) } : null;
}

export async function deleteSession(token?: string) {
  if (!token) return;
  const hash = crypto.createHash("sha256").update(token).digest("hex");
  if (isDemoMode()) getDemoStore().sessions.delete(hash);
  else await getPool().execute("DELETE FROM sessions WHERE token_hash=?", [hash]);
}

export async function getSettings(): Promise<AppSettings> {
  if (isDemoMode()) return { ...getDemoStore().settings };
  const [rows] = await getPool().query<RowDataPacket[]>("SELECT setting_key,setting_value FROM settings");
  const values = Object.fromEntries(rows.map((row) => [row.setting_key, row.setting_value]));
  return {
    companyName: values.companyName || "PT Sukses Makmur Intertama",
    siteName: values.siteName || "CRM Lead Kemitraan",
    teamName: values.teamName || "DM Eka Yahya",
    autoAssign: values.autoAssign === "true",
    timezone: values.timezone || "Asia/Jakarta",
    logoUrl: values.logoUrl || ""
  };
}

export async function getMeta(): Promise<MetaData> {
  if (isDemoMode()) {
    const store = getDemoStore();
    return { brands: [...store.brands], statuses: [...store.statuses], users: store.users.filter((user) => !user.email.startsWith("deleted-") || !user.email.endsWith("@deleted.local")).map(cleanUser), campaigns: [...store.campaigns], settings: { ...store.settings } };
  }
  const pool = getPool();
  const [[brandRows], [statusRows], [userRows], [campaignRows], settings] = await Promise.all([
    pool.query<RowDataPacket[]>("SELECT id,name,color,COALESCE(logo_url,'') logoUrl,active FROM brands ORDER BY active DESC,name"),
    pool.query<RowDataPacket[]>("SELECT id,name,slug,color,position,active FROM pipeline_statuses ORDER BY position"),
    pool.query<RowDataPacket[]>("SELECT u.id,u.name,u.email,u.role,u.active,u.manager_id managerId,COALESCE(m.name,'') managerName FROM users u LEFT JOIN users m ON m.id=u.manager_id WHERE u.email NOT LIKE 'deleted-%@deleted.local' ORDER BY u.active DESC,u.name"),
    pool.query<RowDataPacket[]>("SELECT id,name,source,active FROM campaigns ORDER BY active DESC,name"),
    getSettings()
  ]);
  return {
    brands: brandRows.map((r) => ({ ...r, logoUrl:String(r.logoUrl||""), active: bool(r.active) })) as Brand[],
    statuses: statusRows.map((r) => ({ ...r, active: bool(r.active) })) as PipelineStatus[],
    users: userRows.map((r) => ({ ...r, active: bool(r.active) })) as User[],
    campaigns: campaignRows.map((r) => ({ ...r, active: bool(r.active) })) as Campaign[], settings
  };
}

const leadSelect = `SELECT l.id,l.contact_id contactId,c.name,c.whatsapp,c.city,l.brand_id brandId,b.name brandName,b.color brandColor,COALESCE(b.logo_url,'') brandLogoUrl,
 l.package_interest packageInterest,l.budget,l.business_location businessLocation,l.needs,l.entered_at enteredAt,l.source,
 l.campaign_id campaignId,COALESCE(cp.name,l.campaign_name,'') campaignName,COALESCE(l.adset,'') adset,COALESCE(l.ad_name,'') adName,
 COALESCE(l.landing_page,'') landingPage,COALESCE(l.utm_source,'') utmSource,COALESCE(l.utm_medium,'') utmMedium,
 COALESCE(l.utm_campaign,'') utmCampaign,COALESCE(l.utm_content,'') utmContent,COALESCE(l.utm_term,'') utmTerm,COALESCE(l.click_id,'') clickId,
 l.assigned_to assignedTo,COALESCE(u.name,'Belum dibagikan') assignedName,l.status_id statusId,ps.name statusName,ps.slug statusSlug,ps.color statusColor,
 l.potential_value potentialValue,l.deal_value dealValue,l.next_followup nextFollowup,COALESCE(l.lost_reason,'') lostReason,l.created_at createdAt,l.updated_at updatedAt
 FROM leads l JOIN contacts c ON c.id=l.contact_id JOIN brands b ON b.id=l.brand_id JOIN pipeline_statuses ps ON ps.id=l.status_id
 LEFT JOIN users u ON u.id=l.assigned_to LEFT JOIN campaigns cp ON cp.id=l.campaign_id`;

function mapLead(row: RowDataPacket): Lead {
  return { ...row, brandLogoUrl:String(row.brandLogoUrl||""), id: Number(row.id), contactId: Number(row.contactId), brandId: Number(row.brandId), campaignId: row.campaignId == null ? null : Number(row.campaignId), assignedTo: row.assignedTo == null ? null : Number(row.assignedTo), statusId: Number(row.statusId), budget: row.budget == null ? null : Number(row.budget), potentialValue: row.potentialValue == null ? null : Number(row.potentialValue), dealValue: row.dealValue == null ? null : Number(row.dealValue), enteredAt: dateIso(row.enteredAt)!, nextFollowup: dateIso(row.nextFollowup), createdAt: dateIso(row.createdAt)!, updatedAt: dateIso(row.updatedAt)! } as Lead;
}

function demoCanAccessLead(lead: Lead, user: User, reportingScope = false) {
  if (canSeeAll(user.role, reportingScope) || lead.assignedTo === user.id) return true;
  if (user.role === "LEAD_AE") return getDemoStore().users.some((member) => member.id === lead.assignedTo && member.managerId === user.id);
  return false;
}

function filterDemoLeads(leads: Lead[], user: User, f: LeadFilters, reportingScope = false) {
  const q = f.q?.toLowerCase();
  const store=getDemoStore();
  const {end}=jakartaDayBounds();
  return leads.filter((lead) => {
    if (!demoCanAccessLead(lead,user,reportingScope)) return false;
    if (q && !`${lead.name} ${lead.whatsapp} ${lead.city} ${lead.campaignName}`.toLowerCase().includes(q)) return false;
    if (f.brand && String(lead.brandId) !== f.brand) return false;
    if (f.source && lead.source !== f.source) return false;
    if (f.status && String(lead.statusId) !== f.status) return false;
    if (f.ae && String(lead.assignedTo) !== f.ae) return false;
    if (f.from && lead.enteredAt.slice(0, 10) < f.from) return false;
    if (f.to && lead.enteredAt.slice(0, 10) > f.to) return false;
    if (f.attention === "uncontacted" && store.activities.some((activity)=>activity.leadId===lead.id)) return false;
    if (f.attention === "followup-due" && (!lead.nextFollowup || new Date(lead.nextFollowup)>end || terminalStatuses.has(lead.statusSlug))) return false;
    if (f.attention === "meeting" && !["meeting-dijadwalkan","penawaran-dikirim","negosiasi","deal"].includes(lead.statusSlug)) return false;
    if (f.attention === "deal" && lead.statusSlug !== "deal") return false;
    return true;
  }).sort((a, b) => b.enteredAt.localeCompare(a.enteredAt)).slice(0, f.limit || 500);
}

export async function listLeads(user: User, filters: LeadFilters = {}, reportingScope = false): Promise<Lead[]> {
  if (isDemoMode()) return filterDemoLeads(getDemoStore().leads, user, filters, reportingScope);
  const where: string[] = ["1=1"];
  const params: Array<string | number> = [];
  if (!canSeeAll(user.role, reportingScope)) {
    if (user.role === "LEAD_AE") { where.push("(l.assigned_to=? OR u.manager_id=?)"); params.push(user.id,user.id); }
    else { where.push("l.assigned_to=?"); params.push(user.id); }
  }
  if (filters.q) { where.push("(c.name LIKE ? OR c.whatsapp LIKE ? OR c.city LIKE ? OR cp.name LIKE ?)"); const q = `%${filters.q}%`; params.push(q,q,q,q); }
  if (filters.brand) { where.push("l.brand_id=?"); params.push(filters.brand); }
  if (filters.source) { where.push("l.source=?"); params.push(filters.source); }
  if (filters.status) { where.push("l.status_id=?"); params.push(filters.status); }
  if (filters.ae) { where.push("l.assigned_to=?"); params.push(filters.ae); }
  if (filters.from) { where.push("DATE(l.entered_at)>=?"); params.push(filters.from); }
  if (filters.to) { where.push("DATE(l.entered_at)<=?"); params.push(filters.to); }
  if (filters.attention === "uncontacted") where.push("NOT EXISTS (SELECT 1 FROM activities att WHERE att.lead_id=l.id)");
  if (filters.attention === "followup-due") { where.push("l.next_followup IS NOT NULL AND l.next_followup<=? AND ps.slug NOT IN ('deal','lost','tidak-valid')"); params.push(jakartaDayBounds().end.toISOString()); }
  if (filters.attention === "meeting") where.push("ps.slug IN ('meeting-dijadwalkan','penawaran-dikirim','negosiasi','deal')");
  if (filters.attention === "deal") where.push("ps.slug='deal'");
  params.push(Math.min(filters.limit || 500, 2000));
  const [rows] = await getPool().execute<RowDataPacket[]>(`${leadSelect} WHERE ${where.join(" AND ")} ORDER BY l.entered_at DESC LIMIT ?`, params);
  return rows.map(mapLead);
}

export async function getLeadDetail(id: number, user: User): Promise<{ lead: Lead; activities: Activity[]; history: HistoryItem[] } | null> {
  if (isDemoMode()) {
    const store = getDemoStore();
    const lead = store.leads.find((item) => item.id === id);
    if (!lead || !demoCanAccessLead(lead,user)) return null;
    return { lead: { ...lead }, activities: store.activities.filter((a) => a.leadId === id).sort((a,b) => b.occurredAt.localeCompare(a.occurredAt)), history: store.history.filter((h) => h.leadId === id).sort((a,b) => b.changedAt.localeCompare(a.changedAt)) };
  }
  const visibility = canSeeAll(user.role) ? "" : user.role === "LEAD_AE" ? " AND (l.assigned_to=? OR u.manager_id=?)" : " AND l.assigned_to=?";
  const visibilityParams = canSeeAll(user.role) ? [id] : user.role === "LEAD_AE" ? [id,user.id,user.id] : [id,user.id];
  const [leadRows] = await getPool().execute<RowDataPacket[]>(`${leadSelect} WHERE l.id=?${visibility} LIMIT 1`, visibilityParams);
  if (!leadRows[0]) return null;
  const [[activityRows], [historyRows]] = await Promise.all([
    getPool().execute<RowDataPacket[]>(`SELECT a.id,a.lead_id leadId,a.type,a.note,a.occurred_at occurredAt,a.next_followup nextFollowup,u.name userName FROM activities a JOIN users u ON u.id=a.user_id WHERE a.lead_id=? ORDER BY a.occurred_at DESC`, [id]),
    getPool().execute<RowDataPacket[]>(`SELECT h.id,h.lead_id leadId,COALESCE(fs.name,'—') fromStatus,ts.name toStatus,h.changed_at changedAt,u.name userName FROM status_history h LEFT JOIN pipeline_statuses fs ON fs.id=h.from_status_id JOIN pipeline_statuses ts ON ts.id=h.to_status_id JOIN users u ON u.id=h.changed_by WHERE h.lead_id=? ORDER BY h.changed_at DESC`, [id])
  ]);
  return {
    lead: mapLead(leadRows[0]),
    activities: activityRows.map((r) => ({ ...r, id: Number(r.id), leadId: Number(r.leadId), occurredAt: dateIso(r.occurredAt)!, nextFollowup: dateIso(r.nextFollowup) })) as Activity[],
    history: historyRows.map((r) => ({ ...r, id: Number(r.id), leadId: Number(r.leadId), changedAt: dateIso(r.changedAt)! })) as HistoryItem[]
  };
}

async function autoAssignee(): Promise<number | null> {
  const settings = await getSettings();
  if (!settings.autoAssign) return null;
  if (isDemoMode()) return getDemoStore().users.filter((u) => u.active && ["AE","LEAD_AE"].includes(u.role)).sort((a,b) => getDemoStore().leads.filter((l) => l.assignedTo === a.id).length - getDemoStore().leads.filter((l) => l.assignedTo === b.id).length)[0]?.id || null;
  const [rows] = await getPool().query<RowDataPacket[]>("SELECT id FROM users WHERE active=TRUE AND role IN ('AE','LEAD_AE') ORDER BY COALESCE(last_assigned_at,'1970-01-01') ASC LIMIT 1");
  return rows[0] ? Number(rows[0].id) : null;
}

export async function createLead(input: LeadInput, actor: User): Promise<{ lead: Lead; duplicate: boolean }> {
  const phone = normalizePhone(input.whatsapp);
  const assignedTo = actor.role === "ADMIN" ? (input.assignedTo || await autoAssignee()) : actor.id;
  if (isDemoMode()) {
    const store = getDemoStore();
    const existing = store.leads.find((l) => normalizePhone(l.whatsapp) === phone && l.brandId === input.brandId);
    if (existing) {
      if (!demoCanAccessLead(existing,actor)) throw new Error("Kontak ini sudah tercatat untuk brand yang sama");
      return { lead: existing, duplicate: true };
    }
    const brand = store.brands.find((b) => b.id === input.brandId)!;
    const status = store.statuses.find((s) => s.id === (input.statusId || 1)) || store.statuses[0];
    const assignee = store.users.find((u) => u.id === assignedTo);
    const now = new Date().toISOString();
    const lead: Lead = {
      id: store.ids.lead++, contactId: store.ids.lead + 1000, name: input.name, whatsapp: phone, city: input.city || "", brandId: input.brandId,
      brandName: brand.name, brandColor: brand.color, brandLogoUrl: brand.logoUrl, packageInterest: input.packageInterest || "", budget: input.budget || null,
      businessLocation: input.businessLocation || "", needs: input.needs || "", enteredAt: now, source: input.source,
      campaignId: input.campaignId || null, campaignName: input.campaignName || store.campaigns.find((c) => c.id === input.campaignId)?.name || "",
      adset: input.adset || "", adName: input.adName || "", landingPage: input.landingPage || "", utmSource: input.utmSource || "",
      utmMedium: input.utmMedium || "", utmCampaign: input.utmCampaign || "", utmContent: input.utmContent || "", utmTerm: input.utmTerm || "", clickId: input.clickId || "",
      assignedTo, assignedName: assignee?.name || "Belum dibagikan", statusId: status.id, statusName: status.name, statusSlug: status.slug, statusColor: status.color,
      potentialValue: input.potentialValue || null, dealValue: null, nextFollowup: input.nextFollowup || null, lostReason: "", createdAt: now, updatedAt: now
    };
    store.leads.unshift(lead);
    store.history.push({ id: store.ids.history++, leadId: lead.id, fromStatus: "—", toStatus: status.name, changedAt: now, userName: actor.name });
    return { lead, duplicate: false };
  }
  const pool = getPool();
  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();
    const [contactRows] = await connection.execute<RowDataPacket[]>("SELECT id FROM contacts WHERE normalized_whatsapp=? FOR UPDATE", [phone]);
    let contactId: number;
    if (contactRows[0]) {
      contactId = Number(contactRows[0].id);
      await connection.execute("UPDATE contacts SET name=?,whatsapp=?,city=? WHERE id=?", [input.name, phone, input.city || null, contactId]);
    } else {
      const [result] = await connection.execute<ResultSetHeader>("INSERT INTO contacts (name,whatsapp,normalized_whatsapp,city) VALUES (?,?,?,?)", [input.name, phone, phone, input.city || null]);
      contactId = result.insertId;
    }
    const [duplicates] = await connection.execute<RowDataPacket[]>("SELECT id FROM leads WHERE contact_id=? AND brand_id=?", [contactId,input.brandId]);
    if (duplicates[0]) {
      await connection.rollback();
      const detail = await getLeadDetail(Number(duplicates[0].id), actor);
      if (!detail) throw new Error("Kontak ini sudah tercatat untuk brand yang sama");
      return { lead: detail.lead, duplicate: true };
    }
    const statusId = input.statusId || 1;
    const [result] = await connection.execute<ResultSetHeader>(`INSERT INTO leads (contact_id,brand_id,package_interest,budget,business_location,needs,source,campaign_id,campaign_name,adset,ad_name,landing_page,utm_source,utm_medium,utm_campaign,utm_content,utm_term,click_id,assigned_to,status_id,potential_value,next_followup,created_by) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`, [contactId,input.brandId,input.packageInterest||null,input.budget||null,input.businessLocation||null,input.needs||null,input.source,input.campaignId||null,input.campaignName||null,input.adset||null,input.adName||null,input.landingPage||null,input.utmSource||null,input.utmMedium||null,input.utmCampaign||null,input.utmContent||null,input.utmTerm||null,input.clickId||null,assignedTo,statusId,input.potentialValue||null,input.nextFollowup?new Date(input.nextFollowup):null,actor.id]);
    await connection.execute("INSERT INTO status_history (lead_id,from_status_id,to_status_id,changed_by) VALUES (?,NULL,?,?)", [result.insertId,statusId,actor.id]);
    if (assignedTo) await connection.execute("UPDATE users SET last_assigned_at=NOW() WHERE id=?", [assignedTo]);
    await connection.commit();
    const detail = await getLeadDetail(result.insertId, actor);
    return { lead: detail!.lead, duplicate: false };
  } catch (error) { await connection.rollback(); throw error; } finally { connection.release(); }
}

export async function updateLead(id: number, changes: Record<string, unknown>, actor: User) {
  const detail = await getLeadDetail(id, actor);
  if (!detail) throw new Error("Lead tidak ditemukan atau tidak dapat diakses");
  const old = detail.lead;
  if (actor.role === "LEAD_AE" && old.assignedTo !== actor.id) throw new Error("Lead tim tersedia dalam mode pantau dan hanya dapat diperbarui oleh AE penanggung jawab");
  const allowedForAe = ["statusId","potentialValue","dealValue","nextFollowup","lostReason"];
  if (["AE","LEAD_AE"].includes(actor.role) && Object.keys(changes).some((key) => !allowedForAe.includes(key))) throw new Error("Anda tidak boleh mengubah field tersebut");
  if (isDemoMode()) {
    const store = getDemoStore(); const lead = store.leads.find((l) => l.id === id)!;
    if (changes.statusId && Number(changes.statusId) !== lead.statusId) {
      const next = store.statuses.find((s) => s.id === Number(changes.statusId))!;
      store.history.push({ id: store.ids.history++, leadId: id, fromStatus: lead.statusName, toStatus: next.name, changedAt: new Date().toISOString(), userName: actor.name });
      Object.assign(lead, { statusId: next.id, statusName: next.name, statusSlug: next.slug, statusColor: next.color });
    }
    if (changes.assignedTo !== undefined) { const assignee = store.users.find((u) => u.id === Number(changes.assignedTo)); lead.assignedTo = changes.assignedTo ? Number(changes.assignedTo) : null; lead.assignedName = assignee?.name || "Belum dibagikan"; }
    if (actor.role === "ADMIN") {
      if (changes.whatsapp) {
        const phone=normalizePhone(String(changes.whatsapp));
        const targetBrand=Number(changes.brandId||lead.brandId);
        const collision=store.leads.find((item)=>item.id!==id&&normalizePhone(item.whatsapp)===phone&&item.brandId===targetBrand);
        if(collision)throw new Error("Nomor WhatsApp sudah tercatat untuk brand tersebut");
        lead.whatsapp=phone;
      }
      if (changes.brandId) { const brand=store.brands.find((item)=>item.id===Number(changes.brandId)); if(!brand)throw new Error("Brand tidak ditemukan"); Object.assign(lead,{brandId:brand.id,brandName:brand.name,brandColor:brand.color,brandLogoUrl:brand.logoUrl}); }
      if (changes.campaignId !== undefined) { const campaign=store.campaigns.find((item)=>item.id===Number(changes.campaignId)); lead.campaignId=changes.campaignId?Number(changes.campaignId):null; lead.campaignName=campaign?.name||String(changes.campaignName||""); }
      for (const key of ["name","city","packageInterest","businessLocation","needs","source","adset","adName","landingPage","utmSource","utmMedium","utmCampaign","utmContent","utmTerm","clickId"] as const) if (changes[key] !== undefined) (lead as unknown as Record<string, unknown>)[key] = String(changes[key]||"");
      if(changes.budget!==undefined)lead.budget=changes.budget==null||changes.budget===""?null:Number(changes.budget);
    }
    for (const key of ["potentialValue","dealValue","nextFollowup","lostReason"] as const) if (changes[key] !== undefined) (lead as unknown as Record<string, unknown>)[key] = changes[key] === "" ? null : changes[key];
    lead.updatedAt = new Date().toISOString(); return lead;
  }
  const columns: Record<string,string> = { statusId:"status_id",assignedTo:"assigned_to",potentialValue:"potential_value",dealValue:"deal_value",nextFollowup:"next_followup",lostReason:"lost_reason",brandId:"brand_id",packageInterest:"package_interest",budget:"budget",businessLocation:"business_location",needs:"needs",source:"source",campaignId:"campaign_id",campaignName:"campaign_name",adset:"adset",adName:"ad_name",landingPage:"landing_page",utmSource:"utm_source",utmMedium:"utm_medium",utmCampaign:"utm_campaign",utmContent:"utm_content",utmTerm:"utm_term",clickId:"click_id" };
  const keys = Object.keys(changes).filter((key) => columns[key]);
  const contactKeys = actor.role === "ADMIN" ? ["name","whatsapp","city"].filter((key)=>changes[key]!==undefined) : [];
  if (!keys.length&&!contactKeys.length) return old;
  const connection = await getPool().getConnection();
  try {
    await connection.beginTransaction();
    const sqlValues: Array<string | number | Date | null> = keys.map((key) => {
      const value = changes[key];
      if (value == null || value === "") return null;
      if (key === "nextFollowup") return new Date(String(value));
      return typeof value === "number" ? value : String(value);
    });
    if(keys.length)await connection.execute(`UPDATE leads SET ${keys.map((k) => `${columns[k]}=?`).join(",")} WHERE id=?`, [...sqlValues,id]);
    if(contactKeys.length){
      const contactColumns:Record<string,string>={name:"name",whatsapp:"whatsapp",city:"city"};
      const values=contactKeys.map((key)=>key==="whatsapp"?normalizePhone(String(changes[key])):String(changes[key]||""));
      const setParts=contactKeys.map((key)=>`${contactColumns[key]}=?`);
      if(contactKeys.includes("whatsapp")){setParts.push("normalized_whatsapp=?");values.push(normalizePhone(String(changes.whatsapp)));}
      await connection.execute(`UPDATE contacts SET ${setParts.join(",")} WHERE id=?`,[...values,old.contactId]);
    }
    if (changes.statusId && Number(changes.statusId) !== old.statusId) await connection.execute("INSERT INTO status_history (lead_id,from_status_id,to_status_id,changed_by) VALUES (?,?,?,?)", [id,old.statusId,Number(changes.statusId),actor.id]);
    await connection.commit();
  } catch (error) { await connection.rollback(); throw error; } finally { connection.release(); }
  return (await getLeadDetail(id, actor))!.lead;
}

export async function addActivity(leadId: number, input: { type: string; note: string; occurredAt?: string; nextFollowup?: string | null }, actor: User) {
  const detail = await getLeadDetail(leadId, actor);
  if (!detail) throw new Error("Lead tidak ditemukan atau tidak dapat diakses");
  if (actor.role === "LEAD_AE" && detail.lead.assignedTo !== actor.id) throw new Error("Lead tim tersedia dalam mode pantau dan hanya dapat diperbarui oleh AE penanggung jawab");
  const occurredAt = input.occurredAt ? new Date(input.occurredAt).toISOString() : new Date().toISOString();
  if (isDemoMode()) {
    const store = getDemoStore();
    const activity: Activity = { id: store.ids.activity++, leadId, type: input.type, note: input.note, occurredAt, nextFollowup: input.nextFollowup || null, userName: actor.name };
    store.activities.push(activity);
    if (input.nextFollowup) { const lead = store.leads.find((l) => l.id === leadId)!; lead.nextFollowup = input.nextFollowup; lead.updatedAt = new Date().toISOString(); }
    return activity;
  }
  const [result] = await getPool().execute<ResultSetHeader>("INSERT INTO activities (lead_id,user_id,type,note,occurred_at,next_followup) VALUES (?,?,?,?,?,?)", [leadId,actor.id,input.type,input.note,new Date(occurredAt),input.nextFollowup?new Date(input.nextFollowup):null]);
  if (input.nextFollowup) await getPool().execute("UPDATE leads SET next_followup=? WHERE id=?", [new Date(input.nextFollowup),leadId]);
  return { id: result.insertId, leadId, type: input.type, note: input.note, occurredAt, nextFollowup: input.nextFollowup || null, userName: actor.name };
}

export interface LeadReportInput {
  statusId: number;
  assignedTo?: number | null;
  potentialValue?: number | null;
  dealValue?: number | null;
  lostReason?: string;
  type: string;
  note: string;
  occurredAt?: string;
  nextFollowup?: string | null;
}

export async function saveLeadReport(leadId: number, input: LeadReportInput, actor: User) {
  const detail=await getLeadDetail(leadId,actor);
  if(!detail)throw new Error("Lead tidak ditemukan atau tidak dapat diakses");
  if(actor.role==="LEAD_AE"&&detail.lead.assignedTo!==actor.id)throw new Error("Lead tim tersedia dalam mode pantau dan hanya dapat diperbarui oleh AE penanggung jawab");
  const status=(await getMeta()).statuses.find((item)=>item.id===input.statusId&&item.active);
  if(!status)throw new Error("Status lead tidak valid");
  const occurredAt=input.occurredAt?new Date(input.occurredAt):new Date();
  if(Number.isNaN(occurredAt.getTime()))throw new Error("Waktu aktivitas tidak valid");
  const terminal=terminalStatuses.has(status.slug);
  const nextFollowup=terminal?null:(input.nextFollowup?new Date(input.nextFollowup):null);
  if(!terminal&&!nextFollowup)throw new Error("Jadwal follow-up berikutnya wajib diisi untuk lead yang masih aktif");
  if(nextFollowup&&Number.isNaN(nextFollowup.getTime()))throw new Error("Jadwal follow-up tidak valid");
  if(nextFollowup&&nextFollowup<=occurredAt)throw new Error("Jadwal follow-up harus setelah waktu aktivitas");
  if(!input.note.trim())throw new Error("Hasil percakapan atau catatan wajib diisi");

  if(isDemoMode()){
    const store=getDemoStore();
    const lead=store.leads.find((item)=>item.id===leadId)!;
    if(input.statusId!==lead.statusId){
      store.history.push({id:store.ids.history++,leadId,fromStatus:lead.statusName,toStatus:status.name,changedAt:new Date().toISOString(),userName:actor.name});
      Object.assign(lead,{statusId:status.id,statusName:status.name,statusSlug:status.slug,statusColor:status.color});
    }
    if(actor.role==="ADMIN"&&input.assignedTo!==undefined){
      const assignee=store.users.find((item)=>item.id===input.assignedTo);
      lead.assignedTo=input.assignedTo||null;
      lead.assignedName=assignee?.name||"Belum dibagikan";
    }
    lead.potentialValue=input.potentialValue??null;
    lead.dealValue=input.dealValue??null;
    lead.lostReason=input.lostReason||"";
    lead.nextFollowup=nextFollowup?.toISOString()||null;
    lead.updatedAt=new Date().toISOString();
    store.activities.push({id:store.ids.activity++,leadId,type:input.type,note:input.note.trim(),occurredAt:occurredAt.toISOString(),nextFollowup:lead.nextFollowup,userName:actor.name});
    return getLeadDetail(leadId,actor);
  }

  const connection=await getPool().getConnection();
  try{
    await connection.beginTransaction();
    const assignedTo=actor.role==="ADMIN"&&input.assignedTo!==undefined?input.assignedTo:detail.lead.assignedTo;
    await connection.execute("UPDATE leads SET status_id=?,assigned_to=?,potential_value=?,deal_value=?,lost_reason=?,next_followup=? WHERE id=?",[input.statusId,assignedTo,input.potentialValue??null,input.dealValue??null,input.lostReason||null,nextFollowup,leadId]);
    if(input.statusId!==detail.lead.statusId)await connection.execute("INSERT INTO status_history (lead_id,from_status_id,to_status_id,changed_by) VALUES (?,?,?,?)",[leadId,detail.lead.statusId,input.statusId,actor.id]);
    await connection.execute("INSERT INTO activities (lead_id,user_id,type,note,occurred_at,next_followup) VALUES (?,?,?,?,?,?)",[leadId,actor.id,input.type,input.note.trim(),occurredAt,nextFollowup]);
    if(actor.role==="ADMIN"&&assignedTo)await connection.execute("UPDATE users SET last_assigned_at=NOW() WHERE id=?",[assignedTo]);
    await connection.commit();
  }catch(error){await connection.rollback();throw error;}finally{connection.release();}
  return getLeadDetail(leadId,actor);
}

const builtInChatTemplates:ChatTemplate[]=[
  {id:-1,userId:null,name:"Sapaan awal",category:"Greeting",body:"Halo {nama}, saya {ae} dari tim kemitraan {brand}. Terima kasih sudah menghubungi kami. Boleh saya bantu jelaskan informasi kemitraannya?",builtIn:true},
  {id:-2,userId:null,name:"Follow-up informasi",category:"Follow Up",body:"Halo {nama}, saya {ae}. Saya ingin menindaklanjuti informasi kemitraan {brand} yang sebelumnya sudah kami sampaikan. Apakah ada yang ingin ditanyakan?",builtIn:true},
  {id:-3,userId:null,name:"Informasi promosi",category:"Promosi",body:"Halo {nama}, ada informasi terbaru mengenai program kemitraan {brand} yang mungkin cocok untuk Anda. Apakah boleh saya kirimkan detailnya?",builtIn:true}
];

export async function getChatTemplates(actor:User):Promise<ChatTemplate[]>{
  if(isDemoMode())return [...builtInChatTemplates,...getDemoStore().chatTemplates.filter((item)=>item.userId===actor.id).map((item)=>({...item}))];
  const [rows]=await getPool().execute<RowDataPacket[]>("SELECT id,user_id userId,name,category,body FROM chat_templates WHERE user_id=? ORDER BY category,name",[actor.id]);
  return [...builtInChatTemplates,...rows.map((row)=>({id:Number(row.id),userId:Number(row.userId),name:String(row.name),category:String(row.category),body:String(row.body),builtIn:false}))];
}

export async function createChatTemplate(input:{name:string;category:string;body:string},actor:User):Promise<ChatTemplate>{
  const name=input.name.trim(),category=input.category.trim(),body=input.body.trim();
  if(!name||!category||!body)throw new Error("Nama, kategori, dan isi template wajib diisi");
  if(isDemoMode()){
    const store=getDemoStore();
    if(store.chatTemplates.some((item)=>item.userId===actor.id&&item.name.toLowerCase()===name.toLowerCase()))throw new Error("Nama template sudah digunakan");
    const template={id:store.ids.template++,userId:actor.id,name,category,body,builtIn:false};
    store.chatTemplates.push(template);
    return template;
  }
  try{
    const [result]=await getPool().execute<ResultSetHeader>("INSERT INTO chat_templates (user_id,name,category,body) VALUES (?,?,?,?)",[actor.id,name,category,body]);
    return {id:result.insertId,userId:actor.id,name,category,body,builtIn:false};
  }catch(error){if(error instanceof Error&&error.message.includes("Duplicate"))throw new Error("Nama template sudah digunakan");throw error;}
}

export async function deleteChatTemplate(id:number,actor:User){
  if(isDemoMode()){
    const store=getDemoStore(),index=store.chatTemplates.findIndex((item)=>item.id===id&&item.userId===actor.id);
    if(index<0)throw new Error("Template tidak ditemukan");
    store.chatTemplates.splice(index,1);return;
  }
  const [result]=await getPool().execute<ResultSetHeader>("DELETE FROM chat_templates WHERE id=? AND user_id=?",[id,actor.id]);
  if(!result.affectedRows)throw new Error("Template tidak ditemukan");
}

export interface AuctionFilters { q?:string; brand?:string; reason?:string }

function auctionReasons(lead:Pick<Lead,"statusSlug"|"assignedTo">,owner?:Pick<User,"active">):AuctionReason[]{
  const reasons:AuctionReason[]=[];
  if(["lost","drop"].includes(lead.statusSlug))reasons.push("LOST");
  if(lead.assignedTo!=null&&owner&&!owner.active&&!["deal","tidak-valid"].includes(lead.statusSlug))reasons.push("INACTIVE_AE");
  return reasons;
}

export async function listAuctionLeads(_actor:User,filters:AuctionFilters={}):Promise<AuctionLead[]>{
  if(isDemoMode()){
    const store=getDemoStore(),q=filters.q?.trim().toLowerCase();
    return store.leads.flatMap((lead)=>{
      const owner=store.users.find((user)=>user.id===lead.assignedTo);
      const reasons=auctionReasons(lead,owner);
      if(!reasons.length)return [];
      if(filters.reason==="lost"&&!reasons.includes("LOST"))return [];
      if(filters.reason==="inactive"&&!reasons.includes("INACTIVE_AE"))return [];
      if(filters.brand&&String(lead.brandId)!==filters.brand)return [];
      if(q&&!`${lead.name} ${lead.city} ${lead.brandName} ${lead.packageInterest}`.toLowerCase().includes(q))return [];
      const lastActivity=store.activities.filter((activity)=>activity.leadId===lead.id).sort((a,b)=>b.occurredAt.localeCompare(a.occurredAt))[0];
      return [{id:lead.id,name:lead.name,city:lead.city,brandId:lead.brandId,brandName:lead.brandName,brandColor:lead.brandColor,brandLogoUrl:lead.brandLogoUrl,packageInterest:lead.packageInterest,source:lead.source,potentialValue:lead.potentialValue,previousAssigneeId:lead.assignedTo,previousAssigneeName:lead.assignedName,statusId:lead.statusId,statusName:lead.statusName,statusSlug:lead.statusSlug,reasons,enteredAt:lead.enteredAt,updatedAt:lead.updatedAt,lastActivityAt:lastActivity?.occurredAt||null}];
    }).sort((a,b)=>a.updatedAt.localeCompare(b.updatedAt));
  }
  const where=["(ps.slug IN ('lost','drop') OR (l.assigned_to IS NOT NULL AND u.active=FALSE AND ps.slug NOT IN ('deal','tidak-valid')))"],params:Array<string|number>=[];
  if(filters.q){where.push("(c.name LIKE ? OR c.city LIKE ? OR b.name LIKE ? OR l.package_interest LIKE ?)");const q=`%${filters.q}%`;params.push(q,q,q,q);}
  if(filters.brand){where.push("l.brand_id=?");params.push(filters.brand);}
  if(filters.reason==="lost")where.push("ps.slug IN ('lost','drop')");
  if(filters.reason==="inactive")where.push("l.assigned_to IS NOT NULL AND u.active=FALSE AND ps.slug NOT IN ('deal','tidak-valid')");
  const [rows]=await getPool().execute<RowDataPacket[]>(`SELECT l.id,c.name,COALESCE(c.city,'') city,l.brand_id brandId,b.name brandName,b.color brandColor,COALESCE(b.logo_url,'') brandLogoUrl,COALESCE(l.package_interest,'') packageInterest,l.source,l.potential_value potentialValue,l.assigned_to previousAssigneeId,COALESCE(u.name,'Belum dibagikan') previousAssigneeName,l.status_id statusId,ps.name statusName,ps.slug statusSlug,l.entered_at enteredAt,l.updated_at updatedAt,la.lastActivityAt,ps.slug IN ('lost','drop') isLost,(l.assigned_to IS NOT NULL AND u.active=FALSE AND ps.slug NOT IN ('deal','tidak-valid')) isInactive FROM leads l JOIN contacts c ON c.id=l.contact_id JOIN brands b ON b.id=l.brand_id JOIN pipeline_statuses ps ON ps.id=l.status_id LEFT JOIN users u ON u.id=l.assigned_to LEFT JOIN (SELECT lead_id,MAX(occurred_at) lastActivityAt FROM activities GROUP BY lead_id) la ON la.lead_id=l.id WHERE ${where.join(" AND ")} ORDER BY l.updated_at ASC LIMIT 500`,params);
  return rows.map((row)=>({id:Number(row.id),name:String(row.name),city:String(row.city||""),brandId:Number(row.brandId),brandName:String(row.brandName),brandColor:String(row.brandColor),brandLogoUrl:String(row.brandLogoUrl||""),packageInterest:String(row.packageInterest||""),source:String(row.source),potentialValue:row.potentialValue==null?null:Number(row.potentialValue),previousAssigneeId:row.previousAssigneeId==null?null:Number(row.previousAssigneeId),previousAssigneeName:String(row.previousAssigneeName),statusId:Number(row.statusId),statusName:String(row.statusName),statusSlug:String(row.statusSlug),reasons:[...(bool(row.isLost)?["LOST" as const]:[]),...(bool(row.isInactive)?["INACTIVE_AE" as const]:[])],enteredAt:dateIso(row.enteredAt)!,updatedAt:dateIso(row.updatedAt)!,lastActivityAt:dateIso(row.lastActivityAt)}));
}

export async function getAuctionSummary(actor:User,availableLeads?:AuctionLead[]):Promise<AuctionSummary>{
  const leads=availableLeads||await listAuctionLeads(actor);
  const {day,start,end}=jakartaDayBounds();
  let claimedToday=0;
  if(isDemoMode())claimedToday=getDemoStore().auctionClaims.filter((claim)=>claim.claimedBy===actor.id&&new Date(claim.claimedAt)>=start&&new Date(claim.claimedAt)<=end).length;
  else {
    const [rows]=await getPool().execute<RowDataPacket[]>("SELECT COUNT(*) count FROM lead_auction_claims WHERE claimed_by=? AND claimed_at>=? AND claimed_at<=?",[actor.id,start,end]);
    claimedToday=Number(rows[0]?.count||0);
  }
  return {available:leads.length,lost:leads.filter((lead)=>lead.reasons.includes("LOST")).length,inactiveAe:leads.filter((lead)=>lead.reasons.includes("INACTIVE_AE")).length,claimedToday,day};
}

const auctionClaimRoles:Role[]=["ADMIN","AE","LEAD_AE"];

export async function claimAuctionLead(leadId:number,actor:User){
  if(!auctionClaimRoles.includes(actor.role))throw new Error("Akun ini hanya dapat memantau obral data lama");
  if(isDemoMode()){
    const store=getDemoStore(),lead=store.leads.find((item)=>item.id===leadId);
    if(!lead)throw new Error("Data lama tidak ditemukan");
    const owner=store.users.find((user)=>user.id===lead.assignedTo),reasons=auctionReasons(lead,owner);
    if(!reasons.length)throw new Error("Data ini baru saja diambil pengguna lain");
    const freshStatus=store.statuses.find((status)=>status.slug==="baru");
    if(!freshStatus)throw new Error("Status Baru tidak tersedia");
    const previousAssignedTo=lead.assignedTo,previousStatusId=lead.statusId,previousStatusName=lead.statusName,now=new Date().toISOString();
    store.auctionClaims.push({id:store.ids.auctionClaim++,leadId,claimedBy:actor.id,previousAssignedTo,previousStatusId,reason:reasons.join("+"),claimedAt:now});
    if(previousStatusId!==freshStatus.id)store.history.push({id:store.ids.history++,leadId,fromStatus:previousStatusName,toStatus:freshStatus.name,changedAt:now,userName:actor.name});
    Object.assign(lead,{assignedTo:actor.id,assignedName:actor.name,statusId:freshStatus.id,statusName:freshStatus.name,statusSlug:freshStatus.slug,statusColor:freshStatus.color,dealValue:null,nextFollowup:null,lostReason:"",updatedAt:now});
    return {leadId,name:lead.name};
  }
  const connection=await getPool().getConnection();
  try{
    await connection.beginTransaction();
    const [rows]=await connection.execute<RowDataPacket[]>("SELECT l.id,l.assigned_to assignedTo,l.status_id statusId,ps.slug statusSlug,c.name,u.active assigneeActive FROM leads l JOIN contacts c ON c.id=l.contact_id JOIN pipeline_statuses ps ON ps.id=l.status_id LEFT JOIN users u ON u.id=l.assigned_to WHERE l.id=? FOR UPDATE",[leadId]);
    const row=rows[0];if(!row)throw new Error("Data lama tidak ditemukan");
    const isLost=["lost","drop"].includes(String(row.statusSlug));
    const isInactive=row.assignedTo!=null&&!bool(row.assigneeActive)&&!["deal","tidak-valid"].includes(String(row.statusSlug));
    if(!isLost&&!isInactive)throw new Error("Data ini baru saja diambil pengguna lain");
    const [statusRows]=await connection.execute<RowDataPacket[]>("SELECT id FROM pipeline_statuses WHERE slug='baru' AND active=TRUE LIMIT 1");
    if(!statusRows[0])throw new Error("Status Baru tidak tersedia");
    const freshStatusId=Number(statusRows[0].id),previousStatusId=Number(row.statusId),previousAssignedTo=row.assignedTo==null?null:Number(row.assignedTo),reason=[isLost?"LOST":"",isInactive?"INACTIVE_AE":""].filter(Boolean).join("+");
    await connection.execute("INSERT INTO lead_auction_claims (lead_id,claimed_by,previous_assigned_to,previous_status_id,reason) VALUES (?,?,?,?,?)",[leadId,actor.id,previousAssignedTo,previousStatusId,reason]);
    await connection.execute("UPDATE leads SET assigned_to=?,status_id=?,deal_value=NULL,next_followup=NULL,lost_reason=NULL WHERE id=?",[actor.id,freshStatusId,leadId]);
    if(previousStatusId!==freshStatusId)await connection.execute("INSERT INTO status_history (lead_id,from_status_id,to_status_id,changed_by) VALUES (?,?,?,?)",[leadId,previousStatusId,freshStatusId,actor.id]);
    await connection.execute("UPDATE users SET last_assigned_at=NOW() WHERE id=?",[actor.id]);
    await connection.commit();
    return {leadId,name:String(row.name)};
  }catch(error){await connection.rollback();throw error;}finally{connection.release();}
}

export async function getDashboard(user: User, filters: LeadFilters = {}): Promise<DashboardData> {
  const leads = await listLeads(user, { ...filters, limit: 2000 });
  const {start,end}=jakartaDayBounds();
  const deal = leads.filter((l) => l.statusSlug === "deal");
  const terminal = new Set(["lost","tidak-valid"]);
  const funnelStatuses = (await getMeta()).statuses.filter((s) => s.active && !terminal.has(s.slug));
  let firstActivities = new Map<number,string>();
  let activityCounts = new Map<number,{ activityCount: number; followupCount: number }>();
  if (isDemoMode()) {
    const demoUsers=getDemoStore().users;
    for (const lead of leads) {
      const first = getDemoStore().activities.filter((a) => a.leadId === lead.id).sort((a,b) => a.occurredAt.localeCompare(b.occurredAt))[0];
      if (first) firstActivities.set(lead.id,first.occurredAt);
    }
    for (const activity of getDemoStore().activities.filter((item)=>leads.some((lead)=>lead.id===item.leadId))) {
      const activityUser=demoUsers.find((member)=>member.name===activity.userName);
      if (!activityUser) continue;
      const current=activityCounts.get(activityUser.id)||{activityCount:0,followupCount:0};
      current.activityCount++; if(activity.nextFollowup)current.followupCount++;
      activityCounts.set(activityUser.id,current);
    }
  } else if (leads.length) {
    const ids=leads.map((lead)=>lead.id);
    const placeholders=ids.map(()=>"?").join(",");
    const [[firstRows],[countRows]]=await Promise.all([
      getPool().execute<RowDataPacket[]>(`SELECT lead_id leadId,MIN(occurred_at) firstAt FROM activities WHERE lead_id IN (${placeholders}) GROUP BY lead_id`,ids),
      getPool().execute<RowDataPacket[]>(`SELECT user_id userId,COUNT(*) activityCount,SUM(next_followup IS NOT NULL) followupCount FROM activities WHERE lead_id IN (${placeholders}) GROUP BY user_id`,ids)
    ]);
    firstActivities=new Map(firstRows.map((row)=>[Number(row.leadId),dateIso(row.firstAt)!]));
    activityCounts=new Map(countRows.map((row)=>[Number(row.userId),{activityCount:Number(row.activityCount),followupCount:Number(row.followupCount)}]));
  }
  const users = (await getMeta()).users.filter((u) => ["AE","LEAD_AE"].includes(u.role));
  return {
    total: leads.length,
    contacted: leads.filter((l) => l.statusSlug !== "baru" && l.statusSlug !== "tidak-valid").length,
    meeting: leads.filter((l) => ["meeting-dijadwalkan","penawaran-dikirim","negosiasi","deal"].includes(l.statusSlug)).length,
    deals: deal.length,
    lost: leads.filter((l) => l.statusSlug === "lost").length,
    overdue: leads.filter((l) => l.nextFollowup && new Date(l.nextFollowup) < start && !terminalStatuses.has(l.statusSlug)).length,
    followupDue: leads.filter((l) => l.nextFollowup && new Date(l.nextFollowup) <= end && !terminalStatuses.has(l.statusSlug)).length,
    uncontacted: leads.filter((l) => !firstActivities.has(l.id)).length,
    conversion: leads.length ? deal.length / leads.length * 100 : 0,
    dealValue: deal.reduce((sum,l) => sum + (l.dealValue || l.potentialValue || 0),0),
    funnel: funnelStatuses.map((s) => ({ name: s.name, count: leads.filter((l) => l.statusId === s.id).length, color: s.color })),
    bySource: Array.from(new Set(leads.map((l) => l.source))).map((name) => ({ name, count: leads.filter((l) => l.source === name).length })).sort((a,b) => b.count-a.count),
    byBrand: Array.from(new Set(leads.map((l) => l.brandId))).map((id) => { const found = leads.find((l) => l.brandId === id)!; return { name: found.brandName, color: found.brandColor, logoUrl:found.brandLogoUrl, count: leads.filter((l) => l.brandId === id).length, deals: leads.filter((l) => l.brandId === id && l.statusSlug === "deal").length }; }),
    aePerformance: users.map((u) => { const owned = leads.filter((l) => l.assignedTo === u.id); const response = owned.flatMap((lead) => { const first=firstActivities.get(lead.id); return first?[Math.max(0,(new Date(first).getTime()-new Date(lead.enteredAt).getTime())/60000)]:[]; }); const counts=activityCounts.get(u.id)||{activityCount:0,followupCount:0}; return { id:u.id,name:u.name,leads:owned.length,deals:owned.filter((l) => l.statusSlug === "deal").length,value:owned.filter((l) => l.statusSlug === "deal").reduce((s,l) => s+(l.dealValue||0),0),responseMinutes:response.length?Math.round(response.reduce((s,n)=>s+n,0)/response.length):null,...counts }; }),
    recentLeads: leads.slice(0,5),
    dueLeads: leads.filter((l) => l.nextFollowup && !["deal","lost","tidak-valid"].includes(l.statusSlug)).sort((a,b) => a.nextFollowup!.localeCompare(b.nextFollowup!)).slice(0,6)
  };
}

export async function getCampaignMetrics(user: User, filters: LeadFilters = {}): Promise<CampaignMetric[]> {
  const leads = await listLeads(user,{...filters,limit:2000},true);
  const meta = await getMeta();
  if (isDemoMode()) return meta.campaigns.map((campaign) => { const owned=leads.filter((l)=>l.campaignId===campaign.id); const deals=owned.filter((l)=>l.statusSlug==="deal").length; const costs=getDemoStore().campaignCosts.filter((cost)=>cost.campaignId===campaign.id&&(!filters.from||cost.date>=filters.from)&&(!filters.to||cost.date<=filters.to)); const cost=costs.length?costs.reduce((sum,item)=>sum+item.amount,0):null; return {id:campaign.id,name:campaign.name,source:campaign.source,leads:owned.length,deals,cost,cpl:cost!=null&&owned.length?cost/owned.length:null,costPerDeal:cost!=null&&deals?cost/deals:null}; });
  const where=["1=1"],params:string[]=[];
  if(filters.from){where.push("cc.period_end>=?");params.push(filters.from)} if(filters.to){where.push("cc.period_start<=?");params.push(filters.to)}
  const [rows]=await getPool().execute<RowDataPacket[]>(`SELECT cp.id,COALESCE(SUM(cc.amount),0) cost,COUNT(cc.id) entries FROM campaigns cp LEFT JOIN campaign_costs cc ON cc.campaign_id=cp.id AND ${where.join(" AND ")} GROUP BY cp.id`,params);
  const costMap=new Map(rows.map(r=>[Number(r.id),{cost:Number(r.cost),entries:Number(r.entries)}]));
  return meta.campaigns.map((campaign)=>{const owned=leads.filter(l=>l.campaignId===campaign.id);const deals=owned.filter(l=>l.statusSlug==="deal").length;const costData=costMap.get(campaign.id);const cost=costData?.entries?costData.cost:null;return{id:campaign.id,name:campaign.name,source:campaign.source,leads:owned.length,deals,cost,cpl:cost!=null&&owned.length?cost/owned.length:null,costPerDeal:cost!=null&&deals?cost/deals:null};});
}

export async function getTeamOverview(user: User, filters: LeadFilters = {}): Promise<{ members: TeamMemberProgress[]; leads: Lead[] }> {
  if (!["ADMIN","LEAD_AE"].includes(user.role)) throw new Error("Tidak diizinkan melihat tim AE");
  const [meta, visibleLeads]=await Promise.all([getMeta(),listLeads(user,{...filters,limit:2000})]);
  const teamUsers=user.role==="ADMIN"
    ? meta.users.filter((member)=>member.active&&["AE","LEAD_AE"].includes(member.role))
    : meta.users.filter((member)=>member.active&&(member.id===user.id||member.managerId===user.id));
  const allowedIds=new Set(teamUsers.map((member)=>member.id));
  const leads=visibleLeads.filter((lead)=>lead.assignedTo!=null&&allowedIds.has(lead.assignedTo));
  const now=Date.now();
  const members=teamUsers.map((member)=>{
    const owned=leads.filter((lead)=>lead.assignedTo===member.id);
    const deals=owned.filter((lead)=>lead.statusSlug==="deal").length;
    return {id:member.id,name:member.name,role:member.role,total:owned.length,contacted:owned.filter((lead)=>!["baru","tidak-valid"].includes(lead.statusSlug)).length,interested:owned.filter((lead)=>["tertarik","meeting-dijadwalkan","penawaran-dikirim","negosiasi","deal"].includes(lead.statusSlug)).length,meetings:owned.filter((lead)=>["meeting-dijadwalkan","penawaran-dikirim","negosiasi","deal"].includes(lead.statusSlug)).length,deals,overdue:owned.filter((lead)=>lead.nextFollowup&&new Date(lead.nextFollowup).getTime()<now&&!["deal","lost","tidak-valid"].includes(lead.statusSlug)).length,conversion:owned.length?deals/owned.length*100:0};
  });
  return {members,leads};
}

export async function saveSettings(input: Partial<AppSettings>, actor: User) {
  if (actor.role !== "ADMIN") throw new Error("Hanya admin yang dapat mengubah pengaturan");
  const allowed = ["companyName","siteName","teamName","autoAssign","timezone","logoUrl"] as const;
  if (isDemoMode()) { Object.assign(getDemoStore().settings, input); return getDemoStore().settings; }
  for (const key of allowed) if (input[key] !== undefined) await getPool().execute("INSERT INTO settings (setting_key,setting_value) VALUES (?,?) ON DUPLICATE KEY UPDATE setting_value=VALUES(setting_value)", [key,String(input[key])]);
  return getSettings();
}

export async function createAdminResource(resource: string, input: Record<string, unknown>, actor: User) {
  if (actor.role !== "ADMIN") throw new Error("Hanya admin yang dapat mengelola data master");
  if (isDemoMode()) {
    const store = getDemoStore();
    if (resource === "brand") { const item: Brand = { id:store.ids.brand++,name:String(input.name),color:String(input.color||"#1D6F64"),active:true,logoUrl:String(input.logoUrl||"") }; store.brands.push(item); return item; }
    if (resource === "status") { const item: PipelineStatus = { id:store.ids.status++,name:String(input.name),slug:String(input.slug),color:String(input.color||"#64748B"),position:store.statuses.length+1,active:true }; store.statuses.push(item); return item; }
    if (resource === "campaign") { const item: Campaign = { id:store.ids.campaign++,name:String(input.name),source:String(input.source),active:true }; store.campaigns.push(item); return item; }
    if (resource === "user") {
      const userInput=validateUserInput(input,true);
      if(store.users.some((member)=>member.email.toLowerCase()===userInput.email))throw new Error("Email sudah digunakan akun lain");
      const manager=store.users.find((member)=>member.id===userInput.managerId);
      const item = { id:store.ids.user++,name:userInput.name,email:userInput.email,role:userInput.role,active:true,managerId:userInput.managerId,managerName:manager?.name||"",passwordHash:await bcrypt.hash(userInput.password!,10) };
      store.users.push(item); return cleanUser(item);
    }
    if (resource === "cost") { const campaign=store.campaigns.find((item)=>item.id===Number(input.campaignId)); if(!campaign)throw new Error("Kampanye tidak ditemukan"); const date=String(input.date||input.periodStart); const existing=store.campaignCosts.find((item)=>item.campaignId===campaign.id&&item.date===date); if(existing){existing.amount=Number(input.amount);existing.notes=String(input.notes||"");return existing;} const item:DailyCampaignCost={id:store.ids.cost++,campaignId:campaign.id,campaignName:campaign.name,source:campaign.source,date,amount:Number(input.amount),notes:String(input.notes||""),createdByName:actor.name};store.campaignCosts.unshift(item);return item; }
    throw new Error("Resource tidak dikenali");
  }
  if (resource === "brand") { const [r] = await getPool().execute<ResultSetHeader>("INSERT INTO brands (name,color,logo_url) VALUES (?,?,?)", [String(input.name),String(input.color||"#1D6F64"),String(input.logoUrl||"")||null]); return { id:r.insertId,...input }; }
  if (resource === "status") { const [r] = await getPool().execute<ResultSetHeader>("INSERT INTO pipeline_statuses (name,slug,color,position) SELECT ?,?,?,COALESCE(MAX(position),0)+1 FROM pipeline_statuses", [String(input.name),String(input.slug),String(input.color||"#64748B")]); return { id:r.insertId,...input }; }
  if (resource === "campaign") { const [r] = await getPool().execute<ResultSetHeader>("INSERT INTO campaigns (name,source) VALUES (?,?)", [String(input.name),String(input.source)]); return { id:r.insertId,...input }; }
  if (resource === "user") {
    const userInput=validateUserInput(input,true);
    const hash = await bcrypt.hash(userInput.password!,12);
    try {
      const [r] = await getPool().execute<ResultSetHeader>("INSERT INTO users (name,email,password_hash,role,manager_id) VALUES (?,?,?,?,?)", [userInput.name,userInput.email,hash,userInput.role,userInput.managerId]);
      return { id:r.insertId,name:userInput.name,email:userInput.email,role:userInput.role,managerId:userInput.managerId,active:true };
    } catch(error) {
      if(isDuplicateEntry(error))throw new Error("Email sudah digunakan akun lain");
      throw error;
    }
  }
  if (resource === "cost") { const date=String(input.date||input.periodStart); const [r] = await getPool().execute<ResultSetHeader>("INSERT INTO campaign_costs (campaign_id,period_start,period_end,amount,notes,created_by) VALUES (?,?,?,?,?,?) ON DUPLICATE KEY UPDATE amount=VALUES(amount),notes=VALUES(notes),created_by=VALUES(created_by)", [Number(input.campaignId),date,date,Number(input.amount),String(input.notes||"")||null,actor.id]); return { id:r.insertId,...input,date }; }
  throw new Error("Resource tidak dikenali");
}

export async function updateAdminResource(resource: string, id: number, changes: Record<string, unknown>, actor: User) {
  if (actor.role !== "ADMIN") throw new Error("Hanya admin yang dapat mengelola data master");
  const allowed: Record<string,string[]> = { brand:["name","color","active","logoUrl"],status:["name","color","active"],campaign:["name","source","active"],user:["name","email","password","role","active","managerId"] };
  if (!allowed[resource]) throw new Error("Resource tidak dikenali");
  let filtered=Object.fromEntries(Object.entries(changes).filter(([key])=>allowed[resource].includes(key)));
  if (!Object.keys(filtered).length) throw new Error("Tidak ada perubahan yang valid");
  if(resource==="user"){
    if(!Number.isInteger(id)||id<1)throw new Error("Akun tidak valid");
    if(id===actor.id&&filtered.active===false)throw new Error("Akun yang sedang digunakan tidak dapat dinonaktifkan");
    if(id===actor.id&&filtered.role&&filtered.role!=="ADMIN")throw new Error("Peran akun admin yang sedang digunakan tidak dapat diubah");
    filtered=validateUserChanges(filtered);
  }
  if (isDemoMode()) {
    const store=getDemoStore();
    const collection=resource==="brand"?store.brands:resource==="status"?store.statuses:resource==="campaign"?store.campaigns:store.users;
    const item=collection.find((entry)=>entry.id===id) as unknown as Record<string,unknown> | undefined;
    if(!item)throw new Error("Data tidak ditemukan");
    if(resource==="user"){
      if(filtered.email&&store.users.some((member)=>member.id!==id&&member.email.toLowerCase()===String(filtered.email).toLowerCase()))throw new Error("Email sudah digunakan akun lain");
      if(filtered.password){item.passwordHash=await bcrypt.hash(String(filtered.password),10);delete filtered.password;}
    }
    Object.assign(item,filtered);if(resource==="user"&&"managerId" in filtered){const manager=store.users.find((member)=>member.id===Number(filtered.managerId));item.managerName=manager?.name||"";}if(resource==="brand"){for(const lead of store.leads.filter((entry)=>entry.brandId===id)){lead.brandName=String(item.name);lead.brandColor=String(item.color);lead.brandLogoUrl=String(item.logoUrl||"");}}return item;
  }
  const tables:Record<string,string>={brand:"brands",status:"pipeline_statuses",campaign:"campaigns",user:"users"};
  const columns:Record<string,string>={name:"name",email:"email",password:"password_hash",color:"color",active:"active",source:"source",role:"role",managerId:"manager_id",logoUrl:"logo_url"};
  const keys=Object.keys(filtered);
  const values:Array<string|number|boolean|null>=[];
  for(const key of keys){
    if(key==="password")values.push(await bcrypt.hash(String(filtered[key]),12));
    else if(key==="active")values.push(Boolean(filtered[key]));
    else if(key==="managerId")values.push(filtered[key]?Number(filtered[key]):null);
    else values.push(String(filtered[key]));
  }
  try {
    const [result]=await getPool().execute<ResultSetHeader>(`UPDATE ${tables[resource]} SET ${keys.map((key)=>`${columns[key]}=?`).join(",")} WHERE id=?`,[...values,id]);
    if(!result.affectedRows)throw new Error("Data tidak ditemukan");
  } catch(error) {
    if(isDuplicateEntry(error))throw new Error("Email sudah digunakan akun lain");
    throw error;
  }
  return {id,...filtered};
}

const USER_ROLES: Role[]=["ADMIN","AE","MANAGEMENT","LEAD_AE"];

function isDuplicateEntry(error: unknown) {
  return typeof error==="object"&&error!==null&&"code" in error&&(error as {code?:string}).code==="ER_DUP_ENTRY";
}

function validateUserInput(input: Record<string, unknown>, passwordRequired: boolean) {
  const name=String(input.name||"").trim();
  const email=String(input.email||"").trim().toLowerCase();
  const role=String(input.role||"") as Role;
  const password=String(input.password||"");
  if(name.length<2)throw new Error("Nama minimal 2 karakter");
  if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))throw new Error("Format email tidak valid");
  if(!USER_ROLES.includes(role))throw new Error("Peran akun tidak valid");
  if((passwordRequired||password)&&password.length<8)throw new Error("Kata sandi minimal 8 karakter");
  const managerId=role==="AE"&&input.managerId?Number(input.managerId):null;
  if(managerId!==null&&(!Number.isInteger(managerId)||managerId<1))throw new Error("Lead AE tidak valid");
  return {name,email,role,password:password||undefined,managerId};
}

function validateUserChanges(changes: Record<string, unknown>) {
  const result:Record<string,unknown>={...changes};
  if("name" in result){const name=String(result.name||"").trim();if(name.length<2)throw new Error("Nama minimal 2 karakter");result.name=name;}
  if("email" in result){const email=String(result.email||"").trim().toLowerCase();if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))throw new Error("Format email tidak valid");result.email=email;}
  if("role" in result){const role=String(result.role) as Role;if(!USER_ROLES.includes(role))throw new Error("Peran akun tidak valid");result.role=role;if(role!=="AE")result.managerId=null;}
  if("password" in result){const password=String(result.password||"");if(!password)delete result.password;else if(password.length<8)throw new Error("Kata sandi minimal 8 karakter");else result.password=password;}
  if("managerId" in result){const managerId=result.managerId?Number(result.managerId):null;if(managerId!==null&&(!Number.isInteger(managerId)||managerId<1))throw new Error("Lead AE tidak valid");result.managerId=managerId;}
  if("active" in result)result.active=Boolean(result.active);
  return result;
}

export async function deleteAdminUser(id: number, actor: User) {
  if(actor.role!=="ADMIN")throw new Error("Hanya admin yang dapat menghapus akun");
  if(!Number.isInteger(id)||id<1)throw new Error("Akun tidak valid");
  if(id===actor.id)throw new Error("Akun yang sedang digunakan tidak dapat dihapus");
  const deletedEmail=`deleted-${id}-${Date.now()}@deleted.local`;
  if(isDemoMode()){
    const store=getDemoStore();
    const target=store.users.find((member)=>member.id===id&&!member.email.startsWith("deleted-"));
    if(!target)throw new Error("Akun tidak ditemukan");
    target.email=deletedEmail;target.active=false;target.managerId=null;target.managerName="";
    for(const member of store.users.filter((member)=>member.managerId===id)){member.managerId=null;member.managerName="";}
    // Kepemilikan lead dipertahankan agar lead akun nonaktif otomatis masuk obral data lama.
    for(const [token,session] of store.sessions)if(session.userId===id)store.sessions.delete(token);
    return {id,deleted:true};
  }
  const connection=await getPool().getConnection();
  try{
    await connection.beginTransaction();
    const [result]=await connection.execute<ResultSetHeader>("UPDATE users SET email=?,active=FALSE,manager_id=NULL WHERE id=? AND email NOT LIKE 'deleted-%@deleted.local'",[deletedEmail,id]);
    if(!result.affectedRows)throw new Error("Akun tidak ditemukan");
    await connection.execute("UPDATE users SET manager_id=NULL WHERE manager_id=?",[id]);
    // Jangan kosongkan assigned_to: akun sudah nonaktif dan lead-nya menjadi stok data lama.
    await connection.execute("DELETE FROM sessions WHERE user_id=?",[id]);
    await connection.commit();
    return {id,deleted:true};
  }catch(error){await connection.rollback();throw error;}finally{connection.release();}
}

export async function getDailyCampaignCosts(user: User, filters: { month?: string; campaign?: string } = {}): Promise<DailyCampaignCost[]> {
  if (user.role !== "ADMIN") throw new Error("Hanya admin yang dapat melihat biaya iklan harian");
  if (isDemoMode()) {
    return getDemoStore().campaignCosts.filter((item)=>(!filters.month||item.date.startsWith(filters.month))&&(!filters.campaign||String(item.campaignId)===filters.campaign)).sort((a,b)=>b.date.localeCompare(a.date));
  }
  const where=["1=1"],params:Array<string|number>=[];
  if(filters.month){where.push("DATE_FORMAT(cc.period_start,'%Y-%m')=?");params.push(filters.month);}
  if(filters.campaign){where.push("cc.campaign_id=?");params.push(filters.campaign);}
  const [rows]=await getPool().execute<RowDataPacket[]>(`SELECT cc.id,cc.campaign_id campaignId,cp.name campaignName,cp.source,DATE_FORMAT(cc.period_start,'%Y-%m-%d') date,cc.amount,COALESCE(cc.notes,'') notes,COALESCE(u.name,'—') createdByName FROM campaign_costs cc JOIN campaigns cp ON cp.id=cc.campaign_id LEFT JOIN users u ON u.id=cc.created_by WHERE ${where.join(" AND ")} ORDER BY cc.period_start DESC,cc.id DESC`,params);
  return rows.map((row)=>({...row,id:Number(row.id),campaignId:Number(row.campaignId),amount:Number(row.amount)})) as DailyCampaignCost[];
}

export async function deleteCampaignCost(id: number, actor: User) {
  if (actor.role !== "ADMIN") throw new Error("Hanya admin yang dapat menghapus biaya iklan");
  if (isDemoMode()) {
    const store=getDemoStore();const index=store.campaignCosts.findIndex((item)=>item.id===id);if(index<0)throw new Error("Data biaya tidak ditemukan");store.campaignCosts.splice(index,1);return;
  }
  await getPool().execute("DELETE FROM campaign_costs WHERE id=?",[id]);
}
