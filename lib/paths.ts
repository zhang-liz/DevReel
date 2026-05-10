import path from "node:path";

export const projectRoot = process.cwd();
const uploadsRoot = path.join(projectRoot, "storage", "uploads");
const rendersRoot = path.join(projectRoot, "public", "renders");

export function uploadDir() {
  return process.env.UPLOAD_DIR
    ? path.resolve(projectRoot, process.env.UPLOAD_DIR)
    : uploadsRoot;
}

export function renderDir() {
  return process.env.RENDER_DIR
    ? path.resolve(projectRoot, process.env.RENDER_DIR)
    : rendersRoot;
}
