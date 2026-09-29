import type { Metadata, Viewport } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "CRM Lead Kemitraan",
  description: "CRM lead kemitraan untuk tim Digital Marketing dan Account Executive"
};

export const viewport: Viewport = { width: "device-width", initialScale: 1, themeColor: "#0d3937" };

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="id"><body>{children}</body></html>;
}
