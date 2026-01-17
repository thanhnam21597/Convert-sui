import React, { useRef } from 'react'
import { Link } from 'react-router-dom'
import { FileText, Zap, Image, FileJson, Copy, Scissors, Combine, Sparkles,Store, Shield, Ticket } from 'lucide-react'

interface PDFTool {
  id: string
  name: string
  icon: React.ReactNode
  badge?: string
}

const pdfTools: PDFTool[] = [
  { id: 'merge', name: 'PDF ↔ WORD', icon: <Combine size={24} /> },
  { id: 'compress', name: 'PDF ↔ IMAGE', icon: <Zap size={24} /> },
  { id: 'highlight', name: 'WORD ↔ IMAGE', icon: <Sparkles size={24} /> },
  { id: 'edit', name: 'Chỉnh sửa văn bản', icon: <FileText size={24} />, badge: '⭐' },
  { id: 'cut', name: 'Cắt', icon: <Scissors size={24} /> },
  { id: 'pdf-word', name: 'PDF ↔ WORD', icon: <FileJson size={24} /> },
  { id: 'summary', name: 'WORD ↔ IMAGE', icon: <Copy size={24} /> },
  { id: 'pdf-image', name: 'PDF ↔ Hình ảnh', icon: <Image size={24} /> },
  { id: 'translate', name: 'Dịch', icon: <FileText size={24} /> },
  { id: 'ocr', name: 'PDF OCR', icon: <FileText size={24} /> },
  { id: 'sign', name: 'PDF ↔ EXCEL', icon: <Copy size={24} /> },
  { id: 'request-signature', name: 'PDF ↔ Powerpoint', icon: <FileText size={24} /> },
]

