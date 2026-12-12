import { useEffect, useMemo, useState } from 'react';
import { Menu, RotateCcw } from 'lucide-react';
import type {
  AppView,
  DeliveryStage,
  DraftGenerationResult,
  PocMetricRecord,
  SampleCase,
  SeniorReviewState,
} from './types';
import { DELIVERY_POLICIES } from './data/policies';
import { SAMPLE_CASES } from './data/samples';
import { countUnverifiedTags, detectPii, maskPii } from './lib/pii';
import { Sidebar } from './components/Sidebar';
import { InputPanel } from './components/InputPanel';
import { ResultReviewPanel } from './components/ResultReviewPanel';
import { PolicyLibraryView } from './components/PolicyLibraryView';
import { PocMetricsView } from './components/PocMetricsView';

const METRICS_STORAGE_KEY = 'ax_assistant_poc_metrics_v1';

const INITIAL_SENIOR_REVIEW: SeniorReviewState = {
  status: 'none',
  requestNote: '',
  requestedAt: null,
  resolvedAt: null,
  waitSeconds: null,
  guideNote: '',
  returnCount: 0,
};

function loadSavedMetrics(): PocMetricRecord[] {
  try {
    const raw = localStorage.getItem(METRICS_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function formatTimer(seconds: number): string {
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

async function copyTextToClipboard(text: string): Promise<boolean> {
  try {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // Fallback below
  }
  try {
    const textarea = document.createElement('textarea');
    textarea.value = text;
    textarea.style.position = 'fixed';
    textarea.style.left = '-9999px';
    document.body.appendChild(textarea);
    textarea.select();
    const ok = document.execCommand('copy');
    document.body.removeChild(textarea);
    return ok;
  } catch {
    return false;
  }
}

export default function App() {
  const [activeView, setActiveView] = useState<AppView>('workspace');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  // Input state (never persisted to avoid storing sensitive data)
  const [activeSampleId, setActiveSampleId] = useState<string | null>(null);
  const [activeSampleLabel, setActiveSampleLabel] = useState<string | null>(null);
  const [customerInquiry, setCustomerInquiry] = useState('');
  const [deliveryStage, setDeliveryStage] = useState<DeliveryStage>('미선택');
  const [deliveryStatus, setDeliveryStatus] = useState('');
  const [selectedPolicyIds, setSelectedPolicyIds] = useState<string[]>([]);
  const [customPolicyText, setCustomPolicyText] = useState('');

  // Generation & Review state
  const [isGenerating, setIsGenerating] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [result, setResult] = useState<DraftGenerationResult | null>(null);
  const [editedDraft, setEditedDraft] = useState('');
  const [checkedIds, setCheckedIds] = useState<string[]>([]);
  const [seniorReview, setSeniorReview] = useState<SeniorReviewState>(INITIAL_SENIOR_REVIEW);
  const [copyFeedback, setCopyFeedback] = useState<string | null>(null);

  // Timers for PoC measurement (target: handling <= 6m, senior wait <= 3m)
  const [sessionStartMs, setSessionStartMs] = useState<number | null>(null);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [seniorWaitElapsed, setSeniorWaitElapsed] = useState(0);

  // Anonymized PoC metrics only (strictly zero PII)
  const [metrics, setMetrics] = useState<PocMetricRecord[]>(() => loadSavedMetrics());

  useEffect(() => {
    try {
      localStorage.setItem(METRICS_STORAGE_KEY, JSON.stringify(metrics));
    } catch {
      // Ignore storage quota errors
    }
  }, [metrics]);

  // Handling elapsed timer
  useEffect(() => {
    if (!sessionStartMs) {
      setElapsedSeconds(0);
      return;
    }
    const tick = () => {
      setElapsedSeconds(Math.max(0, Math.floor((Date.now() - sessionStartMs) / 1000)));
    };
    tick();
    const id = window.setInterval(tick, 1000);
    return () => window.clearInterval(id);
  }, [sessionStartMs]);

  // Senior review wait timer
  useEffect(() => {
    if (seniorReview.status !== 'requested' || !seniorReview.requestedAt) {
      return;
    }
    const tick = () => {
      setSeniorWaitElapsed(
        Math.max(0, Math.floor((Date.now() - (seniorReview.requestedAt ?? Date.now())) / 1000)),
      );
    };
    tick();
    const id = window.setInterval(tick, 1000);
    return () => window.clearInterval(id);
  }, [seniorReview.status, seniorReview.requestedAt]);

  const piiMatches = useMemo(() => {
    const combined = [customerInquiry, deliveryStatus, customPolicyText].join('\n');
    return detectPii(combined);
  }, [customerInquiry, deliveryStatus, customPolicyText]);

  const ensureSessionStarted = () => {
    if (!sessionStartMs) {
      setSessionStartMs(Date.now());
    }
  };

  const handleInquiryChange = (value: string) => {
    if (value.trim()) ensureSessionStarted();
    setCustomerInquiry(value);
  };

  const handleResetWorkspace = () => {
    setActiveSampleId(null);
    setActiveSampleLabel(null);
    setCustomerInquiry('');
    setDeliveryStage('미선택');
    setDeliveryStatus('');
    setSelectedPolicyIds([]);
    setCustomPolicyText('');
    setResult(null);
    setEditedDraft('');
    setCheckedIds([]);
    setSeniorReview(INITIAL_SENIOR_REVIEW);
    setErrorMessage(null);
    setCopyFeedback(null);
    setSessionStartMs(null);
    setElapsedSeconds(0);
    setSeniorWaitElapsed(0);
  };

  const handleLoadSample = (sample: SampleCase) => {
    setActiveSampleId(sample.id);
    setActiveSampleLabel(`${sample.scenarioTag} (${sample.title})`);
    setCustomerInquiry(sample.customerInquiry);
    setDeliveryStage(sample.deliveryStage);
    setDeliveryStatus(sample.deliveryStatus);
    setSelectedPolicyIds(sample.selectedPolicyIds);
    setCustomPolicyText(sample.customPolicyText);
    setResult(null);
    setEditedDraft('');
    setCheckedIds([]);
    setSeniorReview(INITIAL_SENIOR_REVIEW);
    setErrorMessage(null);
    setCopyFeedback(null);
    setSessionStartMs(Date.now());
    setElapsedSeconds(0);
    setSeniorWaitElapsed(0);
    setActiveView('workspace');
  };

  const handleTogglePolicy = (policyId: string) => {
    ensureSessionStarted();
    setSelectedPolicyIds((prev) =>
      prev.includes(policyId) ? prev.filter((id) => id !== policyId) : [...prev, policyId],
    );
  };

  const handleAttachPolicyFromLibrary = (policyId: string) => {
    ensureSessionStarted();
    setSelectedPolicyIds((prev) => (prev.includes(policyId) ? prev : [...prev, policyId]));
    setActiveView('workspace');
  };

  const handleMaskAllPii = () => {
    setCustomerInquiry((prev) => maskPii(prev));
    setDeliveryStatus((prev) => maskPii(prev));
    setCustomPolicyText((prev) => maskPii(prev));
    setErrorMessage(null);
  };

  const handleGenerateDraft = async () => {
    if (customerInquiry.trim().length < 5) {
      setErrorMessage('고객 문의 내용을 5자 이상 입력해 주세요.');
      return;
    }
    if (piiMatches.length > 0) {
      setErrorMessage('민감정보가 감지되어 AI 전송이 차단되었습니다. 먼저 마스킹을 적용해 주세요.');
      return;
    }

    ensureSessionStarted();
    setIsGenerating(true);
    setErrorMessage(null);
    setCopyFeedback(null);

    const attachedPolicyTexts = DELIVERY_POLICIES.filter((p) =>
      selectedPolicyIds.includes(p.id),
    ).map((p) => p.fullText);

    const relatedPolicy = [...attachedPolicyTexts, customPolicyText.trim()]
      .filter(Boolean)
      .join('\n\n');

    try {
      const response = await fetch('/api/draft', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          customerInquiry,
          deliveryStage,
          deliveryStatus,
          relatedPolicy,
        }),
      });

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data?.error || '초안 생성 요청에 실패했습니다.');
      }

      const generated = data as DraftGenerationResult;
      setResult(generated);
      setEditedDraft(generated.draftReply);
      setCheckedIds([]);
      setSeniorReview({
        ...INITIAL_SENIOR_REVIEW,
        requestNote: generated.seniorReview.escalationSummary || '',
      });
    } catch (err) {
      setErrorMessage(
        err instanceof Error
          ? err.message
          : '네트워크 또는 서버 오류로 답변 초안을 생성하지 못했습니다.',
      );
    } finally {
      setIsGenerating(false);
    }
  };

  const handleToggleCheck = (id: string) => {
    setCheckedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id],
    );
  };

  const handleRequestSeniorReview = () => {
    setSeniorReview((prev) => ({
      ...prev,
      status: 'requested',
      requestedAt: Date.now(),
      resolvedAt: null,
    }));
    setSeniorWaitElapsed(0);
  };

  const handleSeniorApprove = () => {
    const now = Date.now();
    const waitSec = seniorReview.requestedAt
      ? Math.max(1, Math.floor((now - seniorReview.requestedAt) / 1000))
      : seniorWaitElapsed;

    setSeniorReview((prev) => ({
      ...prev,
      status: 'approved',
      resolvedAt: now,
      waitSeconds: waitSec,
    }));
  };

  const handleSeniorReturn = () => {
    const now = Date.now();
    const waitSec = seniorReview.requestedAt
      ? Math.max(1, Math.floor((now - seniorReview.requestedAt) / 1000))
      : seniorWaitElapsed;

    setSeniorReview((prev) => ({
      ...prev,
      status: 'returned',
      resolvedAt: now,
      waitSeconds: waitSec,
      returnCount: prev.returnCount + 1,
    }));
  };

  const handleCopyOnly = async () => {
    const copied = await copyTextToClipboard(editedDraft);
    setCopyFeedback(
      copied
        ? '답변 초안이 클립보드에 복사되었습니다.'
        : '클립보드 복사에 실패했습니다. 텍스트를 직접 선택해 복사해 주세요.',
    );
  };

  const handleCopyAndComplete = async () => {
    const unverifiedLeft = countUnverifiedTags(editedDraft);
    if (unverifiedLeft > 0) {
      setCopyFeedback(
        `[확인 필요] 문구가 ${unverifiedLeft}건 남아 있습니다. 내용을 확인해 수정한 뒤 복사해 주세요.`,
      );
      return;
    }

    const copied = await copyTextToClipboard(editedDraft);
    const now = new Date();
    const timestamp = `${String(now.getHours()).padStart(2, '0')}:${String(
      now.getMinutes(),
    ).padStart(2, '0')}:${String(now.getSeconds()).padStart(2, '0')}`;

    const usedSenior = seniorReview.status !== 'none' || seniorReview.returnCount > 0;
    const finalWaitSeconds = usedSenior
      ? seniorReview.waitSeconds ?? seniorWaitElapsed
      : null;

    const record: PocMetricRecord = {
      id: `rec-${Date.now()}`,
      completedAt: timestamp,
      inquiryType: result?.classification.inquiryType || '배송 문의',
      scenarioLabel: activeSampleLabel ? activeSampleLabel.split(' (')[0] : '직접 입력',
      handlingSeconds: Math.max(1, elapsedSeconds),
      usedSeniorReview: usedSenior,
      seniorWaitSeconds: finalWaitSeconds,
      wasReturnedBySenior: seniorReview.returnCount > 0,
      returnCount: seniorReview.returnCount,
      unverifiedTagsCount: 0,
    };

    setMetrics((prev) => [record, ...prev]);
    setCopyFeedback(
      copied
        ? `확정 답변을 복사하고 익명 처리 시간(${formatTimer(
            record.handlingSeconds,
          )})을 PoC 성과 기록에 반영했습니다.`
        : '처리 완료가 PoC 성과 기록에 반영되었습니다. 답변을 직접 복사해 등록해 주세요.',
    );
  };

  const viewTitleMap: Record<AppView, string> = {
    workspace: '문의 답변 워크스페이스',
    policies: '배송 정책 가이드',
    metrics: 'PoC 성과 및 테스트',
  };

  return (
    <div className="min-h-screen flex bg-slate-50 text-slate-900">
      <Sidebar
        activeView={activeView}
        onSelectView={setActiveView}
        activeSampleId={activeSampleId}
        onLoadSample={handleLoadSample}
        metricsCount={metrics.length}
        mobileOpen={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
      />

      <div className="flex-1 min-w-0 flex flex-col">
        {/* Top Bar Contract: Breadcrumb on left, Timer + 1 Primary Action on right */}
        <header className="sticky top-0 z-20 h-14 bg-white border-b border-slate-200 px-4 sm:px-6 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="메뉴 열기"
              className="lg:hidden p-1.5 text-slate-600 hover:text-slate-900 rounded-md"
            >
              <Menu className="w-5 h-5" />
            </button>
            <nav aria-label="현재 위치" className="flex items-center gap-2 text-sm min-w-0">
              <span className="text-slate-400 hidden sm:inline whitespace-nowrap">
                AX Assistant Manager
              </span>
              <span className="text-slate-300 hidden sm:inline" aria-hidden="true">
                /
              </span>
              <span className="font-semibold text-slate-900 truncate">
                {viewTitleMap[activeView]}
              </span>
            </nav>
          </div>

          <div className="flex items-center gap-4 shrink-0">
            {activeView === 'workspace' && (
              <div className="hidden sm:flex items-center gap-1.5 text-xs font-mono tabular-nums text-slate-600 whitespace-nowrap">
                <span>처리 경과</span>
                <span
                  className={
                    elapsedSeconds > 360
                      ? 'font-semibold text-red-700'
                      : 'font-semibold text-slate-900'
                  }
                >
                  {formatTimer(elapsedSeconds)}
                </span>
                <span className="text-slate-400">/ 06:00</span>
              </div>
            )}

            <button
              type="button"
              onClick={handleResetWorkspace}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-lg transition-colors whitespace-nowrap shrink-0"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              새 문의 초기화
            </button>
          </div>
        </header>

        {/* Main Content Viewport */}
        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-[1440px] w-full mx-auto">
          {activeView === 'workspace' && (
            <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
              <div className="xl:col-span-5">
                <InputPanel
                  customerInquiry={customerInquiry}
                  onChangeInquiry={handleInquiryChange}
                  deliveryStage={deliveryStage}
                  onChangeStage={(stage) => {
                    ensureSessionStarted();
                    setDeliveryStage(stage);
                  }}
                  deliveryStatus={deliveryStatus}
                  onChangeDeliveryStatus={(val) => {
                    if (val.trim()) ensureSessionStarted();
                    setDeliveryStatus(val);
                  }}
                  selectedPolicyIds={selectedPolicyIds}
                  onTogglePolicy={handleTogglePolicy}
                  customPolicyText={customPolicyText}
                  onChangeCustomPolicy={(val) => {
                    if (val.trim()) ensureSessionStarted();
                    setCustomPolicyText(val);
                  }}
                  piiMatches={piiMatches}
                  onMaskAllPii={handleMaskAllPii}
                  isGenerating={isGenerating}
                  onGenerate={handleGenerateDraft}
                  activeSampleLabel={activeSampleLabel}
                />
              </div>

              <div className="xl:col-span-7">
                <ResultReviewPanel
                  result={result}
                  editedDraft={editedDraft}
                  onChangeEditedDraft={setEditedDraft}
                  onResetDraft={() => {
                    if (result) setEditedDraft(result.draftReply);
                  }}
                  checkedIds={checkedIds}
                  onToggleCheck={handleToggleCheck}
                  seniorReview={seniorReview}
                  seniorWaitElapsed={seniorWaitElapsed}
                  onChangeSeniorRequestNote={(note) =>
                    setSeniorReview((prev) => ({ ...prev, requestNote: note }))
                  }
                  onRequestSeniorReview={handleRequestSeniorReview}
                  onChangeSeniorGuideNote={(note) =>
                    setSeniorReview((prev) => ({ ...prev, guideNote: note }))
                  }
                  onSeniorApprove={handleSeniorApprove}
                  onSeniorReturn={handleSeniorReturn}
                  isGenerating={isGenerating}
                  errorMessage={errorMessage}
                  onRetry={handleGenerateDraft}
                  onLoadDefaultSample={() => handleLoadSample(SAMPLE_CASES[0])}
                  onCopyOnly={handleCopyOnly}
                  onCopyAndComplete={handleCopyAndComplete}
                  copyFeedback={copyFeedback}
                  elapsedSeconds={elapsedSeconds}
                />
              </div>
            </div>
          )}

          {activeView === 'policies' && (
            <PolicyLibraryView
              selectedPolicyIds={selectedPolicyIds}
              onAttachPolicyAndGo={handleAttachPolicyFromLibrary}
            />
          )}

          {activeView === 'metrics' && (
            <PocMetricsView
              metrics={metrics}
              onClearMetrics={() => setMetrics([])}
              onRunScenarioSample={handleLoadSample}
            />
          )}
        </main>
      </div>
    </div>
  );
}
