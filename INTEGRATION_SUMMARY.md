# SUI-CONVERT: Complete Integration Summary

## 🎯 System Overview

**Goal**: Frontend → Upload file to Walrus → On-chain record (Sui smart contract) when file count ≥ 6

**Key Features**:
- ✅ Resumable file upload to mock Walrus (or real Walrus)
- ✅ File stored locally (browser + localStorage)
- ✅ Automatic on-chain storage when 6th file uploaded
- ✅ Wallet integration (Sui dApp Kit)
- ✅ Transaction explorer links
- ✅ Event emission for indexing

---

## 📁 File Structure

```
Project Root
├── Smart_Contract/
│   ├── sources/
│   │   ├── convertfile.move          (existing quota/core logic)
│   │   └── upload_registry.move      (NEW: on-chain upload history)
│   ├── Move.toml                     (updated: Sui dependency)
│   ├── DEPLOYMENT.md                 (NEW: deployment guide)
│   ├── CONTRACT_API.md               (NEW: contract API reference)
│   └── TEST_GUIDE.md                 (NEW: end-to-end testing guide)
│
└── suipdf-frontend/
    ├── src/
    │   ├── services/
    │   │   ├── walrus.ts             (file upload to mock/real Walrus)
    │   │   └── sui.ts                (smart contract interaction)
    │   ├── Components/
    │   │   └── UploadBox.tsx         (upload UI + Walrus + on-chain call)
    │   └── Page/
    │       └── Convert.tsx            (main convert page)
    ├── mock-walrus-server.js         (mock Walrus storage server)
    ├── .env.example                  (environment template)
    ├── package.json                  (with mock:walrus script)
    └── README (this file)
```

---

## 🔄 Complete Data Flow

### 1. User uploads file (1-5 files)
```
User selects file
    ↓
UploadBox.handleFilesUpload()
    ↓
Create UploadedFile entry (local state + localStorage)
    ↓
uploadAndMaybeStoreOnChain(file)
    ↓
uploadToWalrus(file) → sends to http://localhost:8081/upload
    ↓
Mock server: save file, generate CID, return URL
    ↓
Update file entry: walrusUrl, walrusCid
    ↓
Check: file count < 6? → skip on-chain
    ↓
UI shows file in "Upload History"
```

### 2. User uploads 6th file (on-chain triggered)
```
User uploads file #6
    ↓
handleFilesUpload() → create entry, upload to Walrus
    ↓
uploadAndMaybeStoreOnChain() detects count >= 6
    ↓
Check: user logged in + packageId configured?
    ↓
Call storeUploadOnChain(provider, packageId, metadata)
    ↓
Build TransactionBlock:
  - Move call: upload_registry::store_upload(...)
  - Args: cid, filename, size, ts
    ↓
provider.signAndExecuteTransactionBlock()
    ↓
Wallet prompts user to sign
    ↓
Sui network executes tx
    ↓
Move contract:
  - Verifies sender == owner
  - Adds UploadRecord to history
  - Increments sequence
  - Emits UploadEvent
    ↓
Tx confirmed → txDigest returned
    ↓
Frontend:
  - onChainStatus = "confirmed"
  - txLink = getTxExplorerUrl(txDigest)
  - Show "✓ On-chain (view tx)"
    ↓
UI shows clickable explorer link
```

---

## 🛠️ Setup Checklist

### Backend (Smart Contract)

- [ ] **1. Build contract**
  ```bash
  cd Smart_Contract && sui move build
  ```

- [ ] **2. Deploy to testnet**
  ```bash
  sui client switch --env testnet
  sui client publish --gas-budget 100000000 --skip-dependency-verification
  ```
  → Save **PACKAGE_ID**

- [ ] **3. Verify on explorer**
  ```
  https://explorer.sui.io/packages/{PACKAGE_ID}?network=testnet
  ```

### Frontend Setup

- [ ] **4. Configure environment** (`.env.local`):
  ```
  VITE_SUI_NETWORK=testnet
  VITE_SUI_PACKAGE_ID=0x...
  VITE_WALRUS_URL=http://localhost:8081
  ```

- [ ] **5. Install dependencies**
  ```bash
  cd suipdf-frontend && npm install
  ```

- [ ] **6. Start mock Walrus** (Terminal 1):
  ```bash
  npm run mock:walrus
  # http://localhost:8081/health ✓
  ```

- [ ] **7. Start frontend** (Terminal 2):
  ```bash
  npm run dev
  # http://localhost:5173 (or shown port)
  ```

- [ ] **8. Connect wallet** (Browser):
  - Click "Connect Wallet"
  - Select Sui Wallet extension
  - Switch to Testnet
  - Approve connection

### Testing

- [ ] **9. Upload 1-5 files** (PDF or Word depending on page)
  - Files appear in "Upload History"
  - Files saved to localStorage
  - Files saved to Walrus (check `mock-uploads/`)

- [ ] **10. Upload 6th file**
  - After Walrus upload, wallet prompts to sign
  - After signing, tx pending → confirmed
  - Explorer link appears in file row
  - Click link → see UploadEvent in explorer

---

## 🔑 Key Components Explained

