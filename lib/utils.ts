export const SOURCES = ["Google Ads", "Meta Ads", "Website", "Organik", "Referral", "Manual"];
export const ACTIVITY_TYPES = ["WhatsApp", "Telepon", "Meeting", "Penawaran", "Catatan"];

export function rupiahInputDigits(value: unknown) {
  return String(value ?? "").replace(/\D/g, "").replace(/^0+(?=\d)/, "");
}

export function formatRupiahInput(value: unknown) {
  const digits = rupiahInputDigits(value);
  return digits.replace(/\B(?=(\d{3})+(?!\d))/g, ".");
}

export function normalizePhone(value: string) {
  let phone = value.replace(/\D/g, "");
  if (phone.startsWith("0")) phone = `62${phone.slice(1)}`;
  if (!phone.startsWith("62")) phone = `62${phone}`;
  return phone;
}

export function displayPhone(value: string) {
  const phone = normalizePhone(value);
  if (phone.startsWith("62")) return `+62 ${phone.slice(2, 5)}-${phone.slice(5, 9)}-${phone.slice(9)}`;
  return value;
}

export function rupiah(value: number | null | undefined) {
  if (value == null) return "—";
  return new Intl.NumberFormat("id-ID", { style: "currency", currency: "IDR", maximumFractionDigits: 0 }).format(value);
}

export function formatDate(value: string | Date | null, withTime = true) {
  if (!value) return "—";
  return new Intl.DateTimeFormat("id-ID", {
    day: "2-digit", month: "short", year: "numeric",
    ...(withTime ? { hour: "2-digit", minute: "2-digit", hour12: false } : {}),
    timeZone: "Asia/Jakarta"
  }).format(new Date(value));
}

export function initials(name: string) {
  return name.split(" ").filter(Boolean).slice(0, 2).map((part) => part[0]).join("").toUpperCase();
}

export function roleLabel(role: string) {
  return ({ ADMIN: "Admin Digital Marketing", AE: "Account Executive", MANAGEMENT: "Manajemen", LEAD_AE: "Lead AE" } as Record<string, string>)[role] || role;
}

export function csvEscape(value: unknown) {
  const text = String(value ?? "");
  return /[",\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
}
