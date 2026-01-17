import { useCurrentAccount } from "@mysten/dapp-kit";

export function useWalletAddress() {
  const account = useCurrentAccount();
  return account?.address ?? null;
}
