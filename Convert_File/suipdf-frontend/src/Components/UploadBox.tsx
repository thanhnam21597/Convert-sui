import { useDropzone } from "react-dropzone";
import { motion } from "framer-motion";
import { UploadCloud, X, File } from "lucide-react";
import { useState, useEffect } from "react";
import { useCurrentAccount } from "@mysten/dapp-kit";
// TransactionBlock will be dynamically imported at runtime when needed

interface UploadedFile {
  id: string;
  name: string;
  size: number;
  uploadedAt: string;
  type: string;
  walrusCid?: string;
  walrusUrl?: string;
  onChainTxDigest?: string; // tx digest if stored on-chain
  onChainStatus?: "pending" | "confirmed" | "failed"; // on-chain status
}

export default function UploadBox({ onUpload, isWordMode = false }: any) {
  const [uploadedFiles, setUploadedFiles] = useState<UploadedFile[]>([]);
  const [showModal, setShowModal] = useState(false);
  const [modalMessage, setModalMessage] = useState("");
  const [modalOnOk, setModalOnOk] = useState<(() => void) | null>(null);

  const account = useCurrentAccount();
  const walletAddress = account?.address ?? null;

  const [paidExtra, setPaidExtra] = useState<boolean>(() => {
    if (!walletAddress) return false;
    try {
      const val = localStorage.getItem(`paidExtra_${walletAddress}`);
      return val === "true";
    } catch (e) {
      return false;
    }
  });

  const [showPaymentModal, setShowPaymentModal] = useState(false);
  const [paying, setPaying] = useState(false);
  const [pendingFiles, setPendingFiles] = useState<File[] | null>(null);
  const [recipientAddress, setRecipientAddress] = useState<string>("");
  const [lastTxDigest, setLastTxDigest] = useState<string | null>(null);
  const [onChainPackageId] = useState(import.meta.env.VITE_SUI_PACKAGE_ID || "");
  const [onChainTxLinks, setOnChainTxLinks] = useState<Record<string, string>>({}); // map fileId -> explorer link
  const [convertingFileId, setConvertingFileId] = useState<string | null>(null); // track which file is being converted

  // Manage history per conversion mode (PDF vs Word) - memoize the key
  const historyKey = isWordMode ? "uploadHistory_word" : "uploadHistory_pdf";
  const getHistoryKey = () => historyKey;

  // Helper: trigger convert for a specific file
  const handleConvertFile = async (file: UploadedFile) => {
    try {
      setConvertingFileId(file.id);
      
      // If file has Walrus URL, use it; otherwise create a temporary URL
      let fileToConvert: any = file;
      if (file.walrusUrl) {
        fileToConvert.walrus = {
          url: file.walrusUrl,
          cid: file.walrusCid,
        };
      }
      
      // Call the onUpload callback with the file
      if (onUpload) {
        await onUpload(fileToConvert);
      }
      
      setConvertingFileId(null);
      setModalMessage("File conversion triggered successfully!");
      setShowModal(true);
    } catch (e: any) {
      setConvertingFileId(null);
      setModalMessage(`Conversion failed: ${e?.message || "Unknown error"}`);
      setShowModal(true);
    }
  };

  // Helper: Convert PDF to Word
  async function convertPdfToWord(file: File) {
    try {
      const { convertFile } = await import("../services/api");
      const conversionResult = await convertFile(file, "pdf-to-word");

      if (conversionResult.success) {
        setUploadedFiles((prev) =>
          prev.map((f) =>
            f.name === file.name
              ? { ...f, convertedUrl: conversionResult.url }
              : f
          )
        );
        setModalMessage(`File converted successfully!`);
        setShowModal(true);
      } else {
        throw new Error(conversionResult.message || "Conversion failed");
      }
    } catch (e: any) {
      setModalMessage(`Conversion failed: ${e?.message || "Unknown error"}`);
      setShowModal(true);
    }
  }

  // Helper: upload to Walrus and optionally store on-chain (if file count >= 6)
  async function uploadAndMaybeStoreOnChain(file: File, fileEntry: UploadedFile) {
    try {
      // Step 1: upload to Walrus
      const { uploadToWalrus } = await import("../services/walrus");
      const result = await uploadToWalrus(file);
      
      // Step 2: update file entry with Walrus metadata
      const updatedEntry = {
        ...fileEntry,
        walrusCid: result.cid,
        walrusUrl: result.url,
      };
      setUploadedFiles((prev) =>
        prev.map((f) => (f.id === fileEntry.id ? updatedEntry : f))
      );

      // Trigger automatic conversion for PDF files
      if (file.type === "application/pdf") {
        await convertPdfToWord(file);
      }

      // Step 3: decide if we should store on-chain (file count >= 6)
      if (uploadedFiles.length >= 5) {
        // This will be the 6th file (0-indexed: 5 existing + 1 new)
        if (!walletAddress || !onChainPackageId) {
          // Skip on-chain for guests or if package not configured
          return;
        }
        
        const provider = (window as any).sui || (window as any).suiWallet || (window as any).suiwallet;
        if (!provider) return;

        try {
          const { storeUploadOnChain, getTxExplorerUrl } = await import("../services/sui");
          const metadata = {
            cid: result.cid,
            filename: file.name,
            size: file.size,
            ts: Date.now(),
          };
          const resp = await storeUploadOnChain(
            provider,
            onChainPackageId,
            "upload_registry", // module name
            "store_upload", // function name
            metadata
          );
          
          // Step 4: update file entry with on-chain tx
          const txDigest = resp?.digest || "";
          const txLink = getTxExplorerUrl(txDigest);
          setUploadedFiles((prev) =>
            prev.map((f) =>
              f.id === fileEntry.id
                ? { ...f, onChainTxDigest: txDigest, onChainStatus: "confirmed" }
                : f
            )
          );
          setOnChainTxLinks((prev) => ({ ...prev, [fileEntry.id]: txLink }));
          setModalMessage(`File stored on-chain successfully!`);
          setShowModal(true);
        } catch (e: any) {
          setModalMessage(`On-chain storage failed: ${e?.message || ""}`);
          setShowModal(true);
          setUploadedFiles((prev) =>
            prev.map((f) =>
              f.id === fileEntry.id ? { ...f, onChainStatus: "failed" } : f
            )
          );
        }
      }
    } catch (e: any) {
      setModalMessage(`Upload to storage failed: ${e?.message || ""}`);
      setShowModal(true);
    }
  }

  // Load history from localStorage for the current mode; re-run when mode changes
  useEffect(() => {
    try {
      const saved = localStorage.getItem(historyKey);
      console.log(`[UploadBox] Loading ${isWordMode ? 'WORD' : 'PDF'} history:`, saved?.substring(0, 100) || "empty");
      if (saved) {
        setUploadedFiles(JSON.parse(saved));
      } else {
        setUploadedFiles([]);
      }
    } catch (e) {
      console.error(`[UploadBox] Error loading history:`, e);
      setUploadedFiles([]);
    }
  }, [historyKey]);

  // Auto-save to localStorage whenever uploadedFiles changes
  useEffect(() => {
    try {
      console.log(`[UploadBox] Auto-saving ${uploadedFiles.length} files to localStorage (key: ${historyKey})`);
      localStorage.setItem(historyKey, JSON.stringify(uploadedFiles));
    } catch (e) {
      console.error("[UploadBox] Failed to save to localStorage:", e);
    }
  }, [uploadedFiles, historyKey]);

  // Helper: determine if a file is PDF or Word
  function getFileCategory(file: File | { name?: string; type?: string } ): "pdf" | "word" | null {
    const name = (file.name || "").toLowerCase();
    const type = (file.type || "").toLowerCase();

    if (type === "application/pdf" || name.endsWith(".pdf")) return "pdf";

    const wordTypes = [
      "application/msword",
      "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
    ];
    if (wordTypes.includes(type) || name.endsWith(".doc") || name.endsWith(".docx")) return "word";

    return null;
  }

  // Return SVG icon for a file in the history list
  function getFileIcon(file: UploadedFile | File) {
    const cat = getFileCategory(file as File);
    if (cat === "pdf") {
      return (
        <svg viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg" width="20" height="20" aria-hidden="true">
          <rect x="2" y="3" width="20" height="18" rx="2" fill="#F43F5E" />
          <path d="M6 8h6v2H6z" fill="#fff" opacity="0.9" />
          <text x="6" y="17" fill="#fff" fontSize="9" fontWeight="700">PDF</text>
        </svg>
      );
    }

    if (cat === "word") {
      return (
        <svg viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg" width="20" height="20" aria-hidden="true">
          <rect x="2" y="3" width="20" height="18" rx="2" fill="#1E3A8A" />
          <path d="M6 8h6v2H6z" fill="#fff" opacity="0.9" />
          <text x="5" y="17" fill="#fff" fontSize="9" fontWeight="700">DOC</text>
        </svg>
      );
    }

    // fallback
    return <File size={20} color="var(--pink, #e11d48)" />;
  }
  // Validate và xử lý files
  const handleFilesUpload = (files: File[]) => {
    const MAX_FILES = 5;

      // Mode-aware handling: if on Word-conversion page accept Word files; otherwise treat Word as wrong type
    if (isWordMode) {
      const wordFiles = files.filter((f) => getFileCategory(f) === "word");
      if (wordFiles.length === 0) {
        setModalMessage("Only Word files are allowed");
        setShowModal(true);
        return;
      }

      // Add word files to history
      const newFiles: UploadedFile[] = wordFiles.map((file) => ({
        id: (Date.now() + Math.random()).toString(),
        name: file.name,
        size: file.size,
        uploadedAt: new Date().toLocaleString(),
        type: "word",
      }));

      const updatedHistory = [...newFiles, ...uploadedFiles];
      setUploadedFiles(updatedHistory);

      // Try to upload to walrus for each file (non-blocking for UX; errors are shown in modal)
      wordFiles.forEach(async (file) => {
        const fileEntry = newFiles.find((f) => f.name === file.name);
        if (fileEntry) {
          await uploadAndMaybeStoreOnChain(file, fileEntry);
        }
      });
      return;
    }

    // If not Word mode, reject wrong-type uploads (e.g., Word files)
    const nonPdf = files.filter((f) => getFileCategory(f) !== "pdf");
    if (nonPdf.length > 0) {
      // Register a modal confirmation that will clear the history when OK is pressed
      setModalMessage("Wrong type file uploaded and previous upload history cleared.");
      setModalOnOk(() => () => {
        setUploadedFiles([]);
        try { localStorage.removeItem(getHistoryKey()); } catch(e) {}
      });
      setShowModal(true);
      return;
    }

    // Enforce limits: 5 free files for guests; when logged in, pay 0.5 SUI once to get +20 extra files (total 25)
    const baseLimit = 5;
    const extra = 20;
    const currentCount = uploadedFiles.length;
    const requestedCount = files.length;

    // if not logged in
    if (!walletAddress) {
      if (currentCount + requestedCount > baseLimit) {
        setModalMessage(`You can only upload up to ${baseLimit} files before logging in.`);
        setShowModal(true);
        return;
      }
    } else {
      // logged in
      const allowed = baseLimit + (paidExtra ? extra : 0);
      if (currentCount + requestedCount > allowed) {
        if (!paidExtra) {
          // show payment modal to unlock extra uploads
          setPendingFiles(files);
          setShowPaymentModal(true);
          return;
        }
        setModalMessage(`You can upload up to ${allowed} files.`);
        setShowModal(true);
        return;
      }
    }

    const pdfFiles = files.filter(
      (file) => file.type === "application/pdf" || file.name.endsWith(".pdf")
    );

    if (pdfFiles.length === 0) {
      setModalMessage("Only PDF files are allowed");
      setShowModal(true);
      return;
    }

    // Kiểm tra giới hạn 5 file
    const totalFiles = uploadedFiles.length + pdfFiles.length;
    if (totalFiles > MAX_FILES) {
      setModalMessage(`Please connect wallet first`);
      setShowModal(true);
      return;
    }
    // Thông báo nếu có file không phải PDF bị bỏ qua 
    if (pdfFiles.length !== files.length) {
      setModalMessage(
        `${files.length - pdfFiles.length} non-PDF file(s) were skipped`
      );
      setShowModal(true);
    }

    // Thêm vào history
    const newFiles: UploadedFile[] = pdfFiles.map((file) => ({
      id: (Date.now() + Math.random()).toString(),
      name: file.name,
      size: file.size,
      uploadedAt: new Date().toLocaleString(),
      type: file.type,
    }));

    const updatedHistory = [...newFiles, ...uploadedFiles];
    setUploadedFiles(updatedHistory);

    // Upload each PDF to walrus then optionally store on-chain
    pdfFiles.forEach(async (file) => {
      const fileEntry = newFiles.find((f) => f.name === file.name);
      if (fileEntry) {
        await uploadAndMaybeStoreOnChain(file, fileEntry);
      }
    });
  };

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop: handleFilesUpload,
    accept: isWordMode
      ? {
          "application/msword": [".doc"],
          "application/vnd.openxmlformats-officedocument.wordprocessingml.document": [".docx"],
        }
      : {
          "application/pdf": [".pdf"],
        },
  });


  const handleDeleteFile = (id: string | number) => {
    const updated = uploadedFiles.filter((file) => file.id !== id);
    setUploadedFiles(updated);
  };

  const formatFileSize = (bytes: number): string => {
    if (bytes === 0) return "0 Bytes";
    const k = 1024;
    const sizes = ["Bytes", "KB", "MB"];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return Math.round((bytes / Math.pow(k, i)) * 100) / 100 + " " + sizes[i];
  };

  // Payment handler for unlocking extra uploads
  async function handlePayExtra() {
    if (!walletAddress) {
      setModalMessage("Please connect your wallet to pay 0.5 SUI and unlock extra uploads.");
      setShowModal(true);
      setShowPaymentModal(false);
      return;
    }

    try {
      setPaying(true);

      if (!recipientAddress || recipientAddress.trim().length === 0) {
        setModalMessage("Please enter a recipient SUI address.");
        setShowModal(true);
        setPaying(false);
        return;
      }

      // Check wallet provider
      const provider = (window as any).sui || (window as any).suiWallet || (window as any).suiwallet;
      if (!provider || typeof provider.signAndExecuteTransactionBlock !== "function") {
        setModalMessage("No connected wallet capable of signing transactions was found.");
        setShowModal(true);
        setPaying(false);
        return;
      }

      // Build transaction: transfer 0.5 SUI (amount in MIST, 1 SUI = 1e9)
      let tx: any = null;
      const amount = BigInt(Math.round(0.5 * 1e9));

      try {
        // try dynamic import from builder or main package
        let mod: any = null;
        try {
          // dynamically import without TypeScript resolving the path at build-time
          // eslint-disable-next-line no-eval
          mod = await (0, eval)("import('@mysten/sui.js/builder')");
        } catch (e) {
          // fallback to main package
          // eslint-disable-next-line no-eval
          mod = await (0, eval)("import('@mysten/sui.js')");
        }
        const TransactionBlock = mod?.TransactionBlock ?? mod?.default?.TransactionBlock;
        if (TransactionBlock) {
          tx = new TransactionBlock();
          if (typeof tx.transferSui === "function") {
            tx.transferSui({ recipient: recipientAddress, amount: amount.toString() });
          } else if (typeof tx.paySui === "function") {
            tx.paySui(recipientAddress, amount.toString());
          } else if (typeof tx.transferObjects === "function") {
            // fallback: no-op
          }
        }
      } catch (e) {
        // ignore - tx may be null
      }

      if (!tx) {
        setModalMessage("Cannot build a SUI transaction in this environment. Make sure the SDK is available in the client.");
        setShowModal(true);
        setPaying(false);
        return;
      }

      // request wallet to sign and execute
      const resp = await provider.signAndExecuteTransactionBlock({ transactionBlock: tx });
      const txDigest = resp?.digest || resp?.txHash || null;

      // On success, mark as paid
      setPaidExtra(true);
      try {
        if (walletAddress) localStorage.setItem(`paidExtra_${walletAddress}`, "true");
      } catch (e) {
        // ignore
      }

      setLastTxDigest(txDigest);
      setPaying(false);
      setShowPaymentModal(false);
      setModalMessage("Payment successful. You can now upload 20 additional files.");
      setShowModal(true);

      // if there were pending files, try uploading them again
      if (pendingFiles && pendingFiles.length > 0) {
        const pf = pendingFiles;
        setPendingFiles(null);
        // small delay to allow modal to show
        setTimeout(() => handleFilesUpload(pf), 400);
      }
    } catch (e:any) {
      console.error(e);
      setPaying(false);
      setModalMessage("Payment failed or signing cancelled. " + (e?.message || ""));
      setShowModal(true);
    }
  }
  return (
    <>
      <motion.div
        animate={{ scale: isDragActive ? 1.05 : 1 }}
        className={`upload-box ${isDragActive ? "active" : ""}`}
        style={{
          border: isDragActive ? "3px dashed var(--pink, #e11d48)" : "2px dashed #ccc",
          padding: "40px",
          borderRadius: "12px",
          textAlign: "center",
          cursor: "pointer",
          transition: "all 0.3s"
        }}
      >
        <div {...getRootProps()}>
          <input {...getInputProps()} multiple accept=".pdf,.doc,.docx" />
          <UploadCloud size={48} color="var(--pink, #e11d48)" />
          <p style={{ fontSize: "18px", fontWeight: 600, marginTop: "16px" }}>
            Drag & drop your PDF files here
          </p>
          <span style={{ fontSize: "14px", color: "#666" }}>
            or click to select files
          </span>
        </div>
      </motion.div>

      {/* Payment Modal for extra uploads */}
      {showPaymentModal && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={() => setShowPaymentModal(false)}
          style={{
            position: "fixed",
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            backgroundColor: "rgba(0, 0, 0, 0.5)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            zIndex: 1000,
          }}
        >
          <motion.div
            initial={{ scale: 0.9, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            onClick={(e) => e.stopPropagation()}
            style={{
              backgroundColor: "white",
              borderRadius: "12px",
              padding: "24px",
              maxWidth: "420px",
              boxShadow: "0 20px 25px rgba(0, 0, 0, 0.15)",
              border: "2px solid var(--pink, #e11d48)",
              position: "relative",
            }}
          >
            <h3 style={{ marginTop: 0, marginBottom: 12 }}>Unlock additional uploads</h3>
              <p style={{ margin: 0, marginBottom: 8 }}>
              Pay <strong>0.5 SUI</strong> to unlock 20 additional uploads for your account.
            </p>
            <div style={{ marginBottom: 12 }}>
              <label style={{ display: "block", fontSize: 13, marginBottom: 6 }}>Recipient SUI address</label>
              <input
                value={recipientAddress}
                onChange={(e) => setRecipientAddress(e.target.value)}
                placeholder="Enter recipient testnet address"
                style={{ width: "100%", padding: "8px", borderRadius: 6, border: "1px solid #e5e7eb" }}
              />
            </div>
            {lastTxDigest && (
              <p style={{ fontSize: 12, marginBottom: 8 }}>Last tx: <a href={`https://explorer.sui.io/transaction/${lastTxDigest}?network=testnet`} target="_blank" rel="noreferrer">{lastTxDigest}</a></p>
            )}
            <div style={{ textAlign: "right", marginTop: 8 }}>
              <button
                onClick={() => setShowPaymentModal(false)}
                style={{ marginRight: 8 }}
                className="wallet-btn"
              >
                Cancel
              </button>
              <button
                onClick={handlePayExtra}
                disabled={paying}
                className="wallet-btn"
                style={{ background: paying ? "#aaa" : "#e11d48" }}
              >
                {paying ? "Processing..." : "Pay 0.5 SUI to Unlock"}
              </button>
            </div>
          </motion.div>
        </motion.div>
      )}

      {/* Upload History */}
      {uploadedFiles.length > 0 && (
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          style={{
            marginTop: "32px",
            padding: "24px",
            backgroundColor: "#f9fafb",
            borderRadius: "12px",
            border: "1px solid #e5e7eb",
          }}
        >
          <h3
            style={{
              fontSize: "16px",
              fontWeight: 700,
              marginBottom: "16px",
              color: "#1f2937",
            }}
          >
            Upload History ({uploadedFiles.length})
          </h3>
          <div
            style={{
              maxHeight: "300px",
              overflowY: "auto",
            }}
          >
            {uploadedFiles.map((file) => (
              <motion.div
                key={file.id}
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: 20 }}
                style={{
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  padding: "12px",
                  backgroundColor: "white",
                  borderRadius: "8px",
                  marginBottom: "8px",
                  border: "1px solid #e5e7eb",
                }}
              >
                <div style={{ display: "flex", alignItems: "center", gap: "12px", flex: 1 }}>
                  <div className="file-type-icon" aria-hidden="true">{getFileIcon(file)}</div>
                  <div style={{ minWidth: 0, flex: 1 }}>
                    <p
                      style={{
                        margin: 0,
                        fontSize: "14px",
                        fontWeight: 600,
                        color: "#1f2937",
                        whiteSpace: "nowrap",
                        overflow: "hidden",
                        textOverflow: "ellipsis",
                      }}
                    >
                      {file.name}
                    </p>
                    <div
                      style={{
                        fontSize: "12px",
                        color: "#6b7280",
                        display: "flex",
                        gap: "8px",
                        marginBottom: "4px",
                      }}
                    >
                      <span>{formatFileSize(file.size)}</span>
                      <span>•</span>
                      <span>{file.uploadedAt}</span>
                    </div>
                    {/* Show on-chain status */}
                    {file.onChainStatus && (
                      <div style={{ fontSize: "11px", marginTop: "4px" }}>
                        {file.onChainStatus === "pending" && (
                          <span style={{ color: "#f59e0b" }}>🔄 On-chain pending...</span>
                        )}
                        {file.onChainStatus === "confirmed" && (
                          <span style={{ color: "#10b981" }}>
                            ✓ On-chain {" "}
                            {onChainTxLinks[file.id] && (
                              <a
                                href={onChainTxLinks[file.id]}
                                target="_blank"
                                rel="noreferrer"
                                style={{ color: "#0ea5e9", textDecoration: "underline" }}
                              >
                                (view tx)
                              </a>
                            )}
                          </span>
                        )}
                        {file.onChainStatus === "failed" && (
                          <span style={{ color: "#ef4444" }}>✗ On-chain failed</span>
                        )}
                      </div>
                    )}
                  </div>
                </div>
                <div style={{ display: "flex", gap: "8px", alignItems: "center" }}>
                  <button
                    onClick={() => handleConvertFile(file)}
                    disabled={convertingFileId === file.id}
                    style={{
                      padding: "6px 12px",
                      backgroundColor: convertingFileId === file.id ? "#ccc" : "var(--pink, #e11d48)",
                      color: "white",
                      border: "none",
                      borderRadius: "6px",
                      fontSize: "12px",
                      fontWeight: 600,
                      cursor: convertingFileId === file.id ? "not-allowed" : "pointer",
                      transition: "all 0.3s",
                    }}
                    onMouseEnter={(e) => {
                      if (convertingFileId !== file.id) {
                        e.currentTarget.style.backgroundColor = "#be123c";
                      }
                    }}
                    onMouseLeave={(e) => {
                      if (convertingFileId !== file.id) {
                        e.currentTarget.style.backgroundColor = "var(--pink, #e11d48)";
                      }
                    }}
                    title="Convert this file"
                  >
                    {convertingFileId === file.id ? "Converting..." : "Convert"}
                  </button>
                  <button
                    onClick={() => handleDeleteFile(file.id)}
                    style={{
                      background: "none",
                      border: "none",
                      cursor: "pointer",
                      padding: "4px",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      color: "#ef4444",
                      transition: "all 0.3s",
                    }}
                    onMouseEnter={(e) => {
                      e.currentTarget.style.backgroundColor = "#fee2e2";
                      e.currentTarget.style.borderRadius = "4px";
                    }}
                    onMouseLeave={(e) => {
                      e.currentTarget.style.backgroundColor = "transparent";
                    }}
                    title="Delete this file"
                  >
                    <X size={18} />
                  </button>
                </div>
              </motion.div>
            ))}
          </div>
        </motion.div>
      )}

      {/* Modal Thông báo */}
      {showModal && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={() => setShowModal(false)}
          style={{
            position: "fixed",
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            backgroundColor: "rgba(0, 0, 0, 0.5)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            zIndex: 1000,
          }}
        >
          <motion.div
            initial={{ scale: 0.8, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            onClick={(e) => e.stopPropagation()}
            style={{
              backgroundColor: "white",
              borderRadius: "12px",
              padding: "32px",
              maxWidth: "400px",
              boxShadow: "0 20px 25px rgba(0, 0, 0, 0.15)",
              border: "2px solid var(--pink, #e11d48)",
              position: "relative",
            }}
          >
            <button
              onClick={() => setShowModal(false)}
              style={{
                position: "absolute",
                top: "16px",
                right: "16px",
                background: "none",
                border: "none",
                cursor: "pointer",
                padding: "4px",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              <X size={24} color="var(--pink, #e11d48)" />
            </button>

            <div style={{ textAlign: "center" }}>
              <h2
                style={{
                  fontSize: "20px",
                  fontWeight: 700,
                  marginBottom: "16px",
                  color: "#1f2937",
                }}
              >
                Upload Notification
              </h2>
              <p
                style={{
                  fontSize: "16px",
                  fontWeight: 600,
                  color: "var(--pink, #e11d48)",
                  marginBottom: "24px",
                }}
              >
                {modalMessage}
              </p>
              <button
                onClick={() => {
                  if (modalOnOk) {
                    try { modalOnOk(); } catch (e) { console.error(e); }
                    setModalOnOk(null);
                  }
                  setShowModal(false);
                }}
                style={{
                  padding: "12px 24px",
                  backgroundColor: "var(--pink, #e11d48)",
                  color: "white",
                  border: "2px solid var(--pink, #e11d48)",
                  borderRadius: "8px",
                  fontSize: "14px",
                  fontWeight: 700,
                  cursor: "pointer",
                  transition: "all 0.3s",
                }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.backgroundColor = "#be123c";
                  e.currentTarget.style.borderColor = "#be123c";
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.backgroundColor = "var(--pink, #e11d48)";
                  e.currentTarget.style.borderColor = "var(--pink, #e11d48)";
                }}
              >
                OK
              </button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </>
  );
}
