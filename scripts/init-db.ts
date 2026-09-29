import fs from "node:fs/promises";
import path from "node:path";
import mysql from "mysql2/promise";
import type { RowDataPacket } from "mysql2/promise";
import bcrypt from "bcryptjs";

const url = process.env.DATABASE_URL;
if (!url) throw new Error("DATABASE_URL belum diisi. Salin .env.example menjadi .env.local.");

const pool = mysql.createPool({ uri: url, multipleStatements: true });
const schema = await fs.readFile(path.join(process.cwd(), "database", "schema.sql"), "utf8");
await pool.query(schema);

// CREATE TABLE IF NOT EXISTS tidak menambah kolom baru pada instalasi lama.
// Migrasi kecil ini menjaga database yang sudah berjalan tetap kompatibel.
async function hasColumn(table: string, column: string) {
  const [rows] = await pool.execute<RowDataPacket[]>(
    "SELECT 1 FROM information_schema.columns WHERE table_schema=DATABASE() AND table_name=? AND column_name=? LIMIT 1",
    [table, column]
  );
  return rows.length > 0;
}

async function hasIndex(table: string, index: string) {
  const [rows] = await pool.execute<RowDataPacket[]>(
    "SELECT 1 FROM information_schema.statistics WHERE table_schema=DATABASE() AND table_name=? AND index_name=? LIMIT 1",
    [table, index]
  );
  return rows.length > 0;
}

const addedColumns = [
  ["users", "manager_id", "BIGINT UNSIGNED NULL"],
  ["brands", "logo_url", "TEXT NULL"],
  ["campaign_costs", "notes", "VARCHAR(500) NULL"],
  ["campaign_costs", "created_by", "BIGINT UNSIGNED NULL"]
] as const;

for (const [table, column, definition] of addedColumns) {
  if (!(await hasColumn(table, column))) {
    await pool.query(`ALTER TABLE \`${table}\` ADD COLUMN \`${column}\` ${definition}`);
  }
}

await pool.query("ALTER TABLE users MODIFY COLUMN role ENUM('ADMIN','AE','MANAGEMENT','LEAD_AE') NOT NULL");
if (!(await hasIndex("users", "idx_users_manager"))) {
  await pool.query("ALTER TABLE users ADD INDEX idx_users_manager (manager_id)");
}

const adminName = process.env.INITIAL_ADMIN_NAME?.trim();
const adminEmail = process.env.INITIAL_ADMIN_EMAIL?.trim().toLowerCase();
const adminPassword = process.env.INITIAL_ADMIN_PASSWORD;
const [adminRows] = await pool.query<RowDataPacket[]>("SELECT COUNT(*) count FROM users WHERE role='ADMIN' AND active=TRUE");
const hasAdmin = Number(adminRows[0]?.count || 0) > 0;

if ((!adminName || !adminEmail || !adminPassword) && !hasAdmin) {
  throw new Error("INITIAL_ADMIN_NAME, INITIAL_ADMIN_EMAIL, dan INITIAL_ADMIN_PASSWORD wajib diisi.");
}
if (adminName && adminEmail && adminPassword) {
  if (adminPassword.length < 12) throw new Error("INITIAL_ADMIN_PASSWORD minimal 12 karakter.");
  const passwordHash = await bcrypt.hash(adminPassword, 12);
  await pool.execute(
    "INSERT INTO users (name,email,password_hash,role) VALUES (?,?,?,'ADMIN') ON DUPLICATE KEY UPDATE name=VALUES(name), role='ADMIN', active=TRUE",
    [adminName, adminEmail, passwordHash]
  );
}

await pool.end();
console.log(adminEmail
  ? `Database siap. Admin awal: ${adminEmail}. Password tidak diubah bila akun tersebut sudah ada.`
  : "Database siap. Admin aktif yang sudah ada tetap dipertahankan.");
