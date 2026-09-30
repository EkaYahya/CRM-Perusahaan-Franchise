import { requireUser } from "@/lib/auth";
import { getMeta } from "@/lib/data";
import { SettingsPanel } from "@/components/settings-panel";
export default async function SettingsPage(){const user=await requireUser(["ADMIN"]);const meta=await getMeta();return <><div className="page-head"><div><div className="eyebrow">Administrasi</div><h1>Pengaturan</h1><p className="subtle">Kelola identitas aplikasi, master data, akun, dan kampanye.</p></div></div><SettingsPanel meta={meta} currentUserId={user.id}/></>}
