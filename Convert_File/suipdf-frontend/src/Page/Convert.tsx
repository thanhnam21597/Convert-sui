
import FileUploader from "../Components/UploadBox";
import { useState } from "react";

const toolTitles: { [key: string]: string } = {
  'merge': 'PDF - WORD',
  'compress': 'PDF - IMAGE',
  'highlight': 'WORD - IMAGE',
  'edit': 'Chỉnh sửa văn bản',
  'cut': 'Cắt',
  'pdf-word': 'PDF - WORD',
  'summary': 'WORD - IMAGE',
  'pdf-image': 'PDF - Hình ảnh',
  'translate': 'Dịch',
  'ocr': 'PDF OCR',
  'sign': 'PDF - EXCEL',
  'request-signature': 'PDF - Powerpoint'
}

export default function ConvertPage() {
  const searchParams = new URLSearchParams(window.location.search);
  const tool = searchParams.get("tool") || "merge";

  const [downloadUrl, setDownloadUrl] = useState<string | null>(null);
  const [converting, setConverting] = useState(false);

  // Handle a file emitted by UploadBox. In production this should upload the file
  // to the convert service and set `downloadUrl` when the converted file is ready.
  const handleUpload = async (file: any) => {
    setConverting(true);
    try {
      // If the uploader returned a walrus URL, use it; otherwise create object URL for demo
      const walrusUrl = file?.walrus?.url ?? null;
      if (walrusUrl) {
        setDownloadUrl(walrusUrl);
      } else {
        const url = URL.createObjectURL(file);
        setDownloadUrl(url);
      }
    } finally {
      setConverting(false);
    }
  };

  const isWordMode = tool === 'highlight' || tool === 'summary';

  return (
    <div className="max-w-3xl mx-auto px-6">
      <h1 className="text-3xl font-bold text-center mb-6">
        {toolTitles[tool] || tool.toUpperCase()}
      </h1>

      <FileUploader isWordMode={isWordMode} onUpload={handleUpload} />

      {converting && (
        <p className="text-center text-sm text-gray-600 mt-4">Processing file...</p>
      )}

      {downloadUrl && (
        <div className="text-center mt-6">
          <a
            href={downloadUrl}
            className="inline-block bg-blue-600 text-white px-6 py-3 rounded-xl shadow hover:bg-blue-700"
          >
            Download File
          </a>
        </div>
      )}
    </div>
  );
}
