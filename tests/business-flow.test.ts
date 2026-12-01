import { beforeAll, describe, expect, it } from "vitest";
import type { User } from "@/lib/types";
import { addActivity, authenticateUser, claimAuctionLead, createAdminResource, createChatTemplate, createLead, deleteAdminUser, deleteCampaignCost, deleteChatTemplate, getAuctionSummary, getChatTemplates, getDailyCampaignCosts, getDashboard, getLeadDetail, getMeta, getTeamOverview, listAuctionLeads, listLeads, saveLeadReport, updateAdminResource, updateLead } from "@/lib/data";
import { getDemoStore } from "@/lib/demo-store";
import { formatRupiahInput, normalizePhone, rupiahInputDigits } from "@/lib/utils";

const admin: User = { id: 1, name: "Admin DM", email: "admin@demo.id", role: "ADMIN", active: true };
const ae: User = { id: 2, name: "Alya Putri", email: "ae@demo.id", role: "AE", active: true, managerId: 3 };
const leadAe: User = { id: 3, name: "Raka Pratama", email: "lead@demo.id", role: "LEAD_AE", active: true };
const management: User = { id: 4, name: "Manajemen", email: "management@demo.id", role: "MANAGEMENT", active: true };
let leadId = 0;

beforeAll(() => { process.env.DEMO_MODE = "true"; });

