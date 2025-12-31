'use client';

import Link from 'next/link';
import { OBJECT_CARDS } from '@/lib/objects';

export default function SelectPage() {
  return (
    <div style={{ minHeight: '100vh', padding: '3rem 2rem', maxWidth: '1200px', margin: '0 auto' }}>
      <div style={{ marginBottom: '2rem' }}>
        <Link href="/" style={{ 
          color: '#aaaaaa', 
          fontSize: '0.95rem', 
          display: 'flex', 
          alignItems: 'center', 
          gap: '0.5rem',
          fontWeight: '400',
        }}>
          <img src="/dooink.png" alt="Dooink" style={{ height: '24px', width: 'auto' }} />
          <span>← 홈으로</span>
        </Link>
      </div>
      
      <div style={{ textAlign: 'center', marginBottom: '4rem' }}>
        <img
          src="/dooink.png"
          alt="Dooink"
          style={{
            height: '70px',
            width: 'auto',
            marginBottom: '1.5rem',
          }}
        />
        <h1 style={{ 
          fontSize: '2rem', 
          marginBottom: '0.5rem',
          fontWeight: '600',
          color: '#ffffff',
        }}>
          개체를 선택하세요
        </h1>
      </div>

      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))',
          gap: '1.5rem',
        }}
      >
        {OBJECT_CARDS.map((obj) => (
          <Link key={obj.id} href={`/session/new?objectId=${obj.id}`}>
            <div
              style={{
                backgroundColor: '#2a2a2a',
                borderRadius: '16px',
                padding: '2.5rem',
                textAlign: 'center',
                cursor: 'pointer',
                transition: 'all 0.2s ease',
                border: '1px solid #3a3a3a',
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.backgroundColor = '#333333';
                e.currentTarget.style.transform = 'translateY(-4px)';
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.backgroundColor = '#2a2a2a';
                e.currentTarget.style.transform = 'translateY(0)';
              }}
            >
              <div style={{ fontSize: '4rem', marginBottom: '1rem' }}>
                {obj.emoji}
              </div>
              <div style={{ fontSize: '1.2rem', fontWeight: '600', marginBottom: '0.5rem', color: '#ffffff' }}>
                {obj.label}
              </div>
              <div style={{ fontSize: '0.9rem', color: '#aaaaaa' }}>
                {obj.description}
              </div>
            </div>
          </Link>
        ))}
      </div>
    </div>
  );
}


