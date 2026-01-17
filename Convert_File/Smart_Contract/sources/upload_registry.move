// Upload Registry Contract for SUI-CONVERT
// Manages upload history and on-chain storage of file metadata

module suiconvert::upload_registry {
    use sui::object::{Self, UID};
    use sui::tx_context::{Self, TxContext};
    use sui::event;
    use std::string::String;
    use std::vector;

    // ==================== Constants ====================
    const EUNAUTHORIZED: u64 = 0;
    const EINVALID_CID: u64 = 1;
    const EMAX_UPLOADS_EXCEEDED: u64 = 2;

    // ==================== Structs ====================

    /// Record of a single file upload
    public struct UploadRecord has copy, drop, store {
        cid: String,
        filename: String,
        size: u64,
        timestamp: u64,
    }

    /// Event emitted when a file is successfully stored
    public struct UploadEvent has copy, drop {
        uploader: address,
        cid: String,
        filename: String,
        size: u64,
        timestamp: u64,
        sequence: u64,
    }

    /// User's upload history and quota tracking
    public struct UploadHistory has key {
        id: UID,
        owner: address,
        uploads: vector<UploadRecord>,
        sequence: u64, // Total uploads (used to trigger on-chain storage at count=6)
    }

    // ==================== Init / Getter Functions ====================

    /// Initialize an empty UploadHistory for the caller
    public fun create_history(ctx: &mut TxContext): UploadHistory {
        let sender = tx_context::sender(ctx);
        UploadHistory {
            id: object::new(ctx),
            owner: sender,
            uploads: vector::empty(),
            sequence: 0,
        }
    }

    /// Get the number of uploads for a history object
    public fun upload_count(history: &UploadHistory): u64 {
        vector::length(&history.uploads)
    }

    /// Get the sequence number (total uploads recorded)
    public fun sequence_number(history: &UploadHistory): u64 {
        history.sequence
    }

    /// Check if a history belongs to a given address
    public fun is_owner(history: &UploadHistory, addr: address): bool {
        history.owner == addr
    }

    // ==================== Core Function: Store Upload ====================

    /// Store an upload record (called by frontend when file count >= 6)
    /// Verifies caller is owner, adds record, emits event, increments sequence
    public fun store_upload(
        history: &mut UploadHistory,
        cid: String,
        filename: String,
        size: u64,
        ctx: &TxContext,
    ) {
        let sender = tx_context::sender(ctx);
        
        // Verify ownership
        assert!(history.owner == sender, EUNAUTHORIZED);
        
        // Verify CID is not empty
        assert!(!cid_is_empty(&cid), EINVALID_CID);
        
        // Create record
        let record = UploadRecord {
            cid,
            filename: filename,
            size,
            timestamp: tx_context::epoch(ctx),
        };
        
        // Add to history
        vector::push_back(&mut history.uploads, record);
        history.sequence = history.sequence + 1;
        
        // Emit event for indexing
        event::emit(UploadEvent {
            uploader: sender,
            cid: cid,
            filename: filename,
            size,
            timestamp: tx_context::epoch(ctx),
            sequence: history.sequence,
        });
    }

    /// Batch store multiple uploads (gas-efficient)
    public fun store_batch(
        history: &mut UploadHistory,
        cids: vector<String>,
        filenames: vector<String>,
        sizes: vector<u64>,
        ctx: &TxContext,
    ) {
        let sender = tx_context::sender(ctx);
        assert!(history.owner == sender, EUNAUTHORIZED);
        
        let len = vector::length(&cids);
        assert!(vector::length(&filenames) == len, EINVALID_CID);
        assert!(vector::length(&sizes) == len, EINVALID_CID);
        
        let mut i = 0;
        while (i < len) {
            let cid = *vector::borrow(&cids, i);
            let filename = *vector::borrow(&filenames, i);
            let size = *vector::borrow(&sizes, i);
            
            assert!(!cid_is_empty(&cid), EINVALID_CID);
            
            let record = UploadRecord {
                cid: cid,
                filename: filename,
                size,
                timestamp: tx_context::epoch(ctx),
            };
            
            vector::push_back(&mut history.uploads, record);
            history.sequence = history.sequence + 1;
            
            event::emit(UploadEvent {
                uploader: sender,
                cid: cid,
                filename: filename,
                size,
                timestamp: tx_context::epoch(ctx),
                sequence: history.sequence,
            });
            
            i = i + 1;
        };
    }

    // ==================== Helper Functions ====================

    /// Check if CID string is empty
    fun cid_is_empty(cid: &String): bool {
        std::string::length(cid) == 0
    }

    // ==================== View Functions ====================

    /// Get all uploads for a history (read-only)
    public fun get_uploads(history: &UploadHistory): vector<UploadRecord> {
        history.uploads
    }

    /// Get a single upload by index
    public fun get_upload_at(history: &UploadHistory, index: u64): Option<UploadRecord> {
        if (index < vector::length(&history.uploads)) {
            option::some(*vector::borrow(&history.uploads, index))
        } else {
            option::none()
        }
    }

    #[test_only]
    use std::option;

    // ==================== Tests ====================

    #[test]
    fun test_create_history() {
        let ctx = tx_context::dummy();
        let history = create_history(&mut ctx);
        assert!(upload_count(&history) == 0, 0);
        assert!(sequence_number(&history) == 0, 0);
    }

    #[test]
    fun test_store_upload() {
        use std::string;
        
        let ctx = tx_context::dummy();
        let mut history = create_history(&mut ctx);
        
        let cid = string::utf8(b"walrus:abc123");
        let filename = string::utf8(b"test.pdf");
        let size = 1024u64;
        
        store_upload(&mut history, cid, filename, size, &ctx);
        
        assert!(upload_count(&history) == 1, 0);
        assert!(sequence_number(&history) == 1, 0);
    }
}
