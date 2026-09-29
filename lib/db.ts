import mysql from "mysql2/promise";

const globalDb = globalThis as unknown as { crmPool?: mysql.Pool };

export function isDemoMode() {
  if (process.env.NODE_ENV === "production") return false;
  return process.env.DEMO_MODE === "true" || !process.env.DATABASE_URL;
}

export function getPool() {
  if (!process.env.DATABASE_URL) throw new Error("DATABASE_URL belum dikonfigurasi");
  if (!globalDb.crmPool) {
    globalDb.crmPool = mysql.createPool({
      uri: process.env.DATABASE_URL,
      connectionLimit: 10,
      enableKeepAlive: true,
      timezone: "+07:00",
      decimalNumbers: true
    });
  }
  return globalDb.crmPool;
}
