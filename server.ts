import 'dotenv/config';
import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI, Type } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const MODEL_NAME = 'gemini-4-hydrogen';

const SENSITIVE_PATTERNS: Array<{ label: string; regex: RegExp }> = [
  { label: '주민등록번호', regex: /\b\d{6}-[1-4]\d{6}\b/ },
  { label: '휴대전화번호', regex: /\b01[016789]-?\d{3,4}-?\d{4}\b/ },
  { label: '일반전화번호', regex: /\b0(?:2|[3-6]\d)-\d{3,4}-\d{4}\b/ },
  { label: '이메일 주소', regex: /[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/ },
  { label: '카드번호', regex: /\b\d{4}-\d{4}-\d{4}-\d{4}\b/ },
  { label: '계좌번호 의심 패턴', regex: /\b\d{3,4}-\d{2,6}-\d{4,7}\b/ },
];

function detectServerPii(text: string): string[] {
  const found: string[] = [];
  for (const item of SENSITIVE_PATTERNS) {
    if (item.regex.test(text)) {
      found.push(item.label);
    }
  }
  return found;
}

const SYSTEM_INSTRUCTION = `당신은 이커머스 배송 CS 현업 담당자와 선임 검토자를 돕는 'AX Assistant Manager'입니다.
목표는 고객 문의, 배송 상태, 관련 정책을 정확히 대조해 담당자가 빠르게 검토하고 복사할 수 있는 정확한 답변 초안을 작성하고, 누락되거나 잘못된 약속을 사전에 잡아내는 것입니다.

[핵심 원칙]
1. 근거 중심 작성: 오직 사용자가 입력한 [고객 문의], [배송 상태], [관련 정책]에 포함된 사실만 사용하세요.
2. 근거 부족 시 명시적 표시: 입력에 없는 날짜, 소요 일수, 출고 예정일, 보상 금액, 환불 가능 여부, 택배사 사고 확정 여부 등 근거가 부족한 수치와 사실은 절대 추측해 단정하지 말고, 답변 본문 안에 반드시 "[확인 필요: 확인할 내용]" 형식으로 표기하세요.
3. 과도한 약속 금지: 정책에 명시되지 않은 확정 도착일("내일 반드시 도착합니다")이나 임의 보상/환불 약속을 작성하지 마세요.
4. 정책 매칭 지원: 배송 상태와 고객 문의를 보고 어떤 정책 조항이 적용되는지 명확히 연결해 주세요. 정책 입력이 비어 있거나 부족하면 해당 사실을 부족 정보와 검토 항목에 명확히 알리세요.
5. 고객 답변 구성: 정중하고 간결한 한국어 CS 문체로 작성하며, ①인사 및 불편 공감 ②현재 확인된 배송 현황 ③정책 기준 안내 및 예상 일정/후속 조치 ④추가 문의 안내 및 마무리 순으로 구성하세요.
6. 검토 항목 도출: 담당자가 복사 전에 반드시 점검해야 할 사실, 수치, 약속 위험, 누락 항목을 구체적으로 2~5개 도출하세요.
7. 선임 검토 판단: 예외 보상 판단, 분실/파손 귀책 확인, 정책에 없는 특수 요청, 정보 부족으로 정책 적용이 모호한 경우 선임 검토 필요(required: true)로 안내하고 선임에게 전달할 핵심 확인 질문을 정리하세요.
8. 개인정보 보호: 답변 초안에 고객의 실명, 전화번호, 상세주소 등 민감정보를 포함하지 마세요.`;

const RESPONSE_SCHEMA = {
  type: Type.OBJECT,
  properties: {
    classification: {
      type: Type.OBJECT,
      properties: {
        inquiryType: {
          type: Type.STRING,
          description: '문의 유형 (예: 배송 지연, 오배송/파손, 장기 미집하/분실 의심, 배송지 변경, 반품/회수 문의, 정보 부족 보류)',
        },
        urgency: {
          type: Type.STRING,
          description: '긴급도: 높음, 보통, 낮음 중 하나',
        },
        sufficiency: {
          type: Type.STRING,
          description: '입력 정보 충분성: 충분, 일부 부족, 매우 부족 중 하나',
        },
        summary: {
          type: Type.STRING,
          description: '고객 핵심 요청과 현재 배송 상황의 1~2문장 요약',
        },
        matchedPolicies: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              title: { type: Type.STRING, description: '적용 정책명 또는 기준명' },
              reason: { type: Type.STRING, description: '이 문의와 배송 상태에 해당 정책을 적용한 근거' },
            },
            required: ['title', 'reason'],
          },
          description: '입력된 정책 중 적용 가능한 정책 매칭 결과 (정책 입력이 부족하면 빈 배열 또는 확인 필요 안내)',
        },
        missingInfo: {
          type: Type.ARRAY,
          items: { type: Type.STRING },
          description: '답변 확정을 위해 추가로 확인이 필요한 부족 정보 목록',
        },
      },
      required: ['inquiryType', 'urgency', 'sufficiency', 'summary', 'matchedPolicies', 'missingInfo'],
    },
    draftReply: {
      type: Type.STRING,
      description: '고객에게 안내할 배송 문의 답변 초안. 근거가 부족한 수치와 사실은 반드시 [확인 필요: ...] 형태로 표시',
    },
    verificationPoints: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          id: { type: Type.STRING, description: '고유 키 (예: vp-1)' },
          label: { type: Type.STRING, description: '담당자가 점검할 핵심 항목 제목' },
          detail: { type: Type.STRING, description: '구체적으로 무엇을 확인하고 수정해야 하는지 안내' },
          severity: { type: Type.STRING, description: '필수 확인 또는 권장 확인 중 하나' },
        },
        required: ['id', 'label', 'detail', 'severity'],
      },
      description: '담당자가 복사 전 점검해야 할 누락·사실·약속 검토 항목',
    },
    seniorReview: {
      type: Type.OBJECT,
      properties: {
        recommended: {
          type: Type.BOOLEAN,
          description: '선임 검토 요청이 필요한지 여부',
        },
        reason: {
          type: Type.STRING,
          description: '선임 검토가 필요하거나 불필요한 이유',
        },
        escalationSummary: {
          type: Type.STRING,
          description: '선임에게 30초 내 전달할 핵심 요약 및 의사결정 요청 질문',
        },
      },
      required: ['recommended', 'reason', 'escalationSummary'],
    },
  },
  required: ['classification', 'draftReply', 'verificationPoints', 'seniorReview'],
};

