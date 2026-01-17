# Move Contract API Reference

## Module: `suiconvert::upload_registry`

### Structs

#### `UploadRecord`
```move
public struct UploadRecord has copy, drop, store {
    cid: String,           // Walrus CID (e.g., "walrus:abc123def...")
    filename: String,      // Original filename
    size: u64,            // File size in bytes
    timestamp: u64,       // Epoch timestamp when uploaded
}
```

#### `UploadHistory` (Key object - stored on-chain)
```move
public struct UploadHistory has key {
    id: UID,
    owner: address,       // Owner of this history
    uploads: vector<UploadRecord>,  // All uploaded files
    sequence: u64,        // Total count of uploads ever made
}
```

#### `UploadEvent`
```move
public struct UploadEvent has copy, drop {
    uploader: address,    // Address that uploaded
    cid: String,         // Walrus CID
    filename: String,    // Filename
    size: u64,          // File size
    timestamp: u64,     // When uploaded
    sequence: u64,      // Sequence number in owner's history
}
// Emitted via: event::emit(UploadEvent { ... })
```

---

### Public Functions

#### `create_history(ctx: &mut TxContext): UploadHistory`
**Creates a new empty upload history for the caller.**

**Parameters:**
- `ctx: &mut TxContext` — Transaction context (provides sender address)

**Returns:**
- `UploadHistory` — New history object (owned by caller)

**Usage (CLI):**
```bash
sui client call --package $PKG \
  --module upload_registry \
  --function create_history \
  --gas-budget 5000000
```

**Frontend (JavaScript):**
```typescript
const tx = new TransactionBlock();
tx.moveCall({
  target: `${packageId}::upload_registry::create_history`,
  arguments: [],
});
const resp = await provider.signAndExecuteTransactionBlock({ transactionBlock: tx });
```

---

#### `store_upload(history: &mut UploadHistory, cid: String, filename: String, size: u64, ctx: &TxContext)`
**Adds a single upload record to the history.**

**Parameters:**
- `history: &mut UploadHistory` — Mutable reference to history object (must be owned by caller)
- `cid: String` — Walrus CID (e.g., "walrus:abc123")
- `filename: String` — Original filename
- `size: u64` — File size in bytes
- `ctx: &TxContext` — Transaction context (for verification and timestamp)

**Aborts if:**
- Caller is not the owner of `history`
- `cid` is empty

**Emits:**
- `UploadEvent` with the new upload record

**Frontend Usage:**
```typescript
const tx = new TransactionBlock();
tx.moveCall({
  target: `${packageId}::upload_registry::store_upload`,
  arguments: [
    tx.object(historyObjectId),        // existing UploadHistory object
    tx.pure("walrus:abc123", "string"), // CID
    tx.pure("myfile.pdf", "string"),   // filename
    tx.pure(1024000, "u64"),           // size in bytes
  ],
});
const resp = await provider.signAndExecuteTransactionBlock({ transactionBlock: tx });
```

---

#### `store_batch(history: &mut UploadHistory, cids: vector<String>, filenames: vector<String>, sizes: vector<u64>, ctx: &TxContext)`
**Stores multiple upload records in a single transaction (gas-efficient).**

**Parameters:**
- `history: &mut UploadHistory` — Mutable reference
- `cids: vector<String>` — List of Walrus CIDs
- `filenames: vector<String>` — List of filenames (must match cids length)
- `sizes: vector<u64>` — List of file sizes (must match cids length)
- `ctx: &TxContext` — Transaction context

**Aborts if:**
- Caller is not owner
- Vector lengths don't match
- Any CID is empty

**Emits:**
- Multiple `UploadEvent` entries (one per file)

---

### View Functions (Read-Only)

#### `upload_count(history: &UploadHistory): u64`
**Returns the total number of uploads in the history.**

```move
let count = upload_registry::upload_count(&history);
```

---

#### `sequence_number(history: &UploadHistory): u64`
**Returns the sequence number (same as upload_count currently).**

```move
let seq = upload_registry::sequence_number(&history);
```

---

#### `is_owner(history: &UploadHistory, addr: address): bool`
**Checks if an address is the owner of the history.**

```move
let owned = upload_registry::is_owner(&history, @0x123);
```

---

#### `get_uploads(history: &UploadHistory): vector<UploadRecord>`
**Returns a copy of all uploads in the history.**

```move
let all_records = upload_registry::get_uploads(&history);
```

---

#### `get_upload_at(history: &UploadHistory, index: u64): Option<UploadRecord>`
**Returns the upload at the given index (if exists).**

```move
let maybe_record = upload_registry::get_upload_at(&history, 0);
if (option::is_some(&maybe_record)) {
    let record = option::extract(&mut maybe_record);
    // use record
}
```

---

## Frontend Integration Summary

**When file count >= 6 (6th file upload):**

1. Frontend calls `store_upload()`:
   ```typescript
   storeUploadOnChain(
     provider,
     "0x1234...",  // packageId from env
     "upload_registry",
     "store_upload",
     { cid: "walrus:xyz", filename: "file.pdf", size: 102400, ts: 1234567890 }
   );
   ```

2. Move contract:
   - Verifies caller == owner (via tx signer).
   - Adds record to owner's `UploadHistory`.
   - Emits `UploadEvent`.

3. Frontend:
   - Catches tx digest.
   - Shows explorer link.
   - Updates UI: `onChainStatus = "confirmed"`.

---

## Error Codes

| Code | Constant | Meaning |
|------|----------|---------|
| 0 | EUNAUTHORIZED | Caller is not the owner of UploadHistory |
| 1 | EINVALID_CID | CID is empty or invalid |
| 2 | EMAX_UPLOADS_EXCEEDED | (Reserved for future quota enforcement) |

---

## Example: Full Workflow (Move)

```move
// 1. Create history
let history = upload_registry::create_history(ctx);

// 2. Store uploads one by one
upload_registry::store_upload(
  &mut history,
  string::utf8(b"walrus:abc123"),
  string::utf8(b"document.pdf"),
  2048u64,
  ctx
);

// 3. Check count
let count = upload_registry::upload_count(&history);
assert!(count == 1, 0);

// 4. Get all uploads
let records = upload_registry::get_uploads(&history);
```

---

## Testing

Unit tests are included in the Move contract:

```bash
sui move test
```

Expected output:
```
test upload_registry::test_create_history ... ok
test upload_registry::test_store_upload ... ok
```
