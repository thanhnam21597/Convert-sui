import express from "express";
import multer from "multer";
import crypto from "crypto";
import fs from "fs";
import path from "path";

const app = express();
const upload = multer({ storage: multer.memoryStorage() });
const PORT = process.env.WALRUS_PORT || 8081;
const UPLOAD_DIR = path.join(process.cwd(), "mock-uploads");
const INDEX_FILE = path.join(UPLOAD_DIR, "index.json");

// ensure upload directory exists
try {
  fs.mkdirSync(UPLOAD_DIR, { recursive: true });
} catch (e) {
  console.error("Failed to create upload dir", e);
}

// load or init index
let index = {};
try {
  if (fs.existsSync(INDEX_FILE)) {
    index = JSON.parse(fs.readFileSync(INDEX_FILE, "utf-8") || "{}");
  }
} catch (e) {
  console.warn("Failed to read index file, starting fresh", e);
  index = {};
}

function saveIndex() {
  try {
    fs.writeFileSync(INDEX_FILE, JSON.stringify(index, null, 2), "utf-8");
  } catch (e) {
    console.error("Failed to write index file", e);
  }
}

// CORS middleware - allow requests from frontend
app.use((req, res, next) => {
  res.header("Access-Control-Allow-Origin", "*");
  res.header("Access-Control-Allow-Methods", "GET, POST, PUT, DELETE, OPTIONS");
  res.header("Access-Control-Allow-Headers", "Content-Type, Authorization");
  if (req.method === "OPTIONS") {
    return res.sendStatus(200);
  }
  next();
});

// Simple /health
app.get("/health", (req, res) => res.json({ ok: true }));

// Upload endpoint: saves file to disk, returns CID and URL
app.post("/upload", upload.single("file"), (req, res) => {
  if (!req.file) return res.status(400).json({ error: "file required" });

  try {
    // create a cid by hashing contents + timestamp
    const hash = crypto.createHash("sha256").update(req.file.buffer).update(Date.now().toString()).digest("hex");
    const cid = `walrus:${hash.slice(0, 24)}`;

    // preserve extension
    const ext = path.extname(req.file.originalname) || "";
    const filename = `${cid}${ext}`;
    const filepath = path.join(UPLOAD_DIR, filename);

    // write file to disk
    fs.writeFileSync(filepath, req.file.buffer);

    // update index
    index[cid] = {
      path: filename,
      name: req.file.originalname,
      size: req.file.size,
      ts: Date.now(),
    };
    saveIndex();

    const url = `http://localhost:${PORT}/files/${cid}`;
    res.json({ cid, url, name: req.file.originalname, size: req.file.size });
  } catch (e) {
    console.error("Upload failed", e);
    res.status(500).json({ error: "upload failed" });
  }
});

// Serve uploaded blobs by cid (returns the actual file)
app.get("/files/:cid", (req, res) => {
  const cid = req.params.cid;
  const entry = index[cid];
  if (!entry) return res.status(404).json({ error: "Not found" });
  const filePath = path.join(UPLOAD_DIR, entry.path);
  if (!fs.existsSync(filePath)) return res.status(404).json({ error: "File missing" });
  res.sendFile(filePath);
});

app.listen(PORT, () => {
  console.log(`Mock Walrus server running on http://localhost:${PORT}`);
  console.log(`Upload directory: ${UPLOAD_DIR}`);
});