### 1. `src/services/walrus.ts`
**Purpose**: Upload files to storage (mock or real Walrus)

**Exports**:
- `uploadToWalrus(file: File): Promise<UploadResult>`
  - Returns: `{ cid, url, name, size }`

**Config**:
- Endpoint: `import.meta.env.VITE_WALRUS_URL`

---

### 2. `src/services/sui.ts`
**Purpose**: Interact with Sui smart contract

**Exports**:
- `storeUploadOnChain(provider, packageId, module, func, metadata)`
  - Builds TransactionBlock
  - Calls Move function
  - Returns: `{ digest, status }`

- `getTxExplorerUrl(txDigest: string): string`
  - Returns explorer link

- `getOnChainUploadCount(rpcUrl, address, packageId): Promise<u64>`
  - Placeholder for querying count (optional)

**Config**:
- Network: `import.meta.env.VITE_SUI_NETWORK` (testnet/devnet/mainnet)
- Explorer base: computed from network

---

### 3. `src/Components/UploadBox.tsx`
**Purpose**: Main upload UI component

**Key additions**:
- `uploadAndMaybeStoreOnChain(file, fileEntry)`
  - Orchestrates Walrus upload → on-chain call
  - Handles errors gracefully

- UI shows on-chain status:
  - 🔄 "On-chain pending..." (while tx in flight)
  - ✓ "On-chain (view tx)" (confirmed)
  - ✗ "On-chain failed" (error)

---

### 4. `Smart_Contract/sources/upload_registry.move`
**Purpose**: On-chain upload history storage

**Key structures**:
- `UploadRecord` — single file metadata
- `UploadHistory` — per-user file list + counter
- `UploadEvent` — emitted for indexing

**Key functions**:
- `create_history()` → new UploadHistory for sender
- `store_upload(history, cid, filename, size, ctx)` → add record + emit event
- `store_batch(...)` → add multiple in one tx (gas-efficient)

---

## 🚀 Deployment Path

### Development (Local)
```
Frontend: http://localhost:5173
Mock Walrus: http://localhost:8081
Move Contract: Deployed to testnet
```

### Staging (Testnet)
```
Frontend: Your testnet domain
Real Walrus: Walrus testnet endpoint (or mock)
Move Contract: Deployed to testnet
```

### Production (Mainnet)
```
Frontend: Production domain
Real Walrus: Walrus mainnet endpoint
Move Contract: Deployed to mainnet
```

---

## 📊 Data Persistence

### Local (Browser)
- **Key**: `uploadHistory_pdf` / `uploadHistory_word` (mode-specific)
- **Value**: JSON array of `UploadedFile` objects
- **Scope**: Per browser, cleared on localStorage clear

### Walrus (Storage)
- **Files**: Saved in `mock-uploads/` (for mock)
- **Index**: `mock-uploads/index.json`
- **CID**: `walrus:...` (mock) or real Walrus CID

### On-chain (Sui)
- **Object**: `UploadHistory` (owned by user)
- **Stored**: `vector<UploadRecord>` in object
- **Indexed**: Via emitted `UploadEvent`

---

## 🔐 Security Notes

### Current (Dev/Test)
- Mock Walrus has no auth (dev only)
- Move contract verifies signer == owner
- No file size/type validation on contract

### Production Recommendations
- Implement rate-limiting on Walrus upload
- Add file size limits (prevent spam)
- Require user to sign an intent msg before upload
- Audit Move contract
- Consider private RPC if sensitive
- Implement CORS restrictions

---

## 🐛 Debugging Tips

### Frontend
```javascript
// Check env vars
console.log(import.meta.env.VITE_SUI_PACKAGE_ID)

// Check localStorage
console.log(JSON.parse(localStorage.getItem("uploadHistory_pdf")))

// Check Walrus upload
fetch("http://localhost:8081/health")

// Check wallet connection
console.log(window.sui?.getAccount())
```

### Move Contract
```bash
# Build with verbose output
sui move build --verbose

# Run tests
sui move test

# Simulate tx (check gas cost)
sui client call ... --dry-run
```

### Explorer
```
https://explorer.sui.io/packages/YOUR_PACKAGE_ID?network=testnet
# Look for:
# - Modules: upload_registry
# - Events: UploadEvent (when 6th file uploaded)
```

---

## 📚 Documentation Files

| File | Purpose |
|------|---------|
| `DEPLOYMENT.md` | Step-by-step deployment guide |
| `CONTRACT_API.md` | Move contract API reference |
| `TEST_GUIDE.md` | Manual testing checklist |

---

## ✅ Next Steps

1. **Deploy contract** (DEPLOYMENT.md)
2. **Configure frontend** (.env.local)
3. **Test locally** (TEST_GUIDE.md)
4. **Deploy to staging** (update .env)
5. **Production audit** (security review)
6. **Deploy to mainnet** (production deployment)

---

## 🎉 Summary

You now have:
- ✅ Mock Walrus storage server (dev)
- ✅ Frontend upload UI with Walrus integration
- ✅ Smart contract for on-chain history
- ✅ Wallet integration (sign txes)
- ✅ Explorer links for transparency
- ✅ Complete documentation

Ready to test! 🚀
