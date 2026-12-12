import { useState } from 'react';
import {
  AlertTriangle,
  ChevronDown,
  ChevronUp,
  Loader2,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import type { DeliveryStage, PolicyItem } from '../types';
import { DELIVERY_POLICIES } from '../data/policies';
import type { PiiMatch } from '../lib/pii';

const DELIVERY_STAGES: DeliveryStage[] = [
  '미선택',
  '상품 준비중',
  '집하 대기 / 송장 등록',
  '간선 상차 / 이동 중',
  '배송 지연 (허브 정체)',
  '장기 미이동 / 분실 의심',
  '배송 완료 (미수령 / 오배송)',
  '파손 / 회수 접수',
];

interface InputPanelProps {
  customerInquiry: string;
  onChangeInquiry: (value: string) => void;
  deliveryStage: DeliveryStage;
  onChangeStage: (stage: DeliveryStage) => void;
  deliveryStatus: string;
  onChangeDeliveryStatus: (value: string) => void;
  selectedPolicyIds: string[];
  onTogglePolicy: (policyId: string) => void;
  customPolicyText: string;
  onChangeCustomPolicy: (value: string) => void;
  piiMatches: PiiMatch[];
  onMaskAllPii: () => void;
  isGenerating: boolean;
  onGenerate: () => void;
  activeSampleLabel: string | null;
}

export function InputPanel({
  customerInquiry,
  onChangeInquiry,
  deliveryStage,
  onChangeStage,
  deliveryStatus,
  onChangeDeliveryStatus,
  selectedPolicyIds,
  onTogglePolicy,
  customPolicyText,
  onChangeCustomPolicy,
  piiMatches,
  onMaskAllPii,
  isGenerating,
  onGenerate,
  activeSampleLabel,
}: InputPanelProps) {
  const [showAllPolicies, setShowAllPolicies] = useState(false);

  const recommendedPolicies: PolicyItem[] =
    deliveryStage === '미선택'
      ? []
      : DELIVERY_POLICIES.filter((p) => p.applicableStages.includes(deliveryStage));

  const attachedPolicies = DELIVERY_POLICIES.filter((p) => selectedPolicyIds.includes(p.id));

  const isInquiryTooShort = customerInquiry.trim().length > 0 && customerInquiry.trim().length < 5;
  const isContextSparse =
    customerInquiry.trim().length >= 5 &&
    (!deliveryStatus.trim() || (selectedPolicyIds.length === 0 && !customPolicyText.trim()));

  const hasPii = piiMatches.length > 0;
  const canSubmit = customerInquiry.trim().length >= 5 && !hasPii && !isGenerating;

  return (
    <section
      aria-label="문의 및 배송 자료 입력"
      className="bg-white border border-slate-200 rounded-xl flex flex-col"
    >
      <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between gap-4">
        <div>
          <h1 className="text-[15px] font-semibold text-slate-900">1. 상담 자료 입력</h1>
          <p className="text-xs text-slate-500 mt-0.5">
            {activeSampleLabel
              ? `불러온 케이스 · ${activeSampleLabel}`
              : '고객 문의와 배송 상태, 적용할 정책을 입력해 주세요.'}
          </p>
        </div>
        <span className="text-xs text-slate-500 whitespace-nowrap shrink-0">
          민감정보 저장 안 함
        </span>
      </div>

      {/* 민감정보 감지 및 차단 경고 */}
      {hasPii ? (
        <div
          role="alert"
          className="mx-6 mt-5 p-4 rounded-lg bg-red-50 border border-red-200 text-red-900"
        >
          <div className="flex items-start justify-between gap-4">
            <div className="flex items-start gap-2.5">
              <ShieldAlert className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
              <div>
                <div className="text-[13px] font-semibold text-red-900">
                  민감정보 입력 금지 안내 — AI 생성이 차단되었습니다
                </div>
                <p className="text-xs text-red-800 mt-1 leading-relaxed">
                  감지 항목:{' '}
                  <span className="font-semibold">
                    {piiMatches.map((m) => `${m.type}(${m.count}건)`).join(' · ')}
                  </span>
                  . 개인정보가 포함된 원문은 AI로 전송할 수 없습니다. 아래 버튼으로 비식별화한 뒤
                  진행해 주세요.
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={onMaskAllPii}
              className="px-3.5 py-2 text-xs font-semibold text-white bg-red-700 hover:bg-red-800 rounded-lg transition-colors whitespace-nowrap shrink-0"
            >
              전체 마스킹 적용
            </button>
          </div>
        </div>
      ) : (
        <div className="mx-6 mt-5 px-3.5 py-2.5 rounded-lg bg-slate-50 border border-slate-200 flex items-center gap-2 text-xs text-slate-600">
          <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0" />
          <span>
            전화번호, 상세 주소(동·호수), 이메일, 계좌·카드번호 등 개인정보는 입력하지 마세요.
            감지 시 자동 차단 및 마스킹을 지원합니다.
          </span>
        </div>
      )}

      <div className="p-6 space-y-6">
        {/* 고객 문의 */}
        <div>
          <div className="flex items-center justify-between mb-1.5">
            <label htmlFor="customer-inquiry" className="text-[13px] font-semibold text-slate-900">
              고객 문의 원문 <span className="text-red-600 font-normal">*필수</span>
            </label>
            <span className="text-xs font-mono tabular-nums text-slate-400">
              {customerInquiry.length}자
            </span>
          </div>
          <textarea
            id="customer-inquiry"
            rows={4}
            value={customerInquiry}
            onChange={(e) => onChangeInquiry(e.target.value)}
            placeholder="고객이 남긴 배송 문의 내용을 붙여넣어 주세요. (예: 이틀 전 주문한 상품이 옥천 허브에서 움직이지 않습니다. 언제 도착하나요?)"
            className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-[13.5px] leading-relaxed text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:ring-2 focus:ring-blue-600/15 transition-colors resize-y"
          />
          {isInquiryTooShort && (
            <p className="mt-1.5 text-xs text-amber-700 flex items-center gap-1.5">
              <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
              정확한 분류와 답변 생성을 위해 고객 문의를 5자 이상 입력해 주세요.
            </p>
          )}
        </div>

        <hr className="border-slate-200" />

        {/* 배송 상태 + 상태 기반 정책 추천 */}
        <div className="space-y-3">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <label htmlFor="delivery-stage" className="text-[13px] font-semibold text-slate-900">
              배송 상태 확인 내용
            </label>
            <select
              id="delivery-stage"
              value={deliveryStage}
              onChange={(e) => onChangeStage(e.target.value as DeliveryStage)}
              className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-800 focus:border-blue-600 focus:ring-2 focus:ring-blue-600/15"
            >
              {DELIVERY_STAGES.map((stage) => (
                <option key={stage} value={stage}>
                  배송 단계: {stage}
                </option>
              ))}
            </select>
          </div>

          <textarea
            id="delivery-status"
            rows={3}
            value={deliveryStatus}
            onChange={(e) => onChangeDeliveryStatus(e.target.value)}
            placeholder="택배사, 마지막 스캔 시각/위치, 지연 일수, 사고 접수 여부 등 확인한 배송 이력을 입력하세요."
            className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-[13.5px] leading-relaxed text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:ring-2 focus:ring-blue-600/15 transition-colors resize-y"
          />

          {/* 배송 상태 기반 자동 추천 정책 */}
          {recommendedPolicies.length > 0 && (
            <div className="pt-1">
              <div className="text-xs font-medium text-slate-600 mb-2">
                선택한 배송 단계({deliveryStage}) 추천 정책 — 클릭하여 참고 정책에 추가
              </div>
              <div className="space-y-1.5">
                {recommendedPolicies.map((policy) => {
                  const isAttached = selectedPolicyIds.includes(policy.id);
                  return (
                    <button
                      key={policy.id}
                      type="button"
                      onClick={() => onTogglePolicy(policy.id)}
                      className={`w-full text-left px-3.5 py-2.5 rounded-lg border transition-colors flex items-start justify-between gap-3 ${
                        isAttached
                          ? 'bg-blue-50/70 border-blue-300 text-slate-900'
                          : 'bg-slate-50 border-slate-200 hover:border-slate-300 text-slate-700'
                      }`}
                    >
                      <div className="min-w-0">
                        <div className="text-xs font-semibold text-slate-900">
                          <span className="font-mono text-slate-500 mr-1.5">{policy.code}</span>
                          {policy.title}
                        </div>
                        <div className="text-[11.5px] text-slate-600 mt-0.5 leading-snug">
                          {policy.summary}
                        </div>
                      </div>
                      <span
                        className={`text-xs font-semibold whitespace-nowrap shrink-0 mt-0.5 ${
                          isAttached ? 'text-blue-700' : 'text-slate-500'
                        }`}
                      >
                        {isAttached ? '적용됨' : '+ 추가'}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        <hr className="border-slate-200" />

        {/* 관련 정책 */}
        <div className="space-y-3">
          <div className="flex items-center justify-between gap-2">
            <div>
              <label htmlFor="custom-policy" className="text-[13px] font-semibold text-slate-900">
                관련 정책 기준
              </label>
              <span className="ml-2 text-xs text-slate-500">
                선택된 사내 정책 {attachedPolicies.length}건
              </span>
            </div>
            <button
              type="button"
              onClick={() => setShowAllPolicies((prev) => !prev)}
              className="inline-flex items-center gap-1 text-xs font-medium text-blue-700 hover:text-blue-800 whitespace-nowrap shrink-0"
            >
              {showAllPolicies ? '전체 정책 접기' : '전체 정책 목록에서 선택'}
              {showAllPolicies ? (
                <ChevronUp className="w-3.5 h-3.5" />
              ) : (
                <ChevronDown className="w-3.5 h-3.5" />
              )}
            </button>
          </div>

          {attachedPolicies.length > 0 && (
            <div className="divide-y divide-slate-200 border border-slate-200 rounded-lg bg-slate-50/60">
              {attachedPolicies.map((pol) => (
                <div
                  key={pol.id}
                  className="px-3.5 py-2.5 flex items-center justify-between gap-3 text-xs"
                >
                  <div className="min-w-0">
                    <span className="font-mono text-slate-500 mr-1.5">{pol.code}</span>
                    <span className="font-medium text-slate-900">{pol.title}</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => onTogglePolicy(pol.id)}
                    className="text-xs text-slate-500 hover:text-red-600 whitespace-nowrap shrink-0"
                  >
                    제거
                  </button>
                </div>
              ))}
            </div>
          )}

          {showAllPolicies && (
            <div className="divide-y divide-slate-200 border border-slate-200 rounded-lg max-h-52 overflow-y-auto">
              {DELIVERY_POLICIES.map((policy) => {
                const checked = selectedPolicyIds.includes(policy.id);
                return (
                  <label
                    key={policy.id}
                    className="flex items-start gap-2.5 px-3.5 py-2.5 cursor-pointer hover:bg-slate-50"
                  >
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => onTogglePolicy(policy.id)}
                      className="mt-0.5 h-4 w-4 rounded border-slate-300 text-blue-600 focus:ring-blue-600"
                    />
                    <div className="text-xs min-w-0">
                      <div className="font-medium text-slate-900">
                        <span className="font-mono text-slate-500 mr-1.5">{policy.code}</span>
                        {policy.title}
                      </div>
                      <div className="text-slate-500 mt-0.5">{policy.summary}</div>
                    </div>
                  </label>
                );
              })}
            </div>
          )}

          <textarea
            id="custom-policy"
            rows={2}
            value={customPolicyText}
            onChange={(e) => onChangeCustomPolicy(e.target.value)}
            placeholder="추가 예외 정책이나 공지사항이 있다면 직접 입력해 주세요. (선택)"
            className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-[13px] leading-relaxed text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:ring-2 focus:ring-blue-600/15 transition-colors resize-y"
          />
        </div>

        {/* 정보 부족 사전 안내 */}
        {isContextSparse && (
          <div className="px-3.5 py-3 rounded-lg bg-amber-50 border border-amber-200 text-xs text-amber-900 flex items-start gap-2">
            <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
            <div>
              <span className="font-semibold">입력 부족 안내:</span>{' '}
              {!deliveryStatus.trim() && '배송 상태 상세 내역이 비어 있습니다. '}
              {selectedPolicyIds.length === 0 &&
                !customPolicyText.trim() &&
                '참고할 관련 정책이 선택되지 않았습니다. '}
              이 상태로도 생성할 수 있지만, 근거가 부족한 항목은 모두{' '}
              <span className="font-mono font-semibold">[확인 필요]</span>로 표시됩니다.
            </div>
          </div>
        )}

        {/* 생성 버튼 */}
        <div className="pt-1 flex items-center justify-between gap-3">
          <div className="text-xs text-slate-500">
            근거 없는 날짜·보상 수치는 자동 추측하지 않고 확인 필요로 표기합니다.
          </div>
          <button
            type="button"
            disabled={!canSubmit}
            onClick={onGenerate}
            className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-lg text-[13.5px] font-semibold text-white bg-blue-700 hover:bg-blue-800 disabled:bg-slate-300 disabled:text-slate-500 disabled:cursor-not-allowed transition-colors whitespace-nowrap shrink-0"
          >
            {isGenerating ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                초안 생성 중...
              </>
            ) : (
              <>
                <Sparkles className="w-4 h-4" />
                AI 답변 초안 생성
              </>
            )}
          </button>
        </div>
      </div>
    </section>
  );
}
