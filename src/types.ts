export type DeliveryStage =
  | '미선택'
  | '상품 준비중'
  | '집하 대기 / 송장 등록'
  | '간선 상차 / 이동 중'
  | '배송 지연 (허브 정체)'
  | '장기 미이동 / 분실 의심'
  | '배송 완료 (미수령 / 오배송)'
  | '파손 / 회수 접수';

export interface PolicyItem {
  id: string;
  code: string;
  category: string;
  title: string;
  applicableStages: DeliveryStage[];
  summary: string;
  fullText: string;
  seniorReviewTrigger: string;
}

export interface SampleCase {
  id: string;
  scenarioTag: '정상 입력' | '정보 부족 입력' | '민감정보 포함 입력' | '선임 검토 필요';
  title: string;
  description: string;
  customerInquiry: string;
  deliveryStage: DeliveryStage;
  deliveryStatus: string;
  selectedPolicyIds: string[];
  customPolicyText: string;
}

export interface MatchedPolicy {
  title: string;
  reason: string;
}

export interface VerificationPoint {
  id: string;
  label: string;
  detail: string;
  severity: '필수 확인' | '권장 확인';
}

export interface DraftGenerationResult {
  classification: {
    inquiryType: string;
    urgency: '높음' | '보통' | '낮음';
    sufficiency: '충분' | '일부 부족' | '매우 부족';
    summary: string;
    matchedPolicies: MatchedPolicy[];
    missingInfo: string[];
  };
  draftReply: string;
  verificationPoints: VerificationPoint[];
  seniorReview: {
    recommended: boolean;
    reason: string;
    escalationSummary: string;
  };
}

export type SeniorReviewStatus =
  | 'none'
  | 'requested'
  | 'approved'
  | 'returned';

export interface SeniorReviewState {
  status: SeniorReviewStatus;
  requestNote: string;
  requestedAt: number | null;
  resolvedAt: number | null;
  waitSeconds: number | null;
  guideNote: string;
  returnCount: number;
}

export interface PocMetricRecord {
  id: string;
  completedAt: string;
  inquiryType: string;
  scenarioLabel: string;
  handlingSeconds: number;
  usedSeniorReview: boolean;
  seniorWaitSeconds: number | null;
  wasReturnedBySenior: boolean;
  returnCount: number;
  unverifiedTagsCount: number;
}

export type AppView = 'workspace' | 'policies' | 'metrics';