describe("alur lead utama", () => {
  it("menormalisasi nomor Indonesia", () => {
    expect(normalizePhone("0812-3456-7890")).toBe("6281234567890");
    expect(normalizePhone("+62 812 3456 7890")).toBe("6281234567890");
  });

  it("memformat angka Rupiah saat diketik tanpa mengubah nilai mentah", () => {
    expect(formatRupiahInput("1000000")).toBe("1.000.000");
    expect(formatRupiahInput("Rp 12.500.000")).toBe("12.500.000");
    expect(rupiahInputDigits("1.000.000")).toBe("1000000");
    expect(formatRupiahInput(0)).toBe("0");
  });

  it("membuat lead dan menolak duplikat kontak+brand", async () => {
    const input = { name:"Lead Pengujian",whatsapp:"081288877766",city:"Jakarta",brandId:1,source:"Manual",assignedTo:2,potentialValue:100_000_000 };
    const first = await createLead(input,admin); leadId=first.lead.id;
    const second = await createLead(input,admin);
    expect(first.duplicate).toBe(false);
    expect(second.duplicate).toBe(true);
    expect(second.lead.id).toBe(leadId);
  });

  it("mencatat aktivitas dan audit perubahan menjadi deal", async () => {
    await addActivity(leadId,{type:"WhatsApp",note:"Prospek menyetujui penawaran"},admin);
    await updateLead(leadId,{statusId:7,dealValue:95_000_000},admin);
    const detail=await getLeadDetail(leadId,admin);
    expect(detail?.lead.statusSlug).toBe("deal");
    expect(detail?.lead.dealValue).toBe(95_000_000);
    expect(detail?.activities).toHaveLength(1);
    expect(detail?.history.at(0)?.toStatus).toBe("Deal");
  });

  it("membedakan lead belum dihubungi dan follow-up jatuh tempo dari aktivitas", async () => {
    const untouched=await createLead({name:"Belum Disentuh",whatsapp:"081288877703",brandId:1,source:"Manual",assignedTo:2},admin);
    const due=await createLead({name:"Wajib FU",whatsapp:"081288877704",brandId:1,source:"Manual",assignedTo:2,nextFollowup:"2025-01-02T10:00:00.000Z"},admin);
    await addActivity(due.lead.id,{type:"WhatsApp",note:"Sudah disapa",occurredAt:"2025-01-01T09:00:00.000Z",nextFollowup:"2025-01-02T10:00:00.000Z"},admin);
    const uncontacted=await listLeads(admin,{attention:"uncontacted"});
    const followupDue=await listLeads(admin,{attention:"followup-due"});
    const dashboard=await getDashboard(admin);
    expect(uncontacted.some((lead)=>lead.id===untouched.lead.id)).toBe(true);
    expect(uncontacted.some((lead)=>lead.id===due.lead.id)).toBe(false);
    expect(followupDue.some((lead)=>lead.id===due.lead.id)).toBe(true);
    expect(dashboard.followupDue).toBeGreaterThan(0);
  });

  it("menyimpan status, aktivitas, dan jadwal follow-up sebagai satu laporan", async () => {
    const created=await createLead({name:"Laporan Harian",whatsapp:"081288877705",brandId:2,source:"Manual",assignedTo:2},admin);
    await expect(saveLeadReport(created.lead.id,{statusId:2,type:"WhatsApp",note:"Sudah merespons",occurredAt:"2030-01-01T09:00:00.000Z",nextFollowup:null},admin)).rejects.toThrow("wajib diisi");
    await saveLeadReport(created.lead.id,{statusId:2,type:"WhatsApp",note:"Meminta proposal",occurredAt:"2030-01-01T09:00:00.000Z",nextFollowup:"2030-01-02T09:00:00.000Z",potentialValue:50_000_000},admin);
    const detail=await getLeadDetail(created.lead.id,admin);
    expect(detail?.lead.statusId).toBe(2);
    expect(detail?.lead.nextFollowup).toBe("2030-01-02T09:00:00.000Z");
    expect(detail?.activities.at(0)?.note).toBe("Meminta proposal");
  });

  it("menyediakan template WhatsApp bawaan dan template pribadi", async () => {
    const defaults=await getChatTemplates(ae);
    expect(defaults.some((template)=>template.category==="Greeting"&&template.builtIn)).toBe(true);
    const custom=await createChatTemplate({name:"FU Khusus",category:"Follow Up",body:"Halo {nama}, boleh kami bantu?"},ae);
    expect((await getChatTemplates(ae)).some((template)=>template.id===custom.id)).toBe(true);
    expect((await getChatTemplates(leadAe)).some((template)=>template.id===custom.id)).toBe(false);
    await deleteChatTemplate(custom.id,ae);
    expect((await getChatTemplates(ae)).some((template)=>template.id===custom.id)).toBe(false);
  });

  it("memasukkan lead Lost dan lead AE nonaktif ke obral data lama", async () => {
    const auction=await listAuctionLeads(ae);
    expect(auction.some((lead)=>lead.id===7&&lead.reasons.includes("LOST"))).toBe(true);
    expect(auction.some((lead)=>lead.id===9&&lead.reasons.includes("INACTIVE_AE"))).toBe(true);
    expect(auction.some((lead)=>lead.statusSlug==="deal")).toBe(false);
  });

  it("mengambil data lama secara aman dan meresetnya menjadi lead Baru", async () => {
    const result=await claimAuctionLead(7,leadAe);
    const detail=await getLeadDetail(result.leadId,leadAe);
    expect(detail?.lead.assignedTo).toBe(leadAe.id);
    expect(detail?.lead.statusSlug).toBe("baru");
    expect(detail?.lead.lostReason).toBe("");
    expect((await listAuctionLeads(ae)).some((lead)=>lead.id===7)).toBe(false);
    await expect(claimAuctionLead(7,ae)).rejects.toThrow("baru saja diambil");
    expect((await getAuctionSummary(leadAe)).claimedToday).toBeGreaterThan(0);
  });

  it("akun Management hanya dapat memantau obral data lama", async () => {
    await expect(claimAuctionLead(9,management)).rejects.toThrow("hanya dapat memantau");
  });

  it("lead milik AE yang dinonaktifkan otomatis dapat diklaim", async () => {
    const owner=await createAdminResource("user",{name:"AE Data Lama",email:"ae-data-lama@demo.id",role:"AE",password:"PasswordDataLama1"},admin) as User;
    const created=await createLead({name:"Lead AE Nonaktif",whatsapp:"081288877706",brandId:3,source:"Manual",assignedTo:owner.id,statusId:3},admin);
    await updateAdminResource("user",owner.id,{active:false},admin);
    expect((await listAuctionLeads(ae)).some((lead)=>lead.id===created.lead.id&&lead.reasons.includes("INACTIVE_AE"))).toBe(true);
    await claimAuctionLead(created.lead.id,ae);
    expect((await getLeadDetail(created.lead.id,ae))?.lead.assignedTo).toBe(ae.id);
  });

  it("AE dan Lead AE dapat memasukkan lead pribadi", async () => {
    const aeLead=await createLead({name:"Lead Pribadi AE",whatsapp:"081288877701",brandId:2,source:"Referral",assignedTo:3},ae);
    const leaderLead=await createLead({name:"Lead Pribadi Leader",whatsapp:"081288877702",brandId:3,source:"Manual",assignedTo:2},leadAe);
    expect(aeLead.lead.assignedTo).toBe(ae.id);
    expect(leaderLead.lead.assignedTo).toBe(leadAe.id);
  });

  it("Lead AE dapat memantau lead tim tetapi tidak mengubahnya", async () => {
    expect((await getLeadDetail(leadId,leadAe))?.lead.assignedTo).toBe(ae.id);
    await expect(updateLead(leadId,{statusId:3},leadAe)).rejects.toThrow("mode pantau");
    const team=await getTeamOverview(leadAe);
    expect(team.members.some((member)=>member.id===ae.id)).toBe(true);
    expect(team.leads.some((lead)=>lead.id===leadId)).toBe(true);
    expect((await getDashboard(leadAe)).total).toBe((await listLeads(leadAe,{limit:2000})).length);
  });

  it("Admin dapat membagikan lead kosong dan mengoreksi informasi lead", async () => {
    const created=await createLead({name:"Nama Salah",whatsapp:"081288877799",city:"Kota Salah",brandId:4,source:"Manual"},admin);
    expect(created.lead.assignedTo).toBeNull();
    await updateLead(created.lead.id,{assignedTo:ae.id},admin);
    await updateLead(created.lead.id,{name:"Nama Sudah Benar",whatsapp:"081288877798",city:"Bandung",brandId:2,packageInterest:"Paket Resto",budget:250_000_000,businessLocation:"Bandung Timur",needs:"Minta simulasi lengkap",source:"Referral"},admin);
    const detail=await getLeadDetail(created.lead.id,admin);
    expect(detail?.lead.assignedTo).toBe(ae.id);
    expect(detail?.lead.name).toBe("Nama Sudah Benar");
    expect(detail?.lead.whatsapp).toBe("6281288877798");
    expect(detail?.lead.brandName).toBe("Juara Bahari");
    expect(detail?.lead.budget).toBe(250_000_000);
  });

  it("biaya kampanye dicatat harian dan diperbarui tanpa duplikasi", async () => {
    const first=await createAdminResource("cost",{campaignId:1,date:"2030-01-02",amount:500_000,notes:"Input awal"},admin) as {id:number};
    await createAdminResource("cost",{campaignId:1,date:"2030-01-02",amount:650_000,notes:"Revisi nominal"},admin);
    const costs=await getDailyCampaignCosts(admin,{month:"2030-01"});
    expect(costs).toHaveLength(1);
    expect(costs[0].amount).toBe(650_000);
    await deleteCampaignCost(first.id,admin);
    expect(await getDailyCampaignCosts(admin,{month:"2030-01"})).toHaveLength(0);
  });

  it("memulihkan state demo lama setelah hot reload", async () => {
    const store=getDemoStore();
    delete (store as unknown as {campaignCosts?: unknown}).campaignCosts;
    delete (store.ids as unknown as {cost?: number}).cost;
    delete (store as unknown as {auctionClaims?: unknown}).auctionClaims;
    delete (store.ids as unknown as {auctionClaim?: number}).auctionClaim;
    const costs=await getDailyCampaignCosts(admin);
    expect(Array.isArray(costs)).toBe(true);
    expect(getDemoStore().ids.cost).toBeGreaterThan(0);
    expect(Array.isArray(getDemoStore().auctionClaims)).toBe(true);
    expect(getDemoStore().ids.auctionClaim).toBeGreaterThan(0);
  });

  it("admin dapat mengedit password dan menghapus akun tanpa menghapus riwayat CRM", async () => {
    const created=await createAdminResource("user",{name:"Akun Uji",email:"akun-uji@demo.id",role:"AE",password:"PasswordLama1"},admin) as User;
    await updateAdminResource("user",created.id,{name:"Akun Uji Edit",email:"akun-edit@demo.id",password:"PasswordBaru1",role:"AE",managerId:3},admin);
    expect(await authenticateUser("akun-uji@demo.id","PasswordLama1")).toBeNull();
    expect((await authenticateUser("akun-edit@demo.id","PasswordBaru1"))?.name).toBe("Akun Uji Edit");
    const owned=await createLead({name:"Lead Akun Dihapus",whatsapp:"081288877707",brandId:4,source:"Manual",assignedTo:created.id,statusId:3},admin);
    await deleteAdminUser(created.id,admin);
    expect((await getMeta()).users.some((member)=>member.id===created.id)).toBe(false);
    expect(await authenticateUser("akun-edit@demo.id","PasswordBaru1")).toBeNull();
    expect((await listAuctionLeads(admin)).some((lead)=>lead.id===owned.lead.id&&lead.reasons.includes("INACTIVE_AE"))).toBe(true);
  });

  it("menolak admin menghapus atau menonaktifkan akunnya sendiri", async () => {
    await expect(deleteAdminUser(admin.id,admin)).rejects.toThrow("sedang digunakan");
    await expect(updateAdminResource("user",admin.id,{active:false},admin)).rejects.toThrow("sedang digunakan");
  });
});
