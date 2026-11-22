import { Router } from "express";
import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import crypto from "node:crypto";
import { ok, fail } from "../utils/response.js";

const router = Router();
const __dirname = path.dirname(fileURLToPath(import.meta.url));
const uploadsDir = path.resolve(__dirname, "../../public/uploads");

router.post("/", async (req, res) => {
  try {
    const { files } = req.body as {
      files?: { name: string; data: string }[];
    };

    if (!files || !Array.isArray(files) || files.length === 0) {
      return fail(res, 400, "No files provided");
    }

    await fs.mkdir(uploadsDir, { recursive: true });

    const host = req.get("host") || "localhost:5001";
    const protocol = req.protocol;
    const urls: string[] = [];

    for (const file of files) {
      if (!file.data || typeof file.data !== "string") continue;
      const matches = file.data.match(/^data:([A-Za-z-+\/]+);base64,(.+)$/);
      let buffer: Buffer;
      let ext = ".jpg";

      if (matches && matches.length === 3) {
        const mime = matches[1];
        if (mime === "image/png") ext = ".png";
        else if (mime === "image/jpeg" || mime === "image/jpg") ext = ".jpg";
        else if (mime === "image/webp") ext = ".webp";
        else if (mime === "image/gif") ext = ".gif";
        else if (mime === "image/svg+xml") ext = ".svg";
        buffer = Buffer.from(matches[2], "base64");
      } else {
        buffer = Buffer.from(file.data, "base64");
      }

      const safeName = `${Date.now()}-${crypto.randomBytes(4).toString("hex")}${ext}`;
      const filePath = path.join(uploadsDir, safeName);
      await fs.writeFile(filePath, buffer);
      urls.push(`${protocol}://${host}/uploads/${safeName}`);
    }

    return ok(res, urls, 200);
  } catch (err) {
    console.error("Upload error:", err);
    return fail(res, 500, "Failed to upload files");
  }
});

export default router;