export default function Home() {
  const toolsRef = useRef<HTMLDivElement>(null)

  const handleStartConvert = () => {
    toolsRef.current?.scrollIntoView({ behavior: 'smooth' })
  }
  
  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100">
      <section style={{
        backgroundColor: 'var(--cyan)',
        borderBottom: '4px solid var(--black)',
        padding: '80px 20px'
      }}>
        <div style={{
          maxWidth: '1400px',
          margin: '0 auto',
          textAlign: 'center'
        }}>
          <h1 style={{
            fontSize: window.innerWidth < 768 ? '48px' : '72px',
            fontWeight: 700,
            marginBottom: '24px',
            textTransform: 'uppercase',
            letterSpacing: '4px',
            lineHeight: 1.2
          }}>
            CONVERT FILE WITH SUI
          </h1>
          <p style={{
            fontSize: '18px',
            fontWeight: 600,
            marginBottom: '40px',
            maxWidth: '600px',
            margin: '0 auto 40px'
          }}>
            DECENTRALIZED SUI FILE ON SUI BLOCKCHAIN. CONVERT FILE WITH SUI & STABLECOINS. MAKE NFT VOUCHERS.
          </p>
          <div style={{
            display: 'flex',
            gap: '16px',
            justifyContent: 'center',
            flexWrap: 'wrap'
          }}>
            <button
              onClick={handleStartConvert}
              style={{
                padding: '16px 32px',
                backgroundColor: 'var(--pink)',
                border: '4px solid var(--black)',
                color: 'var(--white)',
                fontSize: '16px',
                fontWeight: 700,
                textTransform: 'uppercase',
                display: 'inline-block',
                textDecoration: 'none',
                transition: 'all 0.3s',
                cursor: 'pointer'
              }}
              className="neo-shadow-lg"
              onMouseEnter={(e) => {
                e.currentTarget.style.transform = 'translate(-4px, -4px)'
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.transform = 'translate(0, 0)'
              }}
            >
              START CONVERT
            </button>
          </div>
        </div>
      </section>
      <section style={{
        maxWidth: '1400px',
        margin: '60px auto',
        padding: '0 20px'
      }}>
      <div style={{
        display: 'grid',
        gridTemplateColumns: window.innerWidth < 768 ? '1fr' : 'repeat(4, 1fr)',
        gap: '24px'
      }}>
        <FeatureCard
          icon={<Shield size={32} />}
          title="SECURE ESCROW"
          description="SMART CONTRACT PROTECTION FOR USERS"
          color="var(--pink)"
        />
        <FeatureCard
          icon={<Zap size={32} />}
          title="INSTANT PAYMENT"
          description="PAY WITH SUI OR STABLECOINS IN SECONDS"
          color="var(--cyan)"
        />
        <FeatureCard
          icon={<Ticket size={32} />}
          title="NFT VOUCHERS"
          description="USERS DISCOUNT VOUCHERS AS NFTS"
          color="var(--yellow)"
        />
        <FeatureCard
          icon={<Store size={32} />}
          title="GLOBAL MARKET"
          description="USERS WORLDWIDE QUICKLY WITH FILE CONVERT NEEDS"
          color="var(--green)"
        />
      </div>
      </section>
      <section style={{
        maxWidth: '1400px',
        margin: '0 auto',
        padding: '80px 20px'
      }}
      ref={toolsRef}
      >
        <h2 style={{
          fontSize: '32px',
          fontWeight: 700,
          marginBottom: '16px',
          textAlign: 'center',
          textTransform: 'uppercase',
          letterSpacing: '2px'
        }}>
          Most popular tool
        </h2>

        <div style={{
          display: 'grid',
          gridTemplateColumns: window.innerWidth < 768 ? '1fr' : window.innerWidth < 1024 ? 'repeat(2, 1fr)' : 'repeat(3, 1fr)',
          gap: '20px',
          marginTop: '48px'
        }}>
          {pdfTools.map((tool) => (
            <Link
              key={tool.id}
              to={`/convert?tool=${tool.id}`}
              style={{
                padding: '32px 24px',
                backgroundColor: 'white',
                border: '2px solid #e5e7eb',
                borderRadius: '12px',
                display: 'flex',
                alignItems: 'center',
                gap: '16px',
                textDecoration: 'none',
                cursor: 'pointer',
                transition: 'all 0.3s ease',
                boxShadow: '0 4px 6px rgba(0, 0, 0, 0.1)'
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.borderColor = '#e11d48'
                e.currentTarget.style.boxShadow = '0 12px 24px rgba(225, 29, 72, 0.15)'
                e.currentTarget.style.transform = 'translateY(-4px)'
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.borderColor = '#e5e7eb'
                e.currentTarget.style.boxShadow = '0 4px 6px rgba(0, 0, 0, 0.1)'
                e.currentTarget.style.transform = 'translateY(0)'
              }}
            >
              <div style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                width: '48px',
                height: '48px',
                backgroundColor: '#f3f4f6',
                borderRadius: '8px',
                color: '#e11d48',
                flexShrink: 0
              }}>
                {tool.icon}
              </div>
              <div>
                <h3 style={{
                  margin: 0,
                  fontSize: '16px',
                  fontWeight: 700,
                  color: '#1f2937',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '8px'
                }}>
                  {tool.name}
                  {tool.badge && <span style={{ fontSize: '14px' }}>{tool.badge}</span>}
                </h3>
              </div>
            </Link>
          ))}
        </div>
      </section>
    </div>
  );
}

function FeatureCard({ icon, title, description, color }: { icon: React.ReactNode; title: string; description: string; color: string }) {
  return (
    <div style={{
      padding: '24px',
      backgroundColor: color,
      border: '4px solid var(--black)',
      textAlign: 'center'
    }}
    className="neo-shadow"
    >
      <div style={{
        display: 'flex',
        justifyContent: 'center',
        marginBottom: '16px'
      }}>
        {icon}
      </div>
      <h3 style={{
        fontSize: '16px',
        fontWeight: 700,
        marginBottom: '8px',
        textTransform: 'uppercase'
      }}>
        {title}
      </h3>
      <p style={{
        fontSize: '12px',
        fontWeight: 600
      }}>
        {description}
      </p>
    </div>
  )
}

