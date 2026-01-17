import { useState, useRef, useEffect } from "react";
import {
  useCurrentAccount,
  useConnectWallet,
  useDisconnectWallet,
  useWallets,
} from "@mysten/dapp-kit";

export default function WalletButton() {
  const account = useCurrentAccount();
  const wallets = useWallets();
  const { mutate: connect } = useConnectWallet();
  const { mutate: disconnect } = useDisconnectWallet();

  const [showModal, setShowModal] = useState(false);
  const [infoMessage, setInfoMessage] = useState("");

  // helper to try connecting or show install message
  function handleConnectByName(name: string) {
    const found = wallets.find((w) => w.name === name || w.name.toLowerCase().includes(name.toLowerCase()));
    if (found) {
      connect({ wallet: found });
      setShowModal(false);
      setInfoMessage("");
    } else {
      // Nếu wallet không có trong danh sách
      setInfoMessage(`${name} chưa được tìm thấy trên trình duyệt. Vui lòng cài đặt hoặc chọn ví khác.`);
    }
  }

  // If a wallet name is passed, return an inline SVG icon JSX
  function getIconForName(name: string) {
    const key = (name || "").toLowerCase();

    if (key.includes("slush")) {
      // New Slush logo (blue S) — replaced per user asset
      return (
        <svg viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg" aria-hidden="true" role="img">
          <defs>
            <linearGradient id="slushGrad" x1="0" x2="1" y1="0" y2="1">
              <stop offset="0%" stopColor="#2ED0FF" />
              <stop offset="55%" stopColor="#00A6FF" />
              <stop offset="100%" stopColor="#0066FF" />
            </linearGradient>
            <filter id="sBlur" x="-20%" y="-20%" width="140%" height="140%" filterUnits="objectBoundingBox">
              <feGaussianBlur stdDeviation="0.3" result="b" />
            </filter>
          </defs>

          <g fill="none" fillRule="evenodd">
            <path d="M13.5 22.6c6.3-8.4 29.6-10.6 40.1 0 6.6 6.4-9.8 17.8-15.2 22.9-6.4 5.9-17.8 9.6-24.3 4.8-6.6-4.9-7.2-12.9-4.2-19.7 1.3-3.1 4.1-6 3.6-8.0z" fill="url(#slushGrad)" filter="url(#sBlur)" opacity="0.96" />
            <path d="M22.8 29.8c7.8-5.8 23.6-5.0 28.6 2.1 2.4 3.2-1.5 7.2-4.4 9.6-4.9 3.9-12.4 7.9-18.2 8.6-4.1.5-9.8-1.1-12.7-4.0-3.1-3.1-3.5-7.6-2.6-11.6.5-2.4 2.7-5.4 9.3-4.7z" fill="#003F7F" opacity="0.22" />
          </g>
        </svg>
      );
    }

    if (key.includes("phantom")) {
      return (
        <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
          <rect width="24" height="24" rx="6" fill="#8A4BFF" />
          <path d="M8 14c1.5-2 5-2 6.5 0" stroke="#fff" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );
    }

    if (key.includes("okx") || key.includes("okex")) {
      // OKX official-like mark (gradient rounded square with inner mark)
      return (
        <svg viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg" aria-hidden="true" role="img">
          <defs>
            <linearGradient id="okxGrad" x1="0" x2="1" y1="0" y2="1">
              <stop offset="0%" stopColor="#00D1A3" />
              <stop offset="60%" stopColor="#00A3FF" />
              <stop offset="100%" stopColor="#6A5CFF" />
            </linearGradient>
          </defs>
          <g fill="none" fillRule="evenodd">
            <rect width="100" height="100" rx="18" fill="url(#okxGrad)" />
            <g transform="translate(18,20)" fill="#fff">
              <rect x="0" y="0" width="18" height="18" rx="3" />
              <rect x="28" y="0" width="44" height="6" rx="3" />
              <rect x="28" y="12" width="44" height="6" rx="3" />
            </g>
          </g>
        </svg>
      );
    }

    if (key.includes("wallet") && (key.includes("connect") || key.includes("connect"))) {
      return (
        <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
          <rect width="24" height="24" rx="6" fill="#2D3748" />
          <path d="M7 12h10" stroke="#fff" strokeWidth="1.6" strokeLinecap="round" />
          <path d="M9 9v6" stroke="#fff" strokeWidth="1.6" strokeLinecap="round" />
        </svg>
      );
    }

    if (key.includes("backpack")) {
      return (
        <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
          <rect x="3" y="5" width="18" height="14" rx="3" fill="#FFB020" />
          <path d="M7 10h10" stroke="#3b2f0b" strokeWidth="1.2" strokeLinecap="round" />
        </svg>
      );
    }

    // default generic wallet icon
    return (
      <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
        <rect width="20" height="14" x="2" y="5" rx="2" fill="#111827" />
        <circle cx="17" cy="12" r="2" fill="#fff" />
      </svg>
    );
  }

  // Nếu đã connect, hiển thị nút address với menu con (Đăng xuất)
  const [showMenu, setShowMenu] = useState(false);
  const dropdownRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    function onDocClick(e: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setShowMenu(false);
      }
    }
    document.addEventListener("click", onDocClick);
    return () => document.removeEventListener("click", onDocClick);
  }, []);

  if (account && account.address) {
    return (
      <div className="wallet-dropdown" ref={dropdownRef}>
        <button
          className="wallet-btn"
          onClick={() => setShowMenu((s) => !s)}
          aria-expanded={showMenu}
          aria-haspopup="menu"
        >
          {account.address.slice(0, 6)}...{account.address.slice(-4)}
        </button>

        {showMenu && (
          <div className="wallet-menu" role="menu" aria-label="Wallet menu">
            <button
              className="wallet-menu-item"
              role="menuitem"
              onClick={() => {
                disconnect();
                setShowMenu(false);
              }}
            >
              Đăng xuất
            </button>
          </div>
        )}
      </div>
    );
  }

  // Build a deduped list of wallets from `useWallets()` and add Slush only if it isn't detected
  function baseName(name = "") {
    return name
      .toLowerCase()
      .replace(/\s*(wallet|extension|snap|mobile|desktop|plugin)s?$/g, "")
      .trim();
  }

  const seen = new Map<string, any>();
  wallets.forEach((w) => {
    const b = baseName(w.name || "");
    if (!seen.has(b)) seen.set(b, w);
  });

  const uiWallets: Array<{ name: string; id: string; icon: any }>= [];

  // add Slush only if not present in detected wallets
  const hasSlush = Array.from(seen.keys()).some((k) => k.includes("slush"));
  if (!hasSlush) {
    uiWallets.push({ name: "Slush Wallet", id: "slush", icon: getIconForName("slush") });
  }

  for (const [b, w] of seen.entries()) {
    uiWallets.push({ name: w.name, id: `${w.name}-${b}`, icon: getIconForName(w.name) });
  }

  return (
    <>
      <button className="wallet-btn" onClick={() => setShowModal(true)}>
        Connect Wallet
      </button>

      {showModal && (
        <div
          className="wallet-modal-overlay"
          onClick={() => {
            setShowModal(false);
            setInfoMessage("");
          }}
        >
          <div
            className="wallet-modal"
            onClick={(e) => e.stopPropagation()}
            role="dialog"
            aria-modal="true"
            aria-label="Connect a Wallet"
          >
            <div className="wallet-modal-header">
              <h3>Connect a Wallet</h3>
              <button className="wallet-close" onClick={() => setShowModal(false)}>
                ✕
              </button>
            </div>

            <div className="wallet-grid">
              {uiWallets.map((w) => (
                <button
                  key={w.id}
                  className="wallet-card"
                  onClick={() => handleConnectByName(w.name)}
                >
                  <div className="wallet-icon">{w.icon}</div>
                  <div className="wallet-name">{w.name}</div>
                </button>
              ))}
            </div>

            {infoMessage && <div className="wallet-install-note">{infoMessage}</div>}

            <div style={{ textAlign: "right", marginTop: 12 }}>
              <button className="wallet-btn" onClick={() => setShowModal(false)}>
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
