declare module "@mysten/sui.js" {
  export class TransactionBlock {
    constructor();
    // allow any usage
    [k: string]: any;
  }
  export const Transaction: any;
}
