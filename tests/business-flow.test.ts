import { beforeAll, describe, expect, it } from "vitest";
import type { User } from "@/lib/types";
import { addActivity, authenticateUser, createAdminResource, createLead, deleteAdminUser, deleteCampaignCost, getDailyCampaignCosts, getLeadDetail, getMeta, getTeamOverview, updateAdminResource, updateLead } from "@/lib/data";
import { getDemoStore } from "@/lib/demo-store";
import { formatRupiahInput, normalizePhone, rupiahInputDigits } from "@/lib/utils";

const admin: User = { id: 1, name: "Admin DM", email: "admin@demo.id", role: "ADMIN", active: true };
const ae: User = { id: 2, name: "Alya Putri", email: "ae@demo.id", role: "AE", active: true, managerId: 3 };
const leadAe: User = { id: 3, name: "Raka Pratama", email: "lead@demo.id", role: "LEAD_AE", active: true };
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
    const costs=await getDailyCampaignCosts(admin);
    expect(Array.isArray(costs)).toBe(true);
    expect(getDemoStore().ids.cost).toBeGreaterThan(0);
  });

  it("admin dapat mengedit password dan menghapus akun tanpa menghapus riwayat CRM", async () => {
    const created=await createAdminResource("user",{name:"Akun Uji",email:"akun-uji@demo.id",role:"AE",password:"PasswordLama1"},admin) as User;
    await updateAdminResource("user",created.id,{name:"Akun Uji Edit",email:"akun-edit@demo.id",password:"PasswordBaru1",role:"AE",managerId:3},admin);
    expect(await authenticateUser("akun-uji@demo.id","PasswordLama1")).toBeNull();
    expect((await authenticateUser("akun-edit@demo.id","PasswordBaru1"))?.name).toBe("Akun Uji Edit");
    await deleteAdminUser(created.id,admin);
    expect((await getMeta()).users.some((member)=>member.id===created.id)).toBe(false);
    expect(await authenticateUser("akun-edit@demo.id","PasswordBaru1")).toBeNull();
  });

  it("menolak admin menghapus atau menonaktifkan akunnya sendiri", async () => {
    await expect(deleteAdminUser(admin.id,admin)).rejects.toThrow("sedang digunakan");
    await expect(updateAdminResource("user",admin.id,{active:false},admin)).rejects.toThrow("sedang digunakan");
  });
});
