# Quick Test Guide: Move Contract + Frontend

## Prerequisites
- Sui CLI installed and configured for testnet
- Node.js 18+ (for frontend)
- Deployed upload_registry contract (see DEPLOYMENT.md)

---

## 1. Verify Contract Builds

```bash
cd Smart_Contract
sui move build
```

Expected: "BUILD SUCCESSFUL"

---

## 2. Run Contract Unit Tests

```bash
cd Smart_Contract
sui move test
```

Expected output:
```
test upload_registry::test_create_history ... ok (gas usage: ~100)
test upload_registry::test_store_upload ... ok (gas usage: ~500)
```

---

## 3. Deploy Contract

```bash
sui client publish --gas-budget 100000000 --skip-dependency-verification
```

Save the **Package ID** from output.

---

## 4. Configure Frontend

Create or update `suipdf-frontend/.env.local`:
```
VITE_SUI_NETWORK=testnet
VITE_SUI_PACKAGE_ID=0x<YOUR_PACKAGE_ID_FROM_STEP_3>
VITE_WALRUS_URL=http://localhost:8081
```

---

## 5. Start Services

### Terminal 1: Mock Walrus Server
```bash
cd suipdf-frontend
npm install  # if needed
npm run mock:walrus
# Expected: "Mock Walrus server running on http://localhost:8081"
```

### Terminal 2: Frontend Dev
```bash
cd suipdf-frontend
npm install  # if needed
npm run dev
# Expected: "VITE v... ready in ... ms"
```

---

## 6. Test Upload Flow (Manual)

1. **Open browser**: http://localhost:5173 (or shown port)

2. **Connect wallet**:
   - Click "Connect Wallet"
   - Select Sui wallet (Sui testnet)
   - Approve connection

3. **Navigate to convert page**:
   - Go to `/convert?tool=compress` (PDF mode)
   - Or `/convert?tool=highlight` (Word mode)

4. **Upload 5 files** (matching mode):
   - Files appear in "Upload History"
   - Status: "local" (no on-chain tx yet)

5. **Upload 6th file**:
   - File appears in history
   - After upload to Walrus → "On-chain pending..."
   - Wallet prompts to sign tx
   - After confirmation → "✓ On-chain (view tx)"
   - Explorer link appears

6. **Click "view tx"**:
   - Opens Sui explorer at tx detail page
   - See events emitted: `UploadEvent`

---

## 7. Debug / Logs

### Frontend Console (DevTools F12)
```javascript
// Check environment
console.log(import.meta.env.VITE_SUI_PACKAGE_ID)

// Check localStorage history
JSON.parse(localStorage.getItem("uploadHistory_pdf"))

// Check wallet connection
window.sui?.getAccount().then(a => console.log(a))
```

### Mock Walrus Logs
- Server logs show POST /upload requests
- Check `mock-uploads/` directory for saved files
- Check `mock-uploads/index.json` for metadata

### Move Events
- Go to: https://explorer.sui.io/packages/YOUR_PACKAGE_ID?network=testnet
- Click on events tab
- Filter by module: `upload_registry`
- Should see `UploadEvent` entries when 6th file is stored

---

## 8. Troubleshooting

### Wallet can't sign transaction
- **Issue**: Wallet not connected or on wrong network
- **Fix**: Reconnect wallet, ensure it's set to testnet

### "Package ID not found" error
- **Issue**: VITE_SUI_PACKAGE_ID not set or incorrect
- **Fix**: Copy exact package ID from deployment output into .env.local

### Upload stops at "On-chain pending..."
- **Issue**: Tx taking long to confirm (testnet can be slow)
- **Fix**: Wait 30+ seconds, check explorer with tx digest from console

### Mock Walrus server not responding
- **Issue**: Port 8081 already in use
- **Fix**: 
  ```bash
  # Kill process using 8081
  lsof -i :8081  # (macOS/Linux)
  netstat -ano | findstr :8081  # (Windows)
  # Run mock on different port
  WALRUS_PORT=8082 npm run mock:walrus
  # Update VITE_WALRUS_URL=http://localhost:8082
  ```

### Contract module not found on explorer
- **Issue**: Package ID wrong or contract not deployed
- **Fix**: 
  - Verify package ID matches
  - Deploy contract again: `sui client publish ...`
  - Wait for block confirmation

---

## 9. Test on CLI (Advanced)

### Create UploadHistory
```bash
PACKAGE_ID=0x...
ADDRESS=$(sui client active-address)

sui client call --package $PACKAGE_ID \
  --module upload_registry \
  --function create_history \
  --gas-budget 5000000
```

Save the **object ID** from "Immutable Objects Created"

### Store Upload (requires existing history object)
```bash
HISTORY_OBJ_ID=0x...

sui client call --package $PACKAGE_ID \
  --module upload_registry \
  --function store_upload \
  --type-args [] \
  --args $HISTORY_OBJ_ID \
    '\"walrus:test123\"' \
    '\"example.pdf\"' \
    1024 \
  --gas-budget 5000000
```

---

## 10. Performance Notes

- **Gas cost** for `store_upload()`: ~500-1000 MIST
- **Upload to Walrus**: ~500ms-2s (depends on network)
- **Tx confirmation**: ~2-10s on testnet
- **Batch store**: ~2-3s for 10 files (more efficient than individual calls)

---

Done! 🎉 Your complete on-chain upload system is ready.

For production, see DEPLOYMENT.md for mainnet deployment steps.
