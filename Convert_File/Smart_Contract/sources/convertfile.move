// 👉 quản lý quota 5 / 10 / +50 lượt,
//👉 lưu lịch sử file (Walrus blobId),
// dùng SUI testnet để trả phí.
//Lưu lịch sử file

//Lưu blob_id (Walrus)

//Lưu loại file

//Lưu timestamp

//Mỗi file là 1 object on-chain

//Đảm bảo an toàn

//Chỉ owner mới dùng được object

//Không thể gian lận số lượt
module convertfile::convertfile{
    //tạo các import cần thiết
    // Tạo object
      use sui::object::{Self, UID};
    // Lấy thông tin giao dịch
     use sui::tx_context::{Self, TxContext};
    // Quản lý coin SUI
    use sui::coin::Coin;
    // SUI coin type
    use sui::sui::SUI;
    // Chuyển object giữa các địa chỉ
    use sui::transfer;

    //Object lưu lịch sử file đã convert (CỐT LÕI) Hết lượt convert
    const EOUT_OF_QUOTA: u64 = 1;
    //Object quản lý quota người dùng trả <1 sui
    const EINSUFFICIENT_PAYMENT: u64 = 2;
    
    //Demo Counter (không dùng)
    // /// Counter struct to track conversion count
    // public struct Counter has key {
    //     id: UID,
    //     value: u64,
    // }

    // /// Create a new Counter with value = 0
    // public fun create(ctx: &mut TxContext): Counter {
    //     Counter {
    //         id: object::new(ctx),
    //         value: 0,
    //     }
    // }

    // /// Increment counter by 1
    // public fun increment(counter: &mut Counter) {
    //     counter.value = counter.value + 1;
    // }

    // /// Read value
    // public fun value(counter: &Counter): u64 {
    //     counter.value
    // }


    public struct UserUsage has key {
        id: object::UID,
        owner: address,
        remaining: u64,
        total_used: u64
    }

    public struct FileRecord has key {
        id: object::UID,
        owner: address,
        blob_id: vector<u8>,
        file_type: vector<u8>,
        timestamp: u64
    }
//Khởi tạo user (5 lượt free khi login)
    #[allow(lint(public_entry))]
    entry fun init_user(ctx: &mut tx_context::TxContext) {
        let sender = tx_context::sender(ctx);

        let user = UserUsage {
            id: object::new(ctx),
            owner: sender,
            remaining: 5,
            total_used: 0
        };

        transfer::transfer(user, sender);
    }

    //Trừ lượt khi convert file
    public fun consume_usage(user: &mut UserUsage) {
        assert!(user.remaining > 0, EOUT_OF_QUOTA);

        user.remaining = user.remaining - 1;
        user.total_used = user.total_used + 1;
    }
//Mua thêm lượt khi convert_File
    #[allow(lint(public_entry))]
    entry fun buy_usage(
        user: &mut UserUsage,
        payment: Coin<SUI>
    ) {
        let amount = payment.value();
        assert!(amount >= 1_000_000_000, EINSUFFICIENT_PAYMENT); // 1 SUI

        transfer::public_transfer(payment, @0x0);
        user.remaining = user.remaining + 50;
    }
    //Lưu lịch sử file đã convert
    #[allow(lint(public_entry))]
    entry fun save_file_record(
        blob_id: vector<u8>,
        file_type: vector<u8>,
        timestamp: u64,
        ctx: &mut tx_context::TxContext
    ) {
        let sender = tx_context::sender(ctx);

        let record = FileRecord {
            id: object::new(ctx),
            owner: sender,
            blob_id,
            file_type,
            timestamp
        };

        transfer::transfer(record, sender);
    }
}



