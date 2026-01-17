# SUI-CONVERT Move Contract Deployment Guide

## Overview
This guide walks through deploying the `upload_registry` Move contract to Sui testnet/devnet.

---

## Prerequisites

1. **Sui CLI** installed (https://docs.sui.io/guides/developer/getting-started/sui-install)
   - Verify: `sui --version`

2. **Wallet setup**:
   ```bash
   sui client envs
   sui client switch --env testnet
   sui client new-address ed25519
   ```

3. **Testnet SUI** for gas:
   - Go to Sui Discord faucet: https://discord.gg/sui
   - Request tokens in #testnet-faucet channel
   - Or use: `sui client faucet`

---

## Step 1: Build the Contract

Navigate to the Smart_Contract directory:
```bash
cd Smart_Contract
```

Build the contract:
```bash
sui move build
```

Expected output:
```
Built: BUILD SUCCESSFUL
```

---

## Step 2: Deploy to Testnet

### Option A: Direct Deploy (Recommended)

```bash
sui client publish --gas-budget 100000000 --skip-dependency-verification
```

**Important**: The `--skip-dependency-verification` flag helps with testnet deployments.

**Output** (save this!):
```
╭─────────────────────────────────────────────────────────────────────────────╮
│ Transaction Effects                                                         │
├─────────────────────────────────────────────────────────────────────────────┤
│ Status                                  Executed Successfully               │
│ Digest                                  0x...                               │
│ Gas Used                                ~ X SUI                             │
│ Object Changes                                                              │
│   Published Objects:                                                        │
│   ID: 0x1234567890abcdef... (THIS IS YOUR PACKAGE ID)                    │
│   Module: upload_registry                                                  │
│   Module: convertfile                                                      │
├─────────────────────────────────────────────────────────────────────────────┤
```

### Option B: Using a Deploy Script

Create `deploy.sh`:
```bash
#!/bin/bash
NETWORK=${1:-testnet}
sui client switch --env $NETWORK
sui move build
sui client publish --gas-budget 100000000 --skip-dependency-verification
```

Run:
```bash
chmod +x deploy.sh
./deploy.sh testnet
```

---

## Step 3: Record Package ID

After deployment, save the **Package ID** (the ID under "Published Objects"):

Example:
```
PACKAGE_ID=0xf1e2c3b4a5968778f1e2c3b4a5968778f1e2c3b4a5968778f1e2c3b4a5968778
```

Update `.env.local` in frontend:
```
VITE_SUI_PACKAGE_ID=0xf1e2c3b4a5968778f1e2c3b4a5968778f1e2c3b4a5968778f1e2c3b4a5968778
VITE_SUI_NETWORK=testnet
```

---

## Step 4: Verify Deployment

### Check Explorer

Go to: https://explorer.sui.io/packages/YOUR_PACKAGE_ID?network=testnet

You should see:
- Modules: `upload_registry`, `convertfile`
- Functions: `create_history`, `store_upload`, `store_batch`, etc.

### Call from CLI (Optional Test)

Create a test history:
```bash
sui client call --package $PACKAGE_ID \
  --module upload_registry \
  --function create_history \
  --gas-budget 5000000
```

Expected output:
```
│ Immutable Objects Created:                                                  │
│   ID: 0xabc123... (your new UploadHistory object)                        │
```

---

## Step 5: Frontend Integration

### Update `src/services/sui.ts`

The frontend is already configured to call `store_upload()`. Verify:

```typescript
export async function storeUploadOnChain(
  provider: any,
  packageId: string,     // Use VITE_SUI_PACKAGE_ID
  module: string,        // "upload_registry"
  func: string,          // "store_upload"
  metadata: { cid, filename, size, ts }
)
```

When user uploads the **6th file**, frontend automatically calls this function.

---

## Step 6: Test End-to-End Flow

1. **Start mock Walrus**:
   ```bash
   npm run mock:walrus
   ```

2. **Start frontend dev**:
   ```bash
   npm run dev
   ```

3. **Connect wallet** in browser (Sui testnet).

4. **Upload 5 PDF files** → stored locally.

5. **Upload 6th file**:
   - Frontend uploads to Walrus.
   - Calls smart contract `store_upload()`.
   - User signs tx in wallet.
   - On success: modal shows "File stored on-chain successfully!"
   - Explorer link appears (clickable).

6. **Verify on Explorer**:
   - Click explorer link to see transaction.
   - Check events emitted: `UploadEvent`.

---

## Troubleshooting

### Build Fails: "Cannot find Sui dependency"
- Ensure internet connection (downloads Sui framework).
- Try: `sui move build --fetch-deps-only`

### Deploy Fails: "Insufficient Gas"
- Increase `--gas-budget` to 200000000 or higher.
- Request more testnet tokens from faucet.

### Deploy Fails: "Dependency Not Found"
- Use flag: `sui client publish --skip-dependency-verification`

### Transaction Not Found on Explorer
- Wait 30 seconds (testnet can be slow).
- Check digest in terminal matches explorer URL.
- Ensure you're on correct network (testnet vs devnet).

### Frontend Can't Call Contract
- Verify `VITE_SUI_PACKAGE_ID` is set correctly.
- Check wallet is connected and on correct network.
- Open browser console for detailed error.

---

## Production Deployment

When ready for mainnet:

1. Deploy to mainnet:
   ```bash
   sui client switch --env mainnet
   sui client publish --gas-budget 100000000
   ```

2. Update frontend `.env.local`:
   ```
   VITE_SUI_NETWORK=mainnet
   VITE_SUI_PACKAGE_ID=0x...mainnet_package_id...
   ```

3. Consider:
   - Audit smart contract security.
   - Add rate-limiting to prevent abuse.
   - Set up indexer for efficient queries.
   - Test with real data at scale.

---

## Further Reading

- Sui Move Docs: https://docs.sui.io/concepts/sui-move-concepts
- Package Management: https://docs.sui.io/guides/developer/advanced-concepts/publishing-packages
- Events & Indexing: https://docs.sui.io/guides/developer/advanced-concepts/events-indexing
