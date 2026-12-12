export interface PiiMatch {
  type: string;
  sample: string;
  count: number;
}

interface PiiRule {
  type: string;
  regex: RegExp;
  mask: (match: string) => string;
}

const PII_RULES: PiiRule[] = [
  {
    type: '주민등록번호',
    regex: /\b(\d{6})-[1-4]\d{6}\b/g,
    mask: () => '[주민번호 마스킹]',
  },
  {
    type: '휴대전화번호',
    regex: /\b(01[016789])-?(\d{3,4})-?(\d{4})\b/g,
    mask: (_match) => '010-****-****',
  },
  {
    type: '일반전화번호',
    regex: /\b(0(?:2|[3-6]\d))-(\d{3,4})-(\d{4})\b/g,
    mask: () => '[전화번호 마스킹]',
  },
  {
    type: '이메일 주소',
    regex: /[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/g,
    mask: () => '[이메일 마스킹]',
  },
  {
    type: '카드번호',
    regex: /\b\d{4}-\d{4}-\d{4}-\d{4}\b/g,
    mask: () => '[카드번호 마스킹]',
  },
  {
    type: '계좌번호 의심 패턴',
    regex: /\b\d{3,4}-\d{2,6}-\d{4,7}\b/g,
    mask: () => '[계좌번호 마스킹]',
  },
  {
    type: '상세 주소(동/호수)',
    regex: /\b\d{1,4}동\s*\d{1,4}호\b/g,
    mask: () => '[상세주소 마스킹]',
  },
  {
    type: '도로명 상세 주소',
    regex: /(?:서울|부산|대구|인천|광주|대전|울산|세종|경기|강원|충북|충남|전북|전남|경북|경남|제주)[^\n,.]{4,35}(?:로|길)\s*\d+(?:-\d+)?/g,
    mask: () => '[주소 마스킹]',
  },
];

export function detectPii(text: string): PiiMatch[] {
  if (!text) return [];
  const results: PiiMatch[] = [];

  for (const rule of PII_RULES) {
    const matches = text.match(rule.regex);
    if (matches && matches.length > 0) {
      results.push({
        type: rule.type,
        sample: matches[0].slice(0, 6) + '…',
        count: matches.length,
      });
    }
  }

  return results;
}

export function maskPii(text: string): string {
  if (!text) return text;
  let masked = text;
  for (const rule of PII_RULES) {
    masked = masked.replace(rule.regex, rule.mask);
  }
  return masked;
}

export function countUnverifiedTags(text: string): number {
  const matches = text.match(/\[확인\s*필요[^\]]*\]/g);
  return matches ? matches.length : 0;
}