async function callGeminiWithRetry(prompt: string) {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    const err = new Error('GEMINI_API_KEY가 설정되어 있지 않습니다. AI Studio의 Settings > Secrets 패널 또는 .env 파일에서 API 키를 확인해 주세요.');
    (err as Error & { statusCode?: number }).statusCode = 500;
    throw err;
  }

  const ai = new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });

  let lastError: unknown;
  for (let attempt = 0; attempt < 3; attempt++) {
    try {
      const response = await ai.models.generateContent({
        model: MODEL_NAME,
        contents: prompt,
        config: {
          systemInstruction: SYSTEM_INSTRUCTION,
          responseMimeType: 'application/json',
          responseSchema: RESPONSE_SCHEMA,
        },
      });

      const rawText = (response.text ?? '').trim();
      if (!rawText) {
        throw new Error('AI 응답이 비어 있습니다. 잠시 후 다시 시도해 주세요.');
      }

      return JSON.parse(rawText);
    } catch (error) {
      lastError = error;
      const status = (error as { status?: number })?.status;
      if (status && status >= 400 && status < 500 && status !== 429) {
        throw error;
      }
      if (attempt < 2) {
        await new Promise((resolve) => setTimeout(resolve, 600 * Math.pow(2, attempt)));
      }
    }
  }
  throw lastError;
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '1mb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true });
  });

  app.post('/api/draft', async (req, res) => {
    try {
      const body = req.body ?? {};
      const customerInquiry = typeof body.customerInquiry === 'string' ? body.customerInquiry.trim() : '';
      const deliveryStage = typeof body.deliveryStage === 'string' ? body.deliveryStage.trim() : '';
      const deliveryStatus = typeof body.deliveryStatus === 'string' ? body.deliveryStatus.trim() : '';
      const relatedPolicy = typeof body.relatedPolicy === 'string' ? body.relatedPolicy.trim() : '';

      if (customerInquiry.length < 5) {
        return res.status(400).json({
          code: 'INSUFFICIENT_INPUT',
          error: '고객 문의 내용을 5자 이상 입력해 주세요.',
        });
      }

      const combinedText = [customerInquiry, deliveryStatus, relatedPolicy].join('\n');
      const piiFound = detectServerPii(combinedText);
      if (piiFound.length > 0) {
        return res.status(400).json({
          code: 'PII_DETECTED',
          error: `민감정보(${piiFound.join(', ')})가 포함되어 AI 요청을 차단했습니다. 비식별화(마스킹) 후 다시 시도해 주세요.`,
          detectedTypes: piiFound,
        });
      }

      const prompt = [
        '아래 배송 CS 자료를 검토하여 분류 결과, 고객 답변 초안, 담당자 검토 항목, 선임 검토 필요 여부를 JSON으로 작성해 주세요.',
        '',
        '### 1. 고객 문의',
        customerInquiry,
        '',
        '### 2. 배송 상태',
        `배송 단계: ${deliveryStage || '미선택'}`,
        `상세 현황: ${deliveryStatus || '(입력된 배송 상세 현황 없음 — 근거 부족으로 간주하고 확인 필요 표기)'}`,
        '',
        '### 3. 관련 정책',
        relatedPolicy || '(입력된 관련 정책 없음 — 정책 근거 부족으로 간주하고 확인 필요 표기 및 정책 확인 항목 추가)',
      ].join('\n');

      const result = await callGeminiWithRetry(prompt);
      return res.json(result);
    } catch (error) {
      const errObj = error as { status?: number; statusCode?: number; message?: string };
      const status = errObj?.statusCode || errObj?.status || 500;

      if (status === 403 || status === 400) {
        return res.status(status).json({
          code: 'API_KEY_ERROR',
          error: 'Gemini API 인증 또는 요청 처리에 실패했습니다. Settings > Secrets 패널에서 GEMINI_API_KEY를 확인해 주세요.',
        });
      }
      if (status === 429) {
        return res.status(429).json({
          code: 'RATE_LIMIT',
          error: '요청 한도를 초과했습니다. 잠시 후 다시 시도하거나 API 키 할당량을 확인해 주세요.',
        });
      }

      return res.status(500).json({
        code: 'GENERATION_FAILED',
        error: errObj?.message || '답변 초안 생성 중 오류가 발생했습니다. 잠시 후 다시 시도해 주세요.',
      });
    }
  });

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`AX Assistant Manager server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
