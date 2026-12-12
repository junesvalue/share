import { Play, Trash2 } from 'lucide-react';
import type { PocMetricRecord, SampleCase } from '../types';
import { SAMPLE_CASES } from '../data/samples';

interface PocMetricsViewProps {
  metrics: PocMetricRecord[];
  onClearMetrics: () => void;
  onRunScenarioSample: (sample: SampleCase) => void;
}

function formatMinSec(seconds: number): string {
  const rounded = Math.round(seconds);
  const m = Math.floor(rounded / 60);
  const s = rounded % 60;
  return `${m}분 ${String(s).padStart(2, '0')}초`;
}

function median(values: number[]): number | null {
  if (values.length === 0) return null;
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 !== 0
    ? sorted[mid]
    : (sorted[mid - 1] + sorted[mid]) / 2;
}

export function PocMetricsView({
  metrics,
  onClearMetrics,
  onRunScenarioSample,
}: PocMetricsViewProps) {
  const totalCount = metrics.length;
  const avgHandling =
    totalCount > 0
      ? metrics.reduce((acc, m) => acc + m.handlingSeconds, 0) / totalCount
      : null;

  const seniorWaitList = metrics
    .filter((m) => m.usedSeniorReview && m.seniorWaitSeconds !== null)
    .map((m) => m.seniorWaitSeconds as number);
  const medianSeniorWait = median(seniorWaitList);

  const returnedCount = metrics.filter((m) => m.wasReturnedBySenior).length;
  const returnRatePer20 = totalCount > 0 ? (returnedCount / totalCount) * 20 : null;

  const handlingPass = avgHandling !== null ? avgHandling <= 360 : null;
  const seniorWaitPass = medianSeniorWait !== null ? medianSeniorWait <= 180 : null;
  const returnPass = returnRatePer20 !== null ? returnRatePer20 <= 2 : null;

  const testScenarios: Array<{
    number: string;
    name: string;
    expectedBehavior: string;
    sample: SampleCase;
  }> = [
    {
      number: '01',
      name: '정상 입력 시나리오',
      expectedBehavior:
        '고객 문의·배송 상태·관련 정책 입력 후 분류 결과, 정책 기반 초안, 점검 항목이 생성되며 6분 이내 복사 완료 가능',
      sample: SAMPLE_CASES[0],
    },
    {
      number: '02',
      name: '정보 부족 입력 시나리오',
      expectedBehavior:
        '배송 상세 및 정책이 비어 있을 때 근거 없는 날짜·보상을 추측하지 않고 [확인 필요] 표기 및 부족 정보 목록 제시',
      sample: SAMPLE_CASES[2],
    },
    {
      number: '03',
      name: '민감정보 포함 가능 입력 시나리오',
      expectedBehavior:
        '전화번호·상세주소·이메일 감지 시 즉시 민감정보 입력 금지 안내 노출, AI 전송 차단 및 원클릭 마스킹 적용',
      sample: SAMPLE_CASES[3],
    },
    {
      number: '04',
      name: '선임 검토 후 확정·복사 시나리오',
      expectedBehavior:
        '담당자 점검 → 선임 검토 요청(3분 이내 대기 측정) → 가이드 전달/승인 또는 반려 → 확정 답변 복사 및 지표 기록',
      sample: SAMPLE_CASES[4],
    },
  ];

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-xl font-bold tracking-tight text-slate-900">
          PoC 성과 기준 및 테스트 시나리오
        </h1>
        <p className="text-[13.5px] text-slate-600 mt-1">
          PoC 가설(&ldquo;AI가 답변 작성과 누락 점검을 도우면 정확도가 높아지고 처리 시간이 줄어든다&rdquo;)의
          완료 기준 달성 여부를 익명 처리 기록으로 검증합니다.
        </p>
      </div>

      {/* 3대 핵심 PoC KPI 비교 스트립 (Single Elevation, Hairline Dividers) */}
      <section aria-label="PoC 완료 기준 지표" className="bg-white border border-slate-200 rounded-xl">
        <div className="grid grid-cols-1 md:grid-cols-3 divide-y md:divide-y-0 md:divide-x divide-slate-200">
          {/* KPI 1 */}
          <div className="p-6 space-y-2">
            <div className="text-xs font-medium text-slate-500">
              같은 종류의 문의 처리 시간
            </div>
            <div className="text-2xl font-bold font-mono tabular-nums text-slate-900">
              {avgHandling !== null ? formatMinSec(avgHandling) : '측정 대기'}
            </div>
            <div className="text-xs text-slate-600 space-y-1 pt-1">
              <div>
                현재 기준 <span className="font-mono tabular-nums font-medium">9분 00초</span>
                <span className="mx-1.5 text-slate-400">→</span>
                목표 <span className="font-mono tabular-nums font-semibold text-slate-900">6분 이내</span>
              </div>
              <div>
                판정:{' '}
                {handlingPass === null ? (
                  <span className="text-slate-500">처리 완료 건 없음</span>
                ) : handlingPass ? (
                  <span className="font-semibold text-emerald-700">목표 달성 (6분 이내)</span>
                ) : (
                  <span className="font-semibold text-red-700">목표 초과 (개선 필요)</span>
                )}
              </div>
            </div>
          </div>

          {/* KPI 2 */}
          <div className="p-6 space-y-2">
            <div className="text-xs font-medium text-slate-500">
              선임 검토 대기 시간 (중앙값)
            </div>
            <div className="text-2xl font-bold font-mono tabular-nums text-slate-900">
              {medianSeniorWait !== null ? formatMinSec(medianSeniorWait) : '측정 대기'}
            </div>
            <div className="text-xs text-slate-600 space-y-1 pt-1">
              <div>
                현재 기준 <span className="font-mono tabular-nums font-medium">15분 00초</span>
                <span className="mx-1.5 text-slate-400">→</span>
                목표 <span className="font-mono tabular-nums font-semibold text-slate-900">3분 이내</span>
              </div>
              <div>
                판정:{' '}
                {seniorWaitPass === null ? (
                  <span className="text-slate-500">선임 검토 이력 없음</span>
                ) : seniorWaitPass ? (
                  <span className="font-semibold text-emerald-700">목표 달성 (3분 이내)</span>
                ) : (
                  <span className="font-semibold text-red-700">목표 초과 (개선 필요)</span>
                )}
              </div>
            </div>
          </div>

          {/* KPI 3 */}
          <div className="p-6 space-y-2">
            <div className="text-xs font-medium text-slate-500">
              선임 반려(돌려보내는 건) 비율
            </div>
            <div className="text-2xl font-bold font-mono tabular-nums text-slate-900">
              {returnRatePer20 !== null
                ? `${returnRatePer20.toFixed(1)}건 / 20건`
                : '측정 대기'}
            </div>
            <div className="text-xs text-slate-600 space-y-1 pt-1">
              <div>
                현재 기준 <span className="font-mono tabular-nums font-medium">20건 중 5건</span>
                <span className="mx-1.5 text-slate-400">→</span>
                목표 <span className="font-mono tabular-nums font-semibold text-slate-900">20건 중 2건 이내</span>
              </div>
              <div>
                판정:{' '}
                {returnPass === null ? (
                  <span className="text-slate-500">처리 완료 건 없음</span>
                ) : returnPass ? (
                  <span className="font-semibold text-emerald-700">
                    목표 달성 (실측 {returnedCount}/{totalCount}건 반려)
                  </span>
                ) : (
                  <span className="font-semibold text-red-700">
                    목표 초과 (실측 {returnedCount}/{totalCount}건 반려)
                  </span>
                )}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 4대 테스트 시나리오 실행 표 */}
      <section aria-label="필수 테스트 시나리오" className="bg-white border border-slate-200 rounded-xl">
        <div className="px-6 py-4 border-b border-slate-200">
          <h2 className="text-[15px] font-semibold text-slate-900">PoC 검증 테스트 시나리오 (4종)</h2>
          <p className="text-xs text-slate-500 mt-0.5">
            아래 실행 버튼을 누르면 해당 시나리오 샘플이 워크스페이스에 로드되어 즉시 테스트할 수
            있습니다.
          </p>
        </div>

        <div className="divide-y divide-slate-200">
          {testScenarios.map((item) => (
            <div
              key={item.number}
              className="px-6 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:bg-slate-50/60 transition-colors"
            >
              <div className="space-y-1">
                <div className="text-[13.5px] font-semibold text-slate-900">
                  <span className="font-mono text-slate-400 mr-2">{item.number}.</span>
                  {item.name}
                </div>
                <p className="text-xs text-slate-600 leading-relaxed">{item.expectedBehavior}</p>
              </div>
              <button
                type="button"
                onClick={() => onRunScenarioSample(item.sample)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-slate-900 bg-white border border-slate-300 hover:bg-slate-100 rounded-lg transition-colors whitespace-nowrap shrink-0"
              >
                <Play className="w-3.5 h-3.5" />
                시나리오 실행
              </button>
            </div>
          ))}
        </div>
      </section>

      {/* 익명 PoC 처리 측정 로그 */}
      <section aria-label="익명 처리 측정 이력" className="bg-white border border-slate-200 rounded-xl">
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between gap-4">
          <div>
            <h2 className="text-[15px] font-semibold text-slate-900">
              세션 처리 측정 기록 (민감정보 미저장)
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              고객 문의 원문이나 답변 내용은 저장하지 않고, 처리 시간·선임 대기·반려 여부만 익명
              집계합니다.
            </p>
          </div>
          {metrics.length > 0 && (
            <button
              type="button"
              onClick={onClearMetrics}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-600 hover:text-red-700 border border-slate-200 rounded-lg transition-colors whitespace-nowrap shrink-0"
            >
              <Trash2 className="w-3.5 h-3.5" />
              측정 기록 초기화
            </button>
          )}
        </div>

        {metrics.length === 0 ? (
          <div className="p-10 text-center">
            <p className="text-sm font-medium text-slate-900">
              아직 기록된 처리 완료 건이 없습니다.
            </p>
            <p className="text-xs text-slate-500 mt-1">
              워크스페이스에서 초안을 검토한 뒤 &lsquo;확정 답변 복사 및 처리 완료&rsquo;를 누르면
              여기에 익명 소요 시간과 목표 달성 여부가 집계됩니다.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 text-xs font-semibold text-slate-500 bg-slate-50/60">
                  <th className="py-3 px-6">완료 시각</th>
                  <th className="py-3 px-4">문의 유형</th>
                  <th className="py-3 px-4">시나리오</th>
                  <th className="py-3 px-4 text-right">처리 시간</th>
                  <th className="py-3 px-4 text-right">선임 대기</th>
                  <th className="py-3 px-4 text-right">선임 반려</th>
                  <th className="py-3 px-6 text-right">기준 충족</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 text-xs text-slate-700">
                {metrics.map((row) => {
                  const meetsHandling = row.handlingSeconds <= 360;
                  const meetsSenior =
                    !row.usedSeniorReview ||
                    (row.seniorWaitSeconds !== null && row.seniorWaitSeconds <= 180);
                  const passedAll = meetsHandling && meetsSenior && !row.wasReturnedBySenior;

                  return (
                    <tr key={row.id} className="hover:bg-slate-50/70">
                      <td className="py-3 px-6 font-mono tabular-nums text-slate-500 whitespace-nowrap">
                        {row.completedAt}
                      </td>
                      <td className="py-3 px-4 font-medium text-slate-900 whitespace-nowrap">
                        {row.inquiryType}
                      </td>
                      <td className="py-3 px-4 text-slate-600 whitespace-nowrap">
                        {row.scenarioLabel}
                      </td>
                      <td
                        className={`py-3 px-4 text-right font-mono tabular-nums whitespace-nowrap ${
                          meetsHandling ? 'text-slate-900' : 'text-red-700 font-semibold'
                        }`}
                      >
                        {formatMinSec(row.handlingSeconds)}
                      </td>
                      <td className="py-3 px-4 text-right font-mono tabular-nums whitespace-nowrap">
                        {row.usedSeniorReview && row.seniorWaitSeconds !== null
                          ? formatMinSec(row.seniorWaitSeconds)
                          : '—'}
                      </td>
                      <td className="py-3 px-4 text-right font-mono tabular-nums whitespace-nowrap">
                        {row.wasReturnedBySenior ? `${row.returnCount}회` : '없음'}
                      </td>
                      <td className="py-3 px-6 text-right whitespace-nowrap font-semibold">
                        {passedAll ? (
                          <span className="text-emerald-700">목표 충족</span>
                        ) : (
                          <span className="text-amber-700">보완 확인</span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
