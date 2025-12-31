/**
 * AI 서버 클라이언트
 * 별도 AI 서버를 사용할 경우 이 클라이언트를 사용
 * 환경 변수 AI_SERVER_URL이 설정되어 있으면 사용, 없으면 로컬 API 사용
 */

const AI_SERVER_URL = process.env.NEXT_PUBLIC_AI_SERVER_URL || '';

/**
 * AI 서버 사용 가능 여부 확인
 */
export function isAIServerAvailable(): boolean {
  return AI_SERVER_URL.length > 0;
}

/**
 * AI 서버 URL 반환
 */
export function getAIServerURL(): string {
  return AI_SERVER_URL;
}

/**
 * 사유 요약 생성 (AI 서버 또는 로컬 API)
 */
export async function generateReasoning(
  transcript: string,
  objectId: string
): Promise<string | null> {
  if (isAIServerAvailable()) {
    try {
      const response = await fetch(`${AI_SERVER_URL}/api/reasoning`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          transcript,
          objectId,
        }),
      });

      if (response.ok) {
        const data = await response.json();
        return data.reasoning || null;
      }
    } catch (error) {
      console.error('AI 서버 호출 실패:', error);
      // 실패 시 로컬 API로 fallback
    }
  }

  // 로컬 API 사용
  try {
    const response = await fetch('/api/reasoning', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        transcript,
        objectId,
      }),
    });

    if (response.ok) {
      const data = await response.json();
      return data.reasoning || null;
    }
  } catch (error) {
    console.error('로컬 API 호출 실패:', error);
  }

  return null;
}

/**
 * 철학자 추천 (AI 서버 또는 로컬 API)
 */
export async function recommendPhilosophers(
  reasoningText: string
): Promise<any[] | null> {
  if (isAIServerAvailable()) {
    try {
      const response = await fetch(`${AI_SERVER_URL}/api/philosophers`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          reasoningText,
        }),
      });

      if (response.ok) {
        const data = await response.json();
        return data.philosophers || null;
      }
    } catch (error) {
      console.error('AI 서버 호출 실패:', error);
      // 실패 시 로컬 API로 fallback
    }
  }

  // 로컬 API 사용
  try {
    const response = await fetch('/api/philosophers', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        reasoningText,
      }),
    });

    if (response.ok) {
      const data = await response.json();
      return data.philosophers || null;
    }
  } catch (error) {
    console.error('로컬 API 호출 실패:', error);
  }

  return null;
}

