// components/Header.tsx
import WalletButton from "./WalletButton";
import React, { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'

export default function Header() {

  // Khởi tạo điều hướng
  const navigate = useNavigate()
  const [searchQuery, setSearchQuery] = useState('')
 
  // Hàm xử lý tìm kiếm
  const handleSearch = (e: React.ChangeEvent<HTMLInputElement>) => {
    setSearchQuery(e.target.value)
  }

  // Hàm xử lý submit form tìm kiếm
  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (searchQuery.trim()) {
      navigate(`/convert?search=${encodeURIComponent(searchQuery)}`)
      setSearchQuery('')
    }
  }

  // Hàm clear search
  const handleClearSearch = () => {
    setSearchQuery('')
  }
  
  return (
    <header className="header">
      <Link to="/" style={{
        fontSize: '28px',
        fontWeight: 700,
        color: 'var(--white)',
        textTransform: 'uppercase',
        letterSpacing: '2px'
      }}>
        <p>SUI-CONVERT </p>
      </Link>

      <form onSubmit={handleSearchSubmit} className="search-form">
        <input
          type="text"
          placeholder="Tìm kiếm file..."
          value={searchQuery}
          onChange={handleSearch}
          className="search-input"
        />
        {searchQuery && (
          <button
            type="button"
            onClick={handleClearSearch}
            className="search-clear"
            aria-label="Clear search"
          >
            ✕
          </button>
        )}
        <button type="submit" className="search-button">
          🔍
        </button>
      </form>

      <WalletButton />
    </header>
  );
}
