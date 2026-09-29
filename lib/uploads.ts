import path from "node:path";

export function uploadDirectory() {
  return process.env.UPLOAD_DIR
    ? path.resolve(process.env.UPLOAD_DIR)
    : path.join(process.cwd(), "public", "uploads");
}

export function validUploadName(filename: string) {
  return /^(site|brand)-[0-9a-f-]{36}\.(png|jpg|webp)$/i.test(filename);
}

export function uploadContentType(filename: string) {
  if (filename.toLowerCase().endsWith(".png")) return "image/png";
  if (filename.toLowerCase().endsWith(".webp")) return "image/webp";
  return "image/jpeg";
}
