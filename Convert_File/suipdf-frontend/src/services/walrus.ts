export interface UploadResult {
  cid: string;
  url: string;
  name: string;
  size: number;
}

const WALRUS_ENDPOINT = import.meta.env.VITE_WALRUS_URL || "http://localhost:8081";

export async function uploadToWalrus(file: File): Promise<UploadResult> {
  const fd = new FormData();
  fd.append("file", file);

  const resp = await fetch(`${WALRUS_ENDPOINT}/upload`, { method: "POST", body: fd });
  if (!resp.ok) {
    const txt = await resp.text();
    throw new Error(`Walrus upload failed: ${resp.status} ${txt}`);
  }
  const json = await resp.json();
  return json as UploadResult;
}
