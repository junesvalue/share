import { useState, type ReactNode } from 'react';
import {
  AlertCircle,
  AlertTriangle,
  Check,
  CheckCircle2,
  Copy,
  FileWarning,
  RotateCcw,
  Send,
  UserCheck,
} from 'lucide-react';
import type { DraftGenerationResult, SeniorReviewState } from '../types';
import { countUnverifiedTags } from '../lib/pii';

export interface MandatoryCheckItem {
  id: string;
  label: string;
  detail: string;
}

export const MANDATORY_CHECKS: MandatoryCheckItem[] = [
  {
    id: 'std-facts',
    label: '배송 현황 사실 일치 확인',
    detail: '전산 배송 이력(택배사, 스캔 시각, 지연 사유)과 초안 문구가 정확히 일치하는지 점검',
  },
  {
    id: 'std-promise',
    label: '잘못된 확정 약속 없음 확인',
    detail: '근거 없는 도착 확정일("내일 무조건 도착")이나 임의 보상·즉시 환불 약속이 없는지 점검',
  },
  {
    id: 'std-unverified',
    label: '[확인 필요] 항목 전부 확인 및 치환',
    detail: '본문 내 모든 [확인 필요: ...] 표시를 실제 사실로 수정하거나 안내에서 제외',
  },
  {
    id: 'std-pii',
    label: '불필요한 개인정보 미포함 확인',
    detail: '고객 전화번호, 상세 주소, 계좌번호 등이 답변 본문에 노출되지 않았는지 점검',
  },
];

interface ResultReviewPanelProps {
  result: DraftGenerationResult | null;
  editedDraft: string;
  onChangeEditedDraft: (text: string) => void;
  onResetDraft: () => void;
  checkedIds: string[];
  onToggleCheck: (id: string) => void;
  seniorReview: SeniorReviewState;
  seniorWaitElapsed: number;
  onChangeSeniorRequestNote: (note: string) => void;
  onRequestSeniorReview: () => void;
  onChangeSeniorGuideNote: (note: string) => void;
  onSeniorApprove: () => void;
  onSeniorReturn: () => void;
  isGenerating: boolean;
  errorMessage: string | null;
  onRetry: () => void;
  onLoadDefaultSample: () => void;
  onCopyOnly: () => void;
  onCopyAndComplete: () => void;
  copyFeedback: string | null;
  elapsedSeconds: number;
}

function formatDuration(seconds: number): string {
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

function renderHighlightedDraft(text: string): ReactNode[] {
  const regex = /(\[확인\s*필요[^\]]*\])/g;
  const parts = text.split(regex);
  return parts.map((part, idx) => {
    if (regex.test(part)) {
      return (
        <mark
          key={idx}
          className="bg-amber-100 text-amber-950 font-semibold px-1 py-0.5 rounded underline decoration-amber-500 underline-offset-2"
        >
          {part}
        </mark>
      );
    }
    return <span key={idx}>{part}</span>;
  });
}

