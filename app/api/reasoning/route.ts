import { NextRequest, NextResponse } from 'next/server';
import { getOpenAIClient } from '@/lib/openai';
import { getObjectById } from '@/lib/objects';
import { generateReasoning as generateReasoningFallback, getDefaultReasoning } from '@/lib/reasoning';

/**
 * POST /api/reasoning
 * STT 텍스트를 분석하여 사유 요약 생성
 * OpenAI API가 설정되어 있으면 사용, 없으면 규칙 기반 fallback
 */
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { transcript, objectId } = body;

    if (!transcript || !objectId) {
      return NextResponse.json(
        { error: 'transcript와 objectId가 필요합니다' },
        { status: 400 }
      );
    }

    const object = getObjectById(objectId);
    if (!object) {
      return NextResponse.json(
        { error: '개체를 찾을 수 없습니다' },
        { status: 404 }
      );
    }

    // 디버깅: 받은 transcript 로깅
    console.log('=== /api/reasoning 요청 받음 ===');
    console.log('objectId:', objectId);
    console.log('objectLabel:', object.label);
    console.log('transcript 전체:', transcript);
    console.log('transcript 길이:', transcript.length);
    console.log('transcript.trim().length:', transcript.trim().length);

    const openai = getOpenAIClient();

    // OpenAI API가 설정되어 있으면 사용
    if (openai) {
      try {
        // transcript 전처리 (불필요한 반복 제거, 문장 정리)
        const cleanedTranscript = transcript
          .trim()
          .replace(/\s+/g, ' ')
          .replace(/\.{2,}/g, '.')
          .replace(/,,+/g, ',');

        const response = await openai.chat.completions.create({
          model: 'gpt-4o-mini',
          messages: [
            {
              role: 'system',
              content: `당신은 철학적 사유를 돕는 어시스턴트입니다. 사용자가 특정 사물에 대해 말한 내용을 깊이 있게 분석하여, 그 사물에 대한 독특하고 개인적인 관점/해석을 담은 한 줄 사유 문장을 생성해주세요.

중요 지침:
1. 사용자가 말한 내용의 핵심 감정, 경험, 인식을 반영해야 합니다
2. 단순한 설명이 아닌, 사물에 대한 철학적/개인적 해석이어야 합니다
3. 사용자의 말에서 드러난 특정한 맥락이나 상황을 반영하세요
4. 너무 일반적이거나 추상적인 문장은 피하세요
5. 한 문장으로 간결하게, 하지만 깊이 있게 작성하세요

예시:
- 사용자 말: "이 컵은 매일 아침 커피를 마시는 데 쓰는데, 하루를 시작하는 느낌이에요"
- 사유: "이 컵은 매일 반복되는 나의 루틴을 상징하며, 하루의 시작을 알리는 의식적 도구다."

- 사용자 말: "이 의자는 오래됐지만 편안해요, 여기서 책을 읽으면 시간이 멈춘 것 같아요"
- 사유: "이 의자는 시간의 흐름을 멈추게 하는 특별한 공간을 만들어낸다."`,
            },
            {
              role: 'user',
              content: `사물: ${object.label} (${object.description})

사용자가 이 ${object.label}에 대해 말한 내용:
"${cleanedTranscript}"

위 사용자의 말을 바탕으로, 이 ${object.label}에 대한 철학적이고 개인적인 관점을 담은 한 줄 사유 문장을 생성해주세요. 사용자가 말한 내용의 구체적인 감정, 경험, 인식을 반영해야 합니다.`,
            },
          ],
          temperature: 0.8, // 창의성 증가
          max_tokens: 150, // 더 긴 문장 허용
        });

        const reasoning = response.choices[0]?.message?.content?.trim();
        console.log('OpenAI 응답 원본:', response.choices[0]?.message?.content);
        console.log('OpenAI 생성된 사유:', reasoning);
        
        if (reasoning) {
          return NextResponse.json({ reasoning });
        } else {
          console.warn('⚠️ OpenAI가 사유를 생성하지 못했습니다. fallback 사용');
        }
      } catch (error) {
        console.error('❌ OpenAI API 호출 실패:', error);
        if (error instanceof Error) {
          console.error('에러 메시지:', error.message);
        }
        // 실패 시 fallback으로 진행
      }
    } else {
      console.log('OpenAI API 키가 설정되지 않음. fallback 사용');
    }

    // OpenAI API가 없거나 실패한 경우 규칙 기반 fallback
    console.log('=== Fallback 모드 ===');
    console.log('transcript:', transcript);
    console.log('transcript.trim().length:', transcript.trim().length);
    
    const reasoning = transcript.trim().length > 0
      ? generateReasoningFallback(transcript, object)
      : getDefaultReasoning(object);

    console.log('Fallback 생성 사유:', reasoning);
    return NextResponse.json({ reasoning });
  } catch (error) {
    console.error('사유 요약 생성 실패:', error);
    return NextResponse.json(
      { error: '사유 요약 생성 실패' },
      { status: 500 }
    );
  }
}


