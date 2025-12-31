'use client';

import { useEffect, useRef, useState } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import { AudioAnalyzer } from '@/lib/audio';
import { DoodleEngine } from '@/lib/doodleEngine';
import { CanvasRenderer } from '@/lib/canvasRenderer';
import { getObjectById } from '@/lib/objects';
import { SpeechRecognitionService } from '@/lib/stt';
import { getDefaultReasoning } from '@/lib/reasoning';
import { SessionMetrics, Stroke } from '@/types';

export default function NewSessionPage() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const objectId = searchParams.get('objectId');
  const object = objectId ? getObjectById(objectId) : null;

  const canvasRef = useRef<HTMLCanvasElement>(null);
  const audioAnalyzerRef = useRef<AudioAnalyzer | null>(null);
  const doodleEngineRef = useRef<DoodleEngine | null>(null);
  const rendererRef = useRef<CanvasRenderer | null>(null);
  const animationFrameRef = useRef<number | null>(null);
  const sttRef = useRef<SpeechRecognitionService | null>(null);
  const transcriptRef = useRef<string>('');

  const [isRecording, setIsRecording] = useState(false);
  const [elapsedTime, setElapsedTime] = useState(0);
  const [startTime, setStartTime] = useState<number | null>(null);

  useEffect(() => {
    if (!object || !canvasRef.current) return;

    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Canvas 크기 설정 (렌더러가 자동으로 설정하지만, 엔진 초기화를 위해 먼저 설정)
    const rect = canvas.getBoundingClientRect();
    const dpr = window.devicePixelRatio || 1;
    canvas.width = rect.width * dpr;
    canvas.height = rect.height * dpr;

    // 엔진 초기화 (실제 픽셀 크기 사용)
    const seed = Math.random() * 1000000;
    doodleEngineRef.current = new DoodleEngine(canvas.width, canvas.height, seed);
    rendererRef.current = new CanvasRenderer(canvas, ctx);

    // 렌더링 시작 (배경 없이 두들만)
    rendererRef.current.startRender(() => {
      return doodleEngineRef.current?.getStrokes() || [];
    });

    // 리사이즈 핸들러
    const handleResize = () => {
      if (rendererRef.current && canvasRef.current) {
        rendererRef.current.resize();
        if (doodleEngineRef.current) {
          const rect = canvasRef.current.getBoundingClientRect();
          const dpr = window.devicePixelRatio || 1;
          doodleEngineRef.current = new DoodleEngine(
            rect.width * dpr,
            rect.height * dpr,
            doodleEngineRef.current.getSeed()
          );
        }
      }
    };

    window.addEventListener('resize', handleResize);

    return () => {
      window.removeEventListener('resize', handleResize);
      rendererRef.current?.stopRender();
      audioAnalyzerRef.current?.stop();
      sttRef.current?.stop();
      if (animationFrameRef.current) {
        cancelAnimationFrame(animationFrameRef.current);
      }
    };
  }, [object]);

  // 타이머
  useEffect(() => {
    if (!isRecording || startTime === null) return;

    const interval = setInterval(() => {
      setElapsedTime(Math.floor((Date.now() - startTime) / 1000));
    }, 1000);

    return () => clearInterval(interval);
  }, [isRecording, startTime]);

  // 오디오 분석 루프
  useEffect(() => {
    if (!isRecording || !audioAnalyzerRef.current || !doodleEngineRef.current) return;

    let lastTime = Date.now();

    const updateLoop = () => {
      if (!isRecording) return;

      const now = Date.now();
      const deltaTime = now - lastTime;
      lastTime = now;

      const rms = audioAnalyzerRef.current!.getRMS();
      const isSilent = audioAnalyzerRef.current!.isSilent(deltaTime);

      doodleEngineRef.current!.update(rms, isSilent, deltaTime);

      animationFrameRef.current = requestAnimationFrame(updateLoop);
    };

    animationFrameRef.current = requestAnimationFrame(updateLoop);

    return () => {
      if (animationFrameRef.current) {
        cancelAnimationFrame(animationFrameRef.current);
      }
    };
  }, [isRecording]);

  const handleStartStop = async () => {
    if (isRecording) {
      // 중지
      audioAnalyzerRef.current?.stop();
      sttRef.current?.stop();
      setIsRecording(false);
    } else {
      // 시작
      try {
        // 오디오 분석기 시작
        const analyzer = new AudioAnalyzer();
        await analyzer.start();
        audioAnalyzerRef.current = analyzer;

        // STT 시작 (Web Speech API 지원 시)
        if (SpeechRecognitionService.isSupported()) {
          const stt = new SpeechRecognitionService();
          stt.start((text) => {
            transcriptRef.current = text;
            // 실시간으로 인식된 텍스트 로깅
            console.log('[STT 실시간]', text);
          });
          sttRef.current = stt;
        } else {
          console.warn('Speech Recognition API를 지원하지 않는 브라우저입니다.');
        }

        setIsRecording(true);
        setStartTime(Date.now());
        setElapsedTime(0);
        transcriptRef.current = ''; // 새 세션 시작 시 초기화
      } catch (error) {
        alert('마이크 접근 권한이 필요합니다.');
        console.error(error);
      }
    }
  };

  const handleClear = () => {
    doodleEngineRef.current?.clear();
    rendererRef.current?.clear();
  };

  const calculateMetrics = (strokes: Stroke[], durationMs: number): SessionMetrics => {
    let totalRms = 0;
    let peakCount = 0;
    let pauseCount = 0;
    let totalEnergy = 0;

    strokes.forEach((stroke) => {
      if (stroke.points.length === 0) return;
      
      const widths = stroke.points.map(p => p.w);
      const avgWidth = widths.reduce((a, b) => a + b, 0) / widths.length;
      const normalizedRms = (avgWidth - 2) / 15; // 2~17 -> 0~1
      totalRms += normalizedRms;
      
      if (normalizedRms > 0.5) peakCount++;
      
      totalEnergy += avgWidth;
    });

    const avgRms = strokes.length > 0 ? totalRms / strokes.length : 0;
    const energyScore = Math.min(totalEnergy / (strokes.length * 10), 1);
    
    // 무음 구간은 스트로크 사이 간격으로 추정
    pauseCount = Math.max(0, strokes.length - 1);
    
    // assertiveness: 높은 RMS와 빠른 스트로크 생성
    const assertivenessScore = Math.min((avgRms * 0.6 + (peakCount / Math.max(durationMs / 1000, 1)) * 0.4), 1);

    return {
      avgRms,
      peakCount,
      pauseCount,
      energyScore,
      assertivenessScore,
      durationMs,
    };
  };

  const handleFinish = async () => {
    if (!object || !doodleEngineRef.current || !rendererRef.current) return;

    // STT 중지 및 최종 텍스트 가져오기
    sttRef.current?.stop();
    let finalTranscript = transcriptRef.current || sttRef.current?.getTranscript() || '';
    
    // 텍스트 정리 (불필요한 공백 제거, 문장 정리)
    finalTranscript = finalTranscript.trim().replace(/\s+/g, ' ');
    
    // 디버깅: 인식된 텍스트 로깅
    console.log('인식된 음성 텍스트:', finalTranscript);
    console.log('텍스트 길이:', finalTranscript.length);

    const strokes = doodleEngineRef.current.getStrokes();
    const durationMs = startTime ? Date.now() - startTime : 0;
    const metrics = calculateMetrics(strokes, durationMs);

    // 사유 요약 생성 (OpenAI API 또는 fallback)
    let reasoningText = getDefaultReasoning(object);
    
    console.log('=== 사유 요약 생성 시작 ===');
    console.log('finalTranscript:', finalTranscript);
    console.log('finalTranscript 길이:', finalTranscript.length);
    console.log('finalTranscript.trim().length:', finalTranscript.trim().length);
    
    if (finalTranscript.trim().length > 0) {
      console.log('API 호출 시도...');
      try {
        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), 15000); // 15초 타임아웃
        
        const reasoningResponse = await fetch('/api/reasoning', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            transcript: finalTranscript,
            objectId: object.id,
          }),
          signal: controller.signal,
        });
        
        clearTimeout(timeoutId);
        
        console.log('API 응답 상태:', reasoningResponse.status, reasoningResponse.ok);
        
        if (reasoningResponse.ok) {
          const data = await reasoningResponse.json();
          console.log('API 응답 데이터:', data);
          reasoningText = data.reasoning || reasoningText;
          console.log('최종 사유:', reasoningText);
        } else {
          const errorData = await reasoningResponse.json().catch(() => ({}));
          console.error('API 응답 오류:', errorData);
        }
      } catch (error) {
        console.error('사유 요약 생성 실패:', error);
        if (error instanceof Error) {
          console.error('에러 메시지:', error.message);
          console.error('에러 이름:', error.name);
        }
      }
    } else {
      console.warn('⚠️ transcript가 비어있어 기본 사유를 사용합니다.');
      console.warn('STT가 제대로 작동하지 않았을 수 있습니다.');
    }
    
    console.log('=== 최종 사용할 사유 ===', reasoningText);

    // PNG 내보내기
    const doodlePng = rendererRef.current.exportToPNG();

    // 합성 이미지는 결과 화면에서 생성 (여기서는 두들만 저장)
    const combinedPng = doodlePng; // 기본값으로 두들만 사용

    // 서버로 저장
    try {
      const response = await fetch('/api/sessions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          objectId: object.id,
          objectLabel: object.label,
          doodlePngBase64: doodlePng,
          combinedPngBase64: combinedPng,
          metricsJson: JSON.stringify(metrics),
          strokesJson: JSON.stringify(strokes),
          reasoningText: reasoningText,
          transcriptText: finalTranscript, // 내부용, 화면에 표시 안 함
        }),
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({ error: '알 수 없는 오류' }));
        console.error('세션 저장 실패:', response.status, errorData);
        alert(`저장에 실패했습니다: ${errorData.error || '서버 오류'}`);
        return;
      }

      const data = await response.json();
      if (!data.id) {
        console.error('세션 ID가 없습니다:', data);
        alert('저장은 완료되었지만 세션 ID를 받지 못했습니다.');
        return;
      }

      router.push(`/session/${data.id}`);
    } catch (error) {
      console.error('저장 실패:', error);
      alert(`저장에 실패했습니다: ${error instanceof Error ? error.message : '알 수 없는 오류'}`);
    }
  };



  if (!object) {
    return (
      <div style={{ padding: '2rem', textAlign: 'center' }}>
        <p>잘못된 개체입니다.</p>
        <Link href="/select">개체 선택으로 돌아가기</Link>
      </div>
    );
  }

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  return (
    <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column' }}>
      {/* 헤더 */}
      <div
        style={{
          padding: '1.5rem 2rem',
          backgroundColor: '#2a2a2a',
          borderBottom: '1px solid #3a3a3a',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
        }}
      >
        <Link href="/select" style={{ 
          color: '#aaaaaa', 
          fontSize: '0.95rem', 
          display: 'flex', 
          alignItems: 'center', 
          gap: '0.5rem',
          fontWeight: '400',
        }}>
          <img src="/dooink.png" alt="Dooink" style={{ height: '24px', width: 'auto' }} />
          <span>← 돌아가기</span>
        </Link>
        <div style={{ fontSize: '1.2rem', fontWeight: '600', color: '#ffffff' }}>
          {object.emoji} {object.label}
        </div>
        <div style={{ fontSize: '1rem', color: '#aaaaaa', fontWeight: '400' }}>
          {formatTime(elapsedTime)}
        </div>
      </div>

      {/* 메인 영역 */}
      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', padding: '2rem' }}>
        <canvas
          ref={canvasRef}
          style={{
            width: '100%',
            maxWidth: '800px',
            height: '600px',
            backgroundColor: '#0a0a0a',
            borderRadius: '16px',
            border: '1px solid #3a3a3a',
          }}
        />

        {/* 컨트롤 */}
        <div
          style={{
            marginTop: '2rem',
            display: 'flex',
            gap: '1rem',
            alignItems: 'center',
          }}
        >
          <button
            onClick={handleStartStop}
            style={{
              width: '80px',
              height: '80px',
              borderRadius: '50%',
              backgroundColor: isRecording ? '#ff3b30' : '#3a3a3a',
              color: '#fff',
              fontSize: '1.5rem',
              fontWeight: '500',
              transition: 'all 0.2s ease',
            }}
            onMouseEnter={(e) => {
              if (!isRecording) {
                e.currentTarget.style.backgroundColor = '#4a4a4a';
              }
            }}
            onMouseLeave={(e) => {
              if (!isRecording) {
                e.currentTarget.style.backgroundColor = '#3a3a3a';
              }
            }}
          >
            {isRecording ? '⏹' : '🎤'}
          </button>

          <button
            onClick={handleClear}
            style={{
              padding: '0.75rem 1.5rem',
              backgroundColor: '#3a3a3a',
              color: '#fff',
              borderRadius: '12px',
              fontSize: '1rem',
              fontWeight: '500',
              transition: 'all 0.2s ease',
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.backgroundColor = '#4a4a4a';
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.backgroundColor = '#3a3a3a';
            }}
          >
            Clear
          </button>

          <button
            onClick={handleFinish}
            style={{
              padding: '0.75rem 1.5rem',
              backgroundColor: '#ffffff',
              color: '#000000',
              borderRadius: '12px',
              fontSize: '1rem',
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
            Finish
          </button>
        </div>
      </div>
    </div>
  );
}

