import { NextRequest, NextResponse } from 'next/server';
import { getOpenAIClient } from '@/lib/openai';
import { recommendPhilosophers as recommendPhilosophersFallback, PHILOSOPHERS } from '@/lib/philosophers';
import { getObjectById } from '@/lib/objects';

/**
 * POST /api/philosophers
 * 사유 문장을 기반으로 유사한 관점의 철학자 추천
 * OpenAI API가 설정되어 있으면 사용, 없으면 규칙 기반 fallback
 */
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { reasoningText, objectId, objectLabel } = body;

    if (!reasoningText) {
      return NextResponse.json(
        { error: 'reasoningText가 필요합니다' },
        { status: 400 }
      );
    }

    const object = objectId ? getObjectById(objectId) : null;

    const openai = getOpenAIClient();

    // OpenAI API가 설정되어 있으면 사용
    if (openai) {
      try {
        // 철학자 목록을 JSON으로 제공
        const philosophersList = PHILOSOPHERS.map(p => ({
          id: p.id,
          name: p.name,
          nameEn: p.nameEn,
          reasoning: p.reasoning,
        })).map(p => `${p.name} (${p.nameEn}): ${p.reasoning}`).join('\n');

        const response = await openai.chat.completions.create({
          model: 'gpt-4o-mini', // 또는 'gpt-3.5-turbo'
          messages: [
            {
              role: 'system',
              content: `당신은 철학적 사유를 돕는 어시스턴트입니다. 사용자의 사유 문장과 유사한 관점을 가진 철학자 2~3명을 추천해주세요.

사용 가능한 철학자 목록:
${philosophersList}

응답 형식: JSON 객체로 "philosophers" 키에 철학자 ID 배열 반환
예시: {"philosophers": ["heidegger", "barthes", "foucault"]}`,
            },
            {
              role: 'user',
              content: `사용자의 사유: "${reasoningText}"

위 사유와 유사한 관점을 가진 철학자 2~3명의 ID를 JSON 형식으로 반환해주세요. 형식: {"philosophers": ["id1", "id2", "id3"]}`,
            },
          ],
          temperature: 0.7,
          max_tokens: 150,
          response_format: { type: 'json_object' },
        });

        const content = response.choices[0]?.message?.content?.trim();
        if (content) {
          try {
            const parsed = JSON.parse(content);
            const philosopherIds = parsed.philosophers || parsed.recommended || [];
            
            // ID 배열이면 철학자 객체로 변환하고 개체별 설명 생성
            if (Array.isArray(philosopherIds) && philosopherIds.length > 0) {
              const recommended = philosopherIds
                .map((id: string) => PHILOSOPHERS.find(p => p.id === id))
                .filter((p: any) => p !== undefined)
                .slice(0, 3); // 최대 3명

              if (recommended.length > 0) {
                // 각 철학자에 대해 개체별 설명 생성
                const philosophersWithExplanations = await Promise.all(
                  recommended.map(async (philosopher) => {
                    if (object && openai) {
                      try {
                        const explanationResponse = await openai.chat.completions.create({
                          model: 'gpt-4o-mini',
                          messages: [
                            {
                              role: 'system',
                              content: `당신은 철학적 사유를 돕는 어시스턴트입니다. 특정 철학자가 특정 사물에 대해 어떻게 생각할지, 그리고 왜 그렇게 생각할 것 같은지를 설명해주세요.`,
                            },
                            {
                              role: 'user',
                              content: `철학자: ${philosopher.name} (${philosopher.nameEn})
철학자의 기본 관점: "${philosopher.reasoning}"

사물: ${object.label} (${object.description})

위 철학자의 관점에서 이 ${object.label}에 대해 어떻게 생각할 것 같은지, 그리고 왜 그렇게 생각할 것 같은지를 3~5문장으로 설명해주세요. 학술적 설명보다는 해석 중심으로, "이 철학자의 관점에서 보면..."이라는 형식으로 작성해주세요.`,
                            },
                          ],
                          temperature: 0.8,
                          max_tokens: 200,
                        });

                        const explanation = explanationResponse.choices[0]?.message?.content?.trim();
                        if (explanation) {
                          return {
                            ...philosopher,
                            explanation,
                          };
                        }
                      } catch (error) {
                        console.error(`철학자 ${philosopher.name} 설명 생성 실패:`, error);
                      }
                    }
                    // 실패하거나 object가 없으면 기본 설명 사용
                    return philosopher;
                  })
                );

                return NextResponse.json({ philosophers: philosophersWithExplanations });
              }
            }
          } catch (parseError) {
            console.error('JSON 파싱 실패:', parseError);
            // fallback으로 진행
          }
        }
      } catch (error) {
        console.error('OpenAI API 호출 실패:', error);
        // 실패 시 fallback으로 진행
      }
    }

    // OpenAI API가 없거나 실패한 경우 규칙 기반 fallback
    const philosophers = recommendPhilosophersFallback(reasoningText);
    return NextResponse.json({ philosophers });
  } catch (error) {
    console.error('철학자 추천 실패:', error);
    return NextResponse.json(
      { error: '철학자 추천 실패' },
      { status: 500 }
    );
  }
}

