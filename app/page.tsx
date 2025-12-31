'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { SessionData } from '@/types';

export default function HomePage() {
  const [sessions, setSessions] = useState<SessionData[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchSessions();
  }, []);

  const fetchSessions = async () => {
    try {
      const res = await fetch('/api/sessions');
      const data = await res.json();
      setSessions(data.slice(0, 10)); // 최근 10개
    } catch (error) {
      console.error('세션 로드 실패:', error);
    } finally {
      setLoading(false);
    }
  };

  const getEnergyTag = (metricsJson: string): string => {
    try {
      const metrics = JSON.parse(metricsJson);
      if (metrics.energyScore > 0.7) return 'energetic';
      if (metrics.assertivenessScore > 0.6) return 'assertive';
      if (metrics.pauseCount > 5) return 'hesitant';
      return 'calm';
    } catch {
      return 'unknown';
    }
  };

  return (
    <div style={{ minHeight: '100vh', padding: '3rem 2rem', maxWidth: '1200px', margin: '0 auto' }}>
      {/* 로고만 표시 */}
      <div style={{ textAlign: 'center', marginBottom: '4rem' }}>
        <img
          src="/dooink.png"
          alt="Dooink"
          style={{
            height: '80px',
            width: 'auto',
          }}
        />
      </div>
      
      <div style={{ textAlign: 'center', marginBottom: '4rem' }}>
        <Link href="/select">
          <button
            style={{
              padding: '0.875rem 2rem',
              fontSize: '1rem',
              backgroundColor: '#ffffff',
              color: '#000000',
              borderRadius: '12px',
              fontWeight: '500',
              transition: 'all 0.2s ease',
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.opacity = '0.85';
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.opacity = '1';
            }}
          >
            New Session
          </button>
        </Link>
      </div>

      <div>
        <h2 style={{ 
          fontSize: '1.5rem', 
          marginBottom: '2rem',
          fontWeight: '600',
          color: '#ffffff',
        }}>
          최근 기록
        </h2>
        
        {loading ? (
          <div style={{ textAlign: 'center', padding: '2rem', color: '#888888' }}>로딩 중...</div>
        ) : sessions.length === 0 ? (
          <div style={{ textAlign: 'center', padding: '2rem', color: '#666666' }}>
            아직 기록이 없습니다
          </div>
        ) : (
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))',
              gap: '1.5rem',
            }}
          >
            {sessions.map((session) => (
              <Link key={session.id} href={`/session/${session.id}`}>
                <div
                  style={{
                    backgroundColor: '#2a2a2a',
                    borderRadius: '16px',
                    padding: '1.5rem',
                    cursor: 'pointer',
                    transition: 'all 0.2s ease',
                    border: '1px solid #3a3a3a',
                  }}
                  onMouseEnter={(e) => {
                    e.currentTarget.style.backgroundColor = '#333333';
                    e.currentTarget.style.transform = 'translateY(-2px)';
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.backgroundColor = '#2a2a2a';
                    e.currentTarget.style.transform = 'translateY(0)';
                  }}
                >
                  {session.doodlePngBase64 ? (
                    <img
                      src={session.doodlePngBase64}
                      alt={session.objectLabel}
                      style={{
                        width: '100%',
                        height: '150px',
                        objectFit: 'contain',
                        marginBottom: '0.5rem',
                        backgroundColor: '#0a0a0a',
                        borderRadius: '8px',
                      }}
                    />
                  ) : (
                    <div
                      style={{
                        width: '100%',
                        height: '150px',
                        backgroundColor: '#1a1a1a',
                        borderRadius: '12px',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        color: '#666666',
                        fontSize: '0.9rem',
                      }}
                    >
                      이미지 없음
                    </div>
                  )}
                  <div style={{ fontSize: '0.9rem', color: '#aaaaaa', marginTop: '0.5rem', fontWeight: '400' }}>
                    {new Date(session.createdAt).toLocaleDateString('ko-KR')}
                  </div>
                  <div style={{ fontSize: '0.85rem', color: '#888888', marginTop: '0.25rem' }}>
                    {session.objectLabel} · {getEnergyTag(session.metricsJson)}
                  </div>
                </div>
              </Link>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}


