/**
 * OpenAI API 클라이언트 설정
 * 환경 변수 OPENAI_API_KEY가 설정되어 있으면 사용, 없으면 null 반환
 */

import OpenAI from 'openai';

let openaiClient: OpenAI | null = null;

/**
 * OpenAI 클라이언트 인스턴스 반환
 * API 키가 없으면 null 반환 (fallback 모드)
 */
export function getOpenAIClient(): OpenAI | null {
  if (openaiClient) {
    return openaiClient;
  }

  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) {
    console.log('⚠️ OpenAI API 키가 설정되지 않았습니다. 규칙 기반 모드로 동작합니다.');
    console.log('💡 .env.local 파일에 OPENAI_API_KEY를 설정하세요.');
    return null;
  }

  console.log('✅ OpenAI API 키 발견됨 (길이:', apiKey.length, ')');
  
  try {
    openaiClient = new OpenAI({
      apiKey: apiKey,
    });
    console.log('✅ OpenAI 클라이언트 생성 성공');
    return openaiClient;
  } catch (error) {
    console.error('❌ OpenAI 클라이언트 생성 실패:', error);
    return null;
  }
}

/**
 * OpenAI API 사용 가능 여부 확인
 */
export function isOpenAIAvailable(): boolean {
  return getOpenAIClient() !== null;
}


