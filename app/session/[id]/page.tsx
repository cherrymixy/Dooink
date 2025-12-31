'use client';

import { useEffect, useState, useRef } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import { SessionData, SessionMetrics } from '@/types';
import { Philosopher } from '@/lib/philosophers';

export default function SessionDetailPage() {
  const params = useParams();
  const router = useRouter();
  const id = params.id as string;
  const [session, setSession] = useState<SessionData | null>(null);
  const [loading, setLoading] = useState(true);
  const [metrics, setMetrics] = useState<SessionMetrics | null>(null);
  const [philosophers, setPhilosophers] = useState<Philosopher[]>([]);
  const [selectedPhilosopher, setSelectedPhilosopher] = useState<Philosopher | null>(null);
  const [userImage, setUserImage] = useState<string | null>(null);
  const [showWithBackground, setShowWithBackground] = useState(false);
  const [combinedImage, setCombinedImage] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (id) {
      fetchSession();
    }
  }, [id]);

  const fetchSession = async () => {
    try {
      const res = await fetch(`/api/sessions/${id}`);
      if (!res.ok) {
        const errorData = await res.json().catch(() => ({ error: '알 수 없는 오류' }));
        console.error('세션 로드 실패:', res.status, errorData);
        throw new Error(errorData.error || '세션을 찾을 수 없습니다');
      }
      const data = await res.json();
      setSession(data);
      
      // 메트릭 파싱
      try {
        setMetrics(JSON.parse(data.metricsJson));
      } catch {
        setMetrics(null);
      }

      // 사유 요약이 있으면 철학자 추천 (OpenAI API 또는 fallback)
      // 비동기로 처리하여 페이지 로딩을 막지 않음
      if (data.reasoningText) {
        // 철학자 추천은 백그라운드에서 처리 (개체 정보도 함께 전달)
        fetch('/api/philosophers', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            reasoningText: data.reasoningText,
            objectId: data.objectId,
            objectLabel: data.objectLabel,
          }),
        })
          .then((philosophersResponse) => {
            if (philosophersResponse.ok) {
              return philosophersResponse.json();
            }
            return null;
          })
          .then((philosophersData) => {
            if (philosophersData?.philosophers) {
              setPhilosophers(philosophersData.philosophers);
            }
          })
          .catch((error) => {
            console.error('철학자 추천 실패 (무시됨):', error);
            // 실패해도 페이지는 정상 표시
          });
      }
    } catch (error) {
      console.error('세션 로드 실패:', error);
      alert('세션을 불러올 수 없습니다.');
      router.push('/');
    } finally {
      setLoading(false);
    }
  };

  // 배경 이미지 업로드
  const handleImageUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      alert('이미지 파일만 업로드할 수 있습니다.');
      return;
    }

    const reader = new FileReader();
    reader.onload = (e) => {
      const result = e.target?.result as string;
      setUserImage(result);
      createCombinedImage(result);
      setShowWithBackground(true);
    };
    reader.readAsDataURL(file);
  };

  // 합성 이미지 생성
  const createCombinedImage = (backgroundImage: string) => {
    if (!session?.doodlePngBase64) return;

    const canvas = document.createElement('canvas');
    canvas.width = 800;
    canvas.height = 800;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const userImg = new Image();
    userImg.onload = () => {
      // 사용자 이미지를 캔버스에 맞게 그리기 (비율 유지)
      const imgAspect = userImg.width / userImg.height;
      const canvasAspect = canvas.width / canvas.height;

      let drawWidth = canvas.width;
      let drawHeight = canvas.height;
      let offsetX = 0;
      let offsetY = 0;

      if (imgAspect > canvasAspect) {
        drawHeight = canvas.width / imgAspect;
        offsetY = (canvas.height - drawHeight) / 2;
      } else {
        drawWidth = canvas.height * imgAspect;
        offsetX = (canvas.width - drawWidth) / 2;
      }

      ctx.drawImage(userImg, offsetX, offsetY, drawWidth, drawHeight);

      // 그레이 오버레이 (반투명)
      ctx.fillStyle = 'rgba(0, 0, 0, 0.3)';
      ctx.fillRect(0, 0, 800, 800);

      // 두들 이미지 오버레이
      const doodleImg = new Image();
      doodleImg.onload = () => {
        ctx.globalAlpha = 0.9;
        ctx.drawImage(doodleImg, 0, 0, 800, 800);
        ctx.globalAlpha = 1.0;
        setCombinedImage(canvas.toDataURL('image/png'));
      };
      doodleImg.src = session.doodlePngBase64;
    };
    userImg.src = backgroundImage;
  };

  const handleExport = () => {
    const imageToExport = showWithBackground && combinedImage ? combinedImage : session?.doodlePngBase64;
    if (!imageToExport) return;

    const link = document.createElement('a');
    link.href = imageToExport;
    link.download = `doodle-${session?.id}.png`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  if (loading) {
    return (
      <div style={{ 
        padding: '2rem', 
        textAlign: 'center',
        color: '#888888',
        fontSize: '1rem',
      }}>
        로딩 중...
      </div>
    );
  }

  if (!session) {
    return (
      <div style={{ 
        padding: '2rem', 
        textAlign: 'center',
        color: '#888888',
      }}>
        <p style={{ marginBottom: '1rem', fontSize: '1rem' }}>세션을 찾을 수 없습니다.</p>
        <Link href="/" style={{
          color: '#aaaaaa',
          textDecoration: 'underline',
        }}>
          홈으로
        </Link>
      </div>
    );
  }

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

      <div style={{ marginBottom: '2rem', textAlign: 'center' }}>
        <img
          src="/dooink.png"
          alt="Dooink"
          style={{
            height: '60px',
            width: 'auto',
            marginBottom: '1rem',
          }}
        />
        <h1 style={{ 
          fontSize: '1.75rem', 
          marginBottom: '0.5rem',
          fontWeight: '600',
          color: '#ffffff',
        }}>
          {session.objectLabel} · {new Date(session.createdAt).toLocaleString('ko-KR')}
        </h1>
      </div>

      {/* 사유 요약 */}
      {session.reasoningText && (
        <div
          style={{
            marginBottom: '2rem',
            padding: '2rem',
            backgroundColor: '#2a2a2a',
            borderRadius: '16px',
            border: '1px solid #3a3a3a',
          }}
        >
          <div
            style={{
              fontSize: '1.1rem',
              lineHeight: '1.7',
              color: '#ffffff',
              fontStyle: 'italic',
              fontFamily: 'serif',
              fontWeight: '400',
            }}
          >
            "{session.reasoningText}"
          </div>
        </div>
      )}

      {/* 이미지 뷰어 */}
      <div style={{ marginBottom: '2rem' }}>
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            marginBottom: '1rem',
          }}
        >
          <h2 style={{ fontSize: '1.2rem' }}>두들 결과</h2>
          <div style={{ display: 'flex', gap: '1rem', alignItems: 'center' }}>
            {/* 배경 이미지 업로드 */}
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              onChange={handleImageUpload}
              style={{ display: 'none' }}
            />
            <button
              onClick={() => fileInputRef.current?.click()}
              style={{
                padding: '0.625rem 1.25rem',
                backgroundColor: '#3a3a3a',
                color: '#fff',
                borderRadius: '12px',
                fontSize: '0.9rem',
                fontWeight: '500',
                cursor: 'pointer',
                transition: 'all 0.2s ease',
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.backgroundColor = '#4a4a4a';
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.backgroundColor = '#3a3a3a';
              }}
            >
              📷 배경 이미지 추가
            </button>
            {/* 토글 버튼 */}
            {userImage && (
              <button
                onClick={() => setShowWithBackground(!showWithBackground)}
                style={{
                  padding: '0.625rem 1.25rem',
                  backgroundColor: showWithBackground ? '#4a4a4a' : '#3a3a3a',
                  color: '#fff',
                  borderRadius: '12px',
                  fontSize: '0.9rem',
                  fontWeight: '500',
                  cursor: 'pointer',
                  transition: 'all 0.2s ease',
                }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.backgroundColor = '#5a5a5a';
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.backgroundColor = showWithBackground ? '#4a4a4a' : '#3a3a3a';
                }}
              >
                {showWithBackground ? '두들만 보기' : '배경 보기'}
              </button>
            )}
          </div>
        </div>

        {session.doodlePngBase64 ? (
          <div
            style={{
              backgroundColor: '#2a2a2a',
              borderRadius: '16px',
              padding: '1.5rem',
              border: '1px solid #3a3a3a',
            }}
          >
            <img
              src={showWithBackground && combinedImage ? combinedImage : session.doodlePngBase64}
              alt={showWithBackground ? "Combined" : "Doodle"}
              style={{
                width: '100%',
                height: 'auto',
                borderRadius: '8px',
              }}
            />
          </div>
        ) : (
          <div style={{ 
            padding: '2rem', 
            textAlign: 'center', 
            color: '#666666',
            fontSize: '1rem',
          }}>
            이미지 없음
          </div>
        )}
      </div>

      {/* 메트릭 */}
      {metrics && (
        <div
          style={{
            backgroundColor: '#2a2a2a',
            borderRadius: '16px',
            padding: '2rem',
            marginBottom: '2rem',
            border: '1px solid #3a3a3a',
          }}
        >
          <h2 style={{ 
            fontSize: '1.25rem', 
            marginBottom: '1.5rem',
            fontWeight: '600',
            color: '#ffffff',
          }}>
            메타데이터
          </h2>
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))',
              gap: '1rem',
            }}
          >
            <div>
              <div style={{ fontSize: '0.9rem', color: '#aaaaaa', marginBottom: '0.5rem', fontWeight: '400' }}>
                평균 음량
              </div>
              <div style={{ fontSize: '1.3rem', fontWeight: '600', color: '#ffffff' }}>
                {(metrics.avgRms * 100).toFixed(1)}%
              </div>
            </div>
            <div>
              <div style={{ fontSize: '0.9rem', color: '#aaaaaa', marginBottom: '0.5rem', fontWeight: '400' }}>
                피크 수
              </div>
              <div style={{ fontSize: '1.3rem', fontWeight: '600', color: '#ffffff' }}>
                {metrics.peakCount}
              </div>
            </div>
            <div>
              <div style={{ fontSize: '0.9rem', color: '#aaaaaa', marginBottom: '0.5rem', fontWeight: '400' }}>
                무음 구간
              </div>
              <div style={{ fontSize: '1.3rem', fontWeight: '600', color: '#ffffff' }}>
                {metrics.pauseCount}
              </div>
            </div>
            <div>
              <div style={{ fontSize: '0.9rem', color: '#aaaaaa', marginBottom: '0.5rem', fontWeight: '400' }}>
                에너지 점수
              </div>
              <div style={{ fontSize: '1.3rem', fontWeight: '600', color: '#ffffff' }}>
                {(metrics.energyScore * 100).toFixed(1)}%
              </div>
            </div>
            <div>
              <div style={{ fontSize: '0.9rem', color: '#aaaaaa', marginBottom: '0.5rem', fontWeight: '400' }}>
                확신도 점수
              </div>
              <div style={{ fontSize: '1.3rem', fontWeight: '600', color: '#ffffff' }}>
                {(metrics.assertivenessScore * 100).toFixed(1)}%
              </div>
            </div>
            <div>
              <div style={{ fontSize: '0.9rem', color: '#aaaaaa', marginBottom: '0.5rem', fontWeight: '400' }}>
                지속 시간
              </div>
              <div style={{ fontSize: '1.3rem', fontWeight: '600', color: '#ffffff' }}>
                {(metrics.durationMs / 1000).toFixed(1)}초
              </div>
            </div>
          </div>
        </div>
      )}

      {/* 철학자 섹션 */}
      {philosophers.length > 0 && (
        <div
          style={{
            backgroundColor: '#2a2a2a',
            borderRadius: '16px',
            padding: '2rem',
            marginBottom: '2rem',
            border: '1px solid #3a3a3a',
          }}
        >
          <h2 style={{ 
            fontSize: '1.25rem', 
            marginBottom: '1.5rem',
            fontWeight: '600',
            color: '#ffffff',
          }}>
            이렇게 생각할 법한 철학자들
          </h2>
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))',
              gap: '1rem',
            }}
          >
            {philosophers.map((philosopher) => (
              <div
                key={philosopher.id}
                onClick={() => setSelectedPhilosopher(philosopher)}
                style={{
                  padding: '1.5rem',
                  backgroundColor: '#333333',
                  borderRadius: '12px',
                  border: '1px solid #3a3a3a',
                  cursor: 'pointer',
                  transition: 'all 0.2s ease',
                }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.backgroundColor = '#3a3a3a';
                  e.currentTarget.style.transform = 'translateY(-2px)';
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.backgroundColor = '#333333';
                  e.currentTarget.style.transform = 'translateY(0)';
                }}
              >
                <div style={{ fontSize: '1.1rem', fontWeight: '600', marginBottom: '0.5rem', color: '#ffffff' }}>
                  {philosopher.name}
                </div>
                <div style={{ fontSize: '0.85rem', color: '#aaaaaa', marginBottom: '0.75rem', fontWeight: '400' }}>
                  {philosopher.nameEn}
                </div>
                <div
                  style={{
                    fontSize: '0.95rem',
                    color: '#dddddd',
                    fontStyle: 'italic',
                    lineHeight: '1.6',
                  }}
                >
                  "{philosopher.reasoning}"
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* 철학자 설명 모달 */}
      {selectedPhilosopher && (
        <div
          style={{
            position: 'fixed',
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            backgroundColor: 'rgba(0, 0, 0, 0.7)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 1000,
            padding: '2rem',
          }}
          onClick={() => setSelectedPhilosopher(null)}
        >
          <div
            style={{
              backgroundColor: '#2a2a2a',
              borderRadius: '16px',
              padding: '2.5rem',
              maxWidth: '600px',
              border: '1px solid #3a3a3a',
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'start',
                marginBottom: '1.5rem',
              }}
            >
              <div>
                <h3 style={{ 
                  fontSize: '1.5rem', 
                  marginBottom: '0.5rem',
                  fontWeight: '600',
                  color: '#ffffff',
                }}>
                  {selectedPhilosopher.name}
                </h3>
                <div style={{ fontSize: '0.9rem', color: '#aaaaaa', fontWeight: '400' }}>
                  {selectedPhilosopher.nameEn}
                </div>
              </div>
              <button
                onClick={() => setSelectedPhilosopher(null)}
                style={{
                  backgroundColor: 'transparent',
                  border: 'none',
                  color: '#aaaaaa',
                  fontSize: '1.5rem',
                  cursor: 'pointer',
                  padding: '0.25rem 0.5rem',
                  transition: 'all 0.2s',
                }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.color = '#ffffff';
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.color = '#aaaaaa';
                }}
              >
                ×
              </button>
            </div>
            <div
              style={{
                fontSize: '1.1rem',
                color: '#ffffff',
                lineHeight: '1.7',
                marginBottom: '1.5rem',
                fontStyle: 'italic',
                fontWeight: '400',
              }}
            >
              "{selectedPhilosopher.reasoning}"
            </div>
            <div
              style={{
                fontSize: '1rem',
                color: '#dddddd',
                lineHeight: '1.7',
              }}
            >
              {selectedPhilosopher.explanation}
            </div>
          </div>
        </div>
      )}

      {/* Export 버튼 */}
      <div style={{ textAlign: 'center', marginTop: '2rem' }}>
        <button
          onClick={handleExport}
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
          PNG 다운로드
        </button>
      </div>
    </div>
  );
}

