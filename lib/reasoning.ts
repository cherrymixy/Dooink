/**
 * 사유 요약 생성
 * STT 텍스트를 분석하여 개체에 대한 관점/해석 중심의 한 줄 사유 문장 생성
 */

import { ObjectCard } from '@/types';

/**
 * 키워드 기반 사유 요약 생성
 * 실제 프로덕션에서는 LLM API를 사용할 수 있지만,
 * 여기서는 키워드 매칭 기반의 간단한 규칙으로 구현
 */
export function generateReasoning(
  transcript: string,
  object: ObjectCard
): string {
  const text = transcript.toLowerCase();
  const objectLabel = object.label.toLowerCase();

  // 키워드 패턴 매칭 기반 사유 생성
  const patterns: Array<{ keywords: string[]; reasoning: string }> = [
    {
      keywords: ['매일', '항상', '늘', '반복', '루틴', '습관'],
      reasoning: `이 ${object.label}은 매일 반복되는 나의 루틴을 상징한다.`,
    },
    {
      keywords: ['기억', '추억', '과거', '옛날', '그때'],
      reasoning: `이 ${object.label}은 시간 속에 묻힌 기억의 단서다.`,
    },
    {
      keywords: ['필요', '없으면', '없어서', '중요', '필수'],
      reasoning: `이 ${object.label}은 없으면 안 되는 일상의 필수품이다.`,
    },
    {
      keywords: ['의미', '상징', '표상', '의미'],
      reasoning: `이 ${object.label}은 단순한 사물을 넘어 어떤 의미를 담고 있다.`,
    },
    {
      keywords: ['변화', '달라', '다르', '새로', '새로운'],
      reasoning: `이 ${object.label}은 시간에 따라 변해온 나의 시선을 담고 있다.`,
    },
    {
      keywords: ['관계', '사람', '누군가', '함께', '같이'],
      reasoning: `이 ${object.label}은 나와 다른 존재들 사이의 연결고리다.`,
    },
    {
      keywords: ['감정', '느낌', '기분', '감정', '느껴'],
      reasoning: `이 ${object.label}은 말로 다하기 어려운 감정의 흔적이다.`,
    },
    {
      keywords: ['공간', '장소', '어디', '곳', '공간'],
      reasoning: `이 ${object.label}은 특정 공간과 시간의 경계를 만든다.`,
    },
  ];

  // 패턴 매칭
  for (const pattern of patterns) {
    if (pattern.keywords.some(keyword => text.includes(keyword))) {
      return pattern.reasoning;
    }
  }

  // 기본 사유 (키워드가 매칭되지 않을 경우)
  const defaultReasonings = [
    `이 ${object.label}은 내가 보는 세상의 한 조각이다.`,
    `이 ${object.label}은 말로 표현하기 어려운 무엇인가를 담고 있다.`,
    `이 ${object.label}은 일상 속에서 특별한 의미를 가진다.`,
    `이 ${object.label}은 나의 시선이 머무는 대상이다.`,
  ];

  // 시드 기반으로 일관된 선택
  const seed = object.id.split('').reduce((acc, char) => acc + char.charCodeAt(0), 0);
  return defaultReasonings[seed % defaultReasonings.length];
}

/**
 * 텍스트가 너무 짧거나 의미 없는 경우 기본 사유 반환
 */
export function getDefaultReasoning(object: ObjectCard): string {
  return `이 ${object.label}은 말로 표현하기 어려운 무엇인가를 담고 있다.`;
}