export function ResultReviewPanel({
  result,
  editedDraft,
  onChangeEditedDraft,
  onResetDraft,
  checkedIds,
  onToggleCheck,
  seniorReview,
  seniorWaitElapsed,
  onChangeSeniorRequestNote,
  onRequestSeniorReview,
  onChangeSeniorGuideNote,
  onSeniorApprove,
  onSeniorReturn,
  isGenerating,
  errorMessage,
  onRetry,
  onLoadDefaultSample,
  onCopyOnly,
  onCopyAndComplete,
  copyFeedback,
  elapsedSeconds,
}: ResultReviewPanelProps) {
  const [viewMode, setViewMode] = useState<'edit' | 'highlight'>('edit');

  // Loading Skeleton State
  if (isGenerating) {
    return (
      <section
        aria-label="AI 결과 생성 중"
        className="bg-white border border-slate-200 rounded-xl p-6 space-y-6"
      >
        <div className="flex items-center justify-between border-b border-slate-200 pb-4">
          <div>
            <h2 className="text-[15px] font-semibold text-slate-900">
              AI 분석 및 답변 초안 생성 중
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              고객 문의와 배송 상태, 정책 조항을 대조하고 근거 부족 항목을 탐지하고 있습니다.
            </p>
          </div>
          <span className="text-xs font-mono tabular-nums text-blue-700 font-medium">
            분석 중
          </span>
        </div>

        <div className="space-y-3 animate-pulse">
          <div className="h-4 w-2/3 bg-slate-200 rounded" />
          <div className="h-3.5 w-full bg-slate-100 rounded" />
        </div>

        <div className="space-y-2.5 animate-pulse border-t border-slate-200 pt-5">
          <div className="h-4 w-40 bg-slate-200 rounded" />
          <div className="h-40 w-full bg-slate-100 rounded-lg" />
        </div>

        <div className="space-y-2.5 animate-pulse border-t border-slate-200 pt-5">
          <div className="h-4 w-48 bg-slate-200 rounded" />
          <div className="h-10 w-full bg-slate-100 rounded-lg" />
          <div className="h-10 w-full bg-slate-100 rounded-lg" />
          <div className="h-10 w-full bg-slate-100 rounded-lg" />
        </div>
      </section>
    );
  }

  // Error State
  if (errorMessage) {
    return (
      <section
        aria-label="생성 오류"
        className="bg-white border border-slate-200 rounded-xl p-8 flex flex-col items-start justify-center min-h-[420px]"
      >
        <div className="flex items-center gap-2 text-red-700 font-semibold text-sm mb-2">
          <AlertCircle className="w-5 h-5 shrink-0" />
          <span>오류 — 답변 초안을 생성하지 못했습니다</span>
        </div>
        <p className="text-[13.5px] text-slate-700 leading-relaxed max-w-xl mb-5">
          {errorMessage}
        </p>
        <button
          type="button"
          onClick={onRetry}
          className="px-4 py-2 text-xs font-semibold text-white bg-slate-900 hover:bg-slate-800 rounded-lg transition-colors"
        >
          다시 시도
        </button>
      </section>
    );
  }

  // Empty State
  if (!result) {
    return (
      <section
        aria-label="AI 결과 대기 상태"
        className="bg-white border border-slate-200 rounded-xl p-8 flex flex-col justify-center min-h-[540px]"
      >
        <div className="max-w-lg">
          <div className="text-xs font-semibold text-slate-500 mb-2">
            2. AI 분석 · 사람 검토 · 복사 대기 중
          </div>
          <h2 className="text-lg font-semibold text-slate-900 leading-snug">
            좌측에 고객 문의와 배송 상태를 입력하면 답변 초안과 누락 점검 항목이 생성됩니다.
          </h2>
          <p className="text-[13.5px] text-slate-600 mt-2.5 leading-relaxed">
            배송 상태에 맞는 정책을 선택해 함께 입력하면 더 정확한 초안을 얻을 수 있습니다.
            근거가 부족한 날짜나 보상 정보는 AI가 임의로 단정하지 않고{' '}
            <span className="font-mono text-amber-800 font-medium">[확인 필요]</span>로 표시합니다.
          </p>

          <ol className="mt-6 space-y-3 border-t border-slate-200 pt-5 text-[13px] text-slate-700">
            <li className="flex gap-3">
              <span className="font-mono text-xs text-slate-400 tabular-nums pt-0.5">01</span>
              <span>고객 문의와 배송 상태, 관련 정책을 입력하거나 좌측 테스트 샘플을 불러옵니다.</span>
            </li>
            <li className="flex gap-3">
              <span className="font-mono text-xs text-slate-400 tabular-nums pt-0.5">02</span>
              <span>AI가 분류 결과, 답변 초안, 확인 필요 항목, 선임 검토 필요 여부를 제시합니다.</span>
            </li>
            <li className="flex gap-3">
              <span className="font-mono text-xs text-slate-400 tabular-nums pt-0.5">03</span>
              <span>담당자가 체크리스트를 점검하고 필요 시 선임 가이드를 반영해 답변을 복사합니다.</span>
            </li>
          </ol>

          <div className="mt-6">
            <button
              type="button"
              onClick={onLoadDefaultSample}
              className="px-4 py-2 text-xs font-semibold text-slate-900 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors whitespace-nowrap"
            >
              정상 샘플 케이스(허브 지연) 불러오기
            </button>
          </div>
        </div>
      </section>
    );
  }

  const unverifiedCount = countUnverifiedTags(editedDraft);
  const allCheckItems = [
    ...MANDATORY_CHECKS.map((item) => ({
      id: item.id,
      label: item.label,
      detail: item.detail,
      severity: '필수 확인' as const,
      source: '공통 기준',
    })),
    ...result.verificationPoints.map((vp) => ({
      id: vp.id,
      label: vp.label,
      detail: vp.detail,
      severity: vp.severity,
      source: 'AI 추출',
    })),
  ];

  const completedChecks = allCheckItems.filter((item) => checkedIds.includes(item.id)).length;
  const requiredChecks = allCheckItems.filter((item) => item.severity === '필수 확인');
  const allRequiredChecked = requiredChecks.every((item) => checkedIds.includes(item.id));
  const isOverHandlingTarget = elapsedSeconds > 360;
  const isSeniorWaitOverTarget =
    (seniorReview.status === 'requested' ? seniorWaitElapsed : seniorReview.waitSeconds ?? 0) > 180;

  const urgencyColor =
    result.classification.urgency === '높음'
      ? 'text-red-700 font-semibold'
      : result.classification.urgency === '보통'
      ? 'text-amber-700 font-semibold'
      : 'text-slate-700 font-medium';

  const sufficiencyColor =
    result.classification.sufficiency === '충분'
      ? 'text-emerald-700 font-semibold'
      : result.classification.sufficiency === '일부 부족'
      ? 'text-amber-700 font-semibold'
      : 'text-red-700 font-semibold';

  return (
    <section
      aria-label="AI 결과 및 사람 검토 영역"
      className="bg-white border border-slate-200 rounded-xl divide-y divide-slate-200"
    >
      {/* 1. AI 분류 결과 및 정책 근거 */}
      <div className="p-6 space-y-3.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-[15px] font-semibold text-slate-900">2. AI 분류 및 정책 대조 결과</h2>
          <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
            <span className="font-semibold text-slate-900">
              {result.classification.inquiryType}
            </span>
            <span aria-hidden="true">·</span>
            <span>
              긴급도 <span className={urgencyColor}>{result.classification.urgency}</span>
            </span>
            <span aria-hidden="true">·</span>
            <span>
              정보 충분성{' '}
              <span className={sufficiencyColor}>{result.classification.sufficiency}</span>
            </span>
          </div>
        </div>

        <p className="text-[13.5px] text-slate-700 leading-relaxed">
          {result.classification.summary}
        </p>

        {/* 적용된 정책 근거 */}
        {result.classification.matchedPolicies.length > 0 && (
          <div className="pt-1 space-y-1.5">
            <div className="text-xs font-semibold text-slate-600">적용된 정책 근거</div>
            <ul className="space-y-1.5 text-xs text-slate-700">
              {result.classification.matchedPolicies.map((mp, idx) => (
                <li key={idx} className="leading-relaxed">
                  <span className="font-semibold text-slate-900">{mp.title}</span>
                  <span className="mx-1.5 text-slate-400">—</span>
                  <span>{mp.reason}</span>
                </li>
              ))}
            </ul>
          </div>
        )}

        {/* 부족 정보 알림 */}
        {result.classification.missingInfo.length > 0 && (
          <div className="p-3.5 rounded-lg bg-amber-50 border border-amber-200 text-xs text-amber-950 space-y-1">
            <div className="font-semibold flex items-center gap-1.5 text-amber-900">
              <FileWarning className="w-4 h-4 text-amber-600 shrink-0" />
              근거 부족 · 추가 확인 필요 정보 ({result.classification.missingInfo.length}건)
            </div>
            <ul className="list-disc pl-5 space-y-0.5 text-amber-900">
              {result.classification.missingInfo.map((info, idx) => (
                <li key={idx}>{info}</li>
              ))}
            </ul>
          </div>
        )}
      </div>

      {/* 2. 답변 초안 편집 영역 */}
      <div className="p-6 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="text-[14px] font-semibold text-slate-900">
              답변 초안 편집 (배송 현황 및 정책 기준 예상 안내)
            </h3>
            <div className="text-xs text-slate-500 mt-0.5 flex items-center gap-2">
              {unverifiedCount > 0 ? (
                <span className="text-amber-700 font-semibold">
                  미해소 [확인 필요] {unverifiedCount}건 — 복사 전 반드시 수정해 주세요
                </span>
              ) : (
                <span className="text-emerald-700 font-medium">
                  [확인 필요] 미해소 항목 없음
                </span>
              )}
              <span aria-hidden="true">·</span>
              <span className="font-mono tabular-nums">{editedDraft.length}자</span>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <div className="inline-flex items-center p-0.5 rounded-lg bg-slate-100 border border-slate-200">
              <button
                type="button"
                onClick={() => setViewMode('edit')}
                className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                  viewMode === 'edit'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                직접 편집
              </button>
              <button
                type="button"
                onClick={() => setViewMode('highlight')}
                className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                  viewMode === 'highlight'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                확인 필요 강조
              </button>
            </div>
            <button
              type="button"
              onClick={onResetDraft}
              title="AI 원본 초안으로 되돌리기"
              className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-slate-600 hover:text-slate-900 border border-slate-200 rounded-lg transition-colors whitespace-nowrap"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              원본 복원
            </button>
          </div>
        </div>

        {viewMode === 'edit' ? (
          <textarea
            aria-label="배송 문의 답변 초안 편집기"
            rows={9}
            value={editedDraft}
            onChange={(e) => onChangeEditedDraft(e.target.value)}
            className="w-full rounded-lg border border-slate-300 bg-white px-4 py-3 text-[13.5px] leading-relaxed text-slate-900 focus:border-blue-600 focus:ring-2 focus:ring-blue-600/15 resize-y"
          />
        ) : (
          <div className="w-full min-h-[216px] rounded-lg border border-slate-200 bg-slate-50/70 px-4 py-3 text-[13.5px] leading-relaxed text-slate-900 whitespace-pre-wrap">
            {renderHighlightedDraft(editedDraft)}
          </div>
        )}
      </div>

      {/* 3. 사람 검토 체크리스트 */}
      <div className="p-6 space-y-3.5">
        <div className="flex items-center justify-between gap-2">
          <div>
            <h3 className="text-[14px] font-semibold text-slate-900">
              3. 담당자 누락·약속 점검 체크리스트
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              공통 점검 4건과 AI가 도출한 건별 검토 항목을 확인한 뒤 체크해 주세요.
            </p>
          </div>
          <span className="text-xs font-mono tabular-nums font-semibold text-slate-700 whitespace-nowrap shrink-0">
            {completedChecks} / {allCheckItems.length} 완료
          </span>
        </div>

        <div className="divide-y divide-slate-200 border border-slate-200 rounded-lg">
          {allCheckItems.map((item) => {
            const isChecked = checkedIds.includes(item.id);
            return (
              <label
                key={item.id}
                className={`flex items-start gap-3 px-4 py-3 cursor-pointer transition-colors ${
                  isChecked ? 'bg-slate-50/80' : 'bg-white hover:bg-slate-50/50'
                }`}
              >
                <input
                  type="checkbox"
                  checked={isChecked}
                  onChange={() => onToggleCheck(item.id)}
                  className="mt-0.5 h-4 w-4 rounded border-slate-300 text-blue-600 focus:ring-blue-600 shrink-0"
                />
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2 text-[13px]">
                    <span
                      className={`font-medium ${
                        isChecked ? 'line-through text-slate-400' : 'text-slate-900'
                      }`}
                    >
                      {item.label}
                    </span>
                    <span className="text-[11px] text-slate-400">·</span>
                    <span
                      className={`text-[11px] font-medium ${
                        item.severity === '필수 확인' ? 'text-red-700' : 'text-slate-500'
                      }`}
                    >
                      {item.severity}
                    </span>
                    <span className="text-[11px] text-slate-400">·</span>
                    <span className="text-[11px] text-slate-500">{item.source}</span>
                  </div>
                  <p className="text-xs text-slate-500 mt-0.5 leading-relaxed">{item.detail}</p>
                </div>
              </label>
            );
          })}
        </div>
      </div>

      {/* 4. 선임 검토 요청 및 가이드 반영 */}
      <div className="p-6 space-y-3.5 bg-slate-50/40">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-[14px] font-semibold text-slate-900 flex items-center gap-2">
              <UserCheck className="w-4 h-4 text-slate-700" />
              4. 선임 검토 요청 및 가이드 반영
            </h3>
            <p className="text-xs text-slate-600 mt-0.5">
              AI 판단:{' '}
              <span
                className={
                  result.seniorReview.recommended
                    ? 'font-semibold text-amber-700'
                    : 'font-semibold text-emerald-700'
                }
              >
                {result.seniorReview.recommended ? '선임 검토 권장' : '담당자 자체 확정 가능'}
              </span>
              <span className="mx-1.5 text-slate-400">·</span>
              {result.seniorReview.reason}
            </p>
          </div>

          {seniorReview.status !== 'none' && (
            <div className="text-xs font-mono tabular-nums whitespace-nowrap shrink-0">
              <span className="text-slate-500 mr-1.5">선임 대기</span>
              <span
                className={
                  isSeniorWaitOverTarget
                    ? 'font-semibold text-red-700'
                    : 'font-semibold text-slate-900'
                }
              >
                {formatDuration(
                  seniorReview.status === 'requested'
                    ? seniorWaitElapsed
                    : seniorReview.waitSeconds ?? 0,
                )}
              </span>
              <span className="text-slate-400"> / 목표 03:00</span>
            </div>
          )}
        </div>

        {/* 상태별 선임 검토 UI */}
        {seniorReview.status === 'none' && (
          <div className="space-y-2.5">
            <label htmlFor="senior-request-note" className="block text-xs font-medium text-slate-700">
              선임에게 전달할 검토 요청 요약 (필요 시 수정 후 요청)
            </label>
            <textarea
              id="senior-request-note"
              rows={2}
              value={seniorReview.requestNote}
              onChange={(e) => onChangeSeniorRequestNote(e.target.value)}
              placeholder="선임에게 판단을 요청할 핵심 사항을 간단히 입력하세요."
              className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs leading-relaxed text-slate-900 focus:border-blue-600 focus:ring-2 focus:ring-blue-600/15"
            />
            <div className="flex items-center justify-between gap-3">
              <span className="text-xs text-slate-500">
                요청 시 선임 검토 대기 시간(목표 3분 이내) 측정이 시작됩니다.
              </span>
              <button
                type="button"
                onClick={onRequestSeniorReview}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-slate-900 bg-white border border-slate-300 hover:bg-slate-100 rounded-lg transition-colors whitespace-nowrap shrink-0"
              >
                <Send className="w-3.5 h-3.5" />
                선임 검토 요청
              </button>
            </div>
          </div>
        )}

        {seniorReview.status === 'requested' && (
          <div className="p-4 rounded-lg bg-white border border-amber-300 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
              <span className="font-semibold text-amber-800">
                선임 검토 대기 중 — 선임 검토자 응답 입력
              </span>
              <span className="text-slate-500">요청 내용: {seniorReview.requestNote}</span>
            </div>

            <div>
              <label htmlFor="senior-guide-note" className="block text-xs font-medium text-slate-700 mb-1">
                선임 검토 가이드 (담당자가 답변을 확정할 수 있도록 지침 작성)
              </label>
              <textarea
                id="senior-guide-note"
                rows={2}
                value={seniorReview.guideNote}
                onChange={(e) => onChangeSeniorGuideNote(e.target.value)}
                placeholder="예: 96시간 미이동 건이므로 사고 조사 우선 접수 안내하고, 선환불은 불가하나 3영업일 내 미회신 시 재발송 우선 검토 조건으로 안내하세요."
                className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs leading-relaxed text-slate-900 focus:border-blue-600 focus:ring-2 focus:ring-blue-600/15"
              />
            </div>

            <div className="flex flex-wrap items-center justify-end gap-2">
              <button
                type="button"
                onClick={onSeniorReturn}
                className="px-3.5 py-2 text-xs font-semibold text-red-700 bg-red-50 hover:bg-red-100 border border-red-200 rounded-lg transition-colors whitespace-nowrap"
              >
                보완 요청 (반려 기록)
              </button>
              <button
                type="button"
                onClick={onSeniorApprove}
                className="px-3.5 py-2 text-xs font-semibold text-white bg-emerald-700 hover:bg-emerald-800 rounded-lg transition-colors whitespace-nowrap"
              >
                가이드 전달 및 승인
              </button>
            </div>
          </div>
        )}

        {seniorReview.status === 'returned' && (
          <div className="p-4 rounded-lg bg-red-50/70 border border-red-200 space-y-2.5">
            <div className="flex items-center justify-between gap-2 text-xs">
              <span className="font-semibold text-red-800">
                선임 보완 요청(반려 {seniorReview.returnCount}회) — 가이드를 반영해 초안을 수정해 주세요
              </span>
              <button
                type="button"
                onClick={onRequestSeniorReview}
                className="text-xs font-semibold text-red-800 underline hover:text-red-950 whitespace-nowrap"
              >
                수정 후 재검토 요청
              </button>
            </div>
            <p className="text-xs text-slate-800 leading-relaxed bg-white/80 p-2.5 rounded border border-red-100">
              {seniorReview.guideNote || '누락된 확인 항목과 정책 문구를 보완해 주세요.'}
            </p>
          </div>
        )}

        {seniorReview.status === 'approved' && (
          <div className="p-4 rounded-lg bg-emerald-50/70 border border-emerald-200 space-y-1.5">
            <div className="flex items-center gap-1.5 text-xs font-semibold text-emerald-800">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
              선임 검토 승인 완료
              {seniorReview.returnCount > 0 && (
                <span className="font-normal text-slate-600">
                  (이전 반려 {seniorReview.returnCount}회 후 확정)
                </span>
              )}
            </div>
            {seniorReview.guideNote && (
              <p className="text-xs text-slate-800 leading-relaxed">
                선임 가이드: {seniorReview.guideNote}
              </p>
            )}
          </div>
        )}
      </div>

      {/* 5. 최종 복사 및 PoC 완료 기록 바 */}
      <div className="p-6 bg-white rounded-b-xl space-y-3">
        {(unverifiedCount > 0 || !allRequiredChecked) && (
          <div className="text-xs text-amber-800 flex items-start gap-2">
            <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
            <span>
              {unverifiedCount > 0
                ? `답변 본문에 [확인 필요] 문구가 ${unverifiedCount}건 남아 있습니다. 실제 확인 후 수정하고 복사해 주세요.`
                : '필수 점검 체크리스트 항목을 모두 확인해 주세요.'}
            </span>
          </div>
        )}

        {copyFeedback && (
          <div
            role="status"
            className="px-3.5 py-2.5 rounded-lg bg-emerald-50 border border-emerald-200 text-xs font-medium text-emerald-900 flex items-center gap-2"
          >
            <Check className="w-4 h-4 text-emerald-600 shrink-0" />
            <span>{copyFeedback}</span>
          </div>
        )}

        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="text-xs text-slate-600 font-mono tabular-nums">
            현재 처리 경과{' '}
            <span className={isOverHandlingTarget ? 'text-red-700 font-semibold' : 'text-slate-900 font-semibold'}>
              {formatDuration(elapsedSeconds)}
            </span>
            <span className="text-slate-400"> / 목표 06:00 이내</span>
          </div>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={onCopyOnly}
              disabled={!editedDraft.trim()}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 disabled:opacity-50 rounded-lg transition-colors whitespace-nowrap"
            >
              <Copy className="w-3.5 h-3.5" />
              초안만 복사
            </button>
            <button
              type="button"
              onClick={onCopyAndComplete}
              disabled={!editedDraft.trim() || unverifiedCount > 0}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-slate-900 hover:bg-slate-800 disabled:bg-slate-300 disabled:text-slate-500 disabled:cursor-not-allowed rounded-lg transition-colors whitespace-nowrap"
            >
              <CheckCircle2 className="w-3.5 h-3.5" />
              확정 답변 복사 및 처리 완료
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
