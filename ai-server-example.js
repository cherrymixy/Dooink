/**
 * 별도 AI 서버 예제 (Node.js + Express)
 * 
 * 사용 방법:
 * 1. npm install express openai
 * 2. .env 파일에 OPENAI_API_KEY 설정
 * 3. node ai-server-example.js 실행
 * 4. .env.local에 NEXT_PUBLIC_AI_SERVER_URL=http://localhost:3001 설정
 */

const express = require('express');
const cors = require('cors');
const OpenAI = require('openai');
require('dotenv').config();

const app = express();
const PORT = process.env.PORT || 3001;

// CORS 설정
app.use(cors());
app.use(express.json());

// OpenAI 클라이언트 초기화
const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
});

// 철학자 데이터
const PHILOSOPHERS = [
  { id: 'heidegger', name: '하이데거', nameEn: 'Martin Heidegger', reasoning: '사물은 사용 속에서 의미를 드러낸다.' },
  { id: 'merleau-ponty', name: '메를로퐁티', nameEn: 'Maurice Merleau-Ponty', reasoning: '몸과 세계의 경계는 모호하다.' },
  { id: 'barthes', name: '바르트', nameEn: 'Roland Barthes', reasoning: '사물은 문화적 기호로 읽힌다.' },
  { id: 'foucault', name: '푸코', nameEn: 'Michel Foucault', reasoning: '사물은 권력과 지식의 관계 속에서 구성된다.' },
  { id: 'sartre', name: '사르트르', nameEn: 'Jean-Paul Sartre', reasoning: '사물은 우리의 선택과 행동을 통해 의미를 획득한다.' },
  { id: 'deleuze', name: '들뢰즈', nameEn: 'Gilles Deleuze', reasoning: '사물은 관계와 연결의 네트워크 속에서 생성된다.' },
  { id: 'benjamin', name: '벤야민', nameEn: 'Walter Benjamin', reasoning: '사물은 시간의 흔적을 담고 있다.' },
  { id: 'simondon', name: '시몽동', nameEn: 'Gilbert Simondon', reasoning: '사물은 기술적 개체로서 인간과 공진화한다.' },
];

// POST /api/reasoning - 사유 요약 생성
app.post('/api/reasoning', async (req, res) => {
  try {
    const { transcript, objectId } = req.body;

    if (!transcript || !objectId) {
      return res.status(400).json({ error: 'transcript와 objectId가 필요합니다' });
    }

    // OpenAI API 호출
    const response = await openai.chat.completions.create({
      model: 'gpt-4o-mini',
      messages: [
        {
          role: 'system',
          content: `당신은 철학적 사유를 돕는 어시스턴트입니다. 사용자가 특정 사물에 대해 말한 내용을 분석하여, 그 사물에 대한 관점/해석 중심의 한 줄 사유 문장을 생성해주세요.

요구사항:
- 설명적 요약이 아닌 '관점/해석' 중심이어야 함
- 너무 일반적인 요약은 피할 것
- 한 문장으로 간결하게 작성
- 예시: "이 컵은 매일 반복되는 나의 루틴을 상징한다."`,
        },
        {
          role: 'user',
          content: `사물 ID: ${objectId}
사용자가 말한 내용: ${transcript}

위 내용을 바탕으로 이 사물에 대한 한 줄 사유 문장을 생성해주세요.`,
        },
      ],
      temperature: 0.7,
      max_tokens: 100,
    });

    const reasoning = response.choices[0]?.message?.content?.trim();
    if (reasoning) {
      return res.json({ reasoning });
    }

    return res.status(500).json({ error: '사유 생성 실패' });
  } catch (error) {
    console.error('사유 요약 생성 실패:', error);
    return res.status(500).json({ error: '사유 요약 생성 실패', details: error.message });
  }
});

// POST /api/philosophers - 철학자 추천
app.post('/api/philosophers', async (req, res) => {
  try {
    const { reasoningText } = req.body;

    if (!reasoningText) {
      return res.status(400).json({ error: 'reasoningText가 필요합니다' });
    }

    const philosophersList = PHILOSOPHERS.map(p => 
      `${p.name} (${p.nameEn}): ${p.reasoning}`
    ).join('\n');

    // OpenAI API 호출
    const response = await openai.chat.completions.create({
      model: 'gpt-4o-mini',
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
      const parsed = JSON.parse(content);
      const philosopherIds = parsed.philosophers || [];

      if (Array.isArray(philosopherIds) && philosopherIds.length > 0) {
        const recommended = philosopherIds
          .map(id => PHILOSOPHERS.find(p => p.id === id))
          .filter(p => p !== undefined)
          .slice(0, 3);

        if (recommended.length > 0) {
          return res.json({ philosophers: recommended });
        }
      }
    }

    return res.status(500).json({ error: '철학자 추천 실패' });
  } catch (error) {
    console.error('철학자 추천 실패:', error);
    return res.status(500).json({ error: '철학자 추천 실패', details: error.message });
  }
});

// Health check
app.get('/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

app.listen(PORT, () => {
  console.log(`AI 서버가 포트 ${PORT}에서 실행 중입니다`);
  console.log(`Health check: http://localhost:${PORT}/health`);
});

