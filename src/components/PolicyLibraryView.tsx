import { useState } from 'react';
import { ArrowUpRight, Check, Search } from 'lucide-react';
import { DELIVERY_POLICIES } from '../data/policies';

interface PolicyLibraryViewProps {
  selectedPolicyIds: string[];
  onAttachPolicyAndGo: (policyId: string) => void;
}

export function PolicyLibraryView({
  selectedPolicyIds,
  onAttachPolicyAndGo,
}: PolicyLibraryViewProps) {
  const [query, setQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<string>('전체');

  const categories = ['전체', ...Array.from(new Set(DELIVERY_POLICIES.map((p) => p.category)))];

  const filtered = DELIVERY_POLICIES.filter((policy) => {
    const matchesCategory = categoryFilter === '전체' || policy.category === categoryFilter;
    const q = query.trim().toLowerCase();
    const matchesQuery =
      !q ||
      policy.title.toLowerCase().includes(q) ||
      policy.code.toLowerCase().includes(q) ||
      policy.summary.toLowerCase().includes(q) ||
      policy.fullText.toLowerCase().includes(q) ||
      policy.applicableStages.some((s) => s.toLowerCase().includes(q));
    return matchesCategory && matchesQuery;
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-slate-900">배송 정책 가이드</h1>
          <p className="text-[13.5px] text-slate-600 mt-1">
            배송 상태를 확인한 뒤 어떤 정책을 적용해야 할지 바로 찾고, 원클릭으로 워크스페이스에
            첨부할 수 있습니다.
          </p>
        </div>
        <div className="relative w-full md:w-72">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="정책명, 코드, 배송 상태 검색..."
            aria-label="배송 정책 검색"
            className="w-full rounded-lg border border-slate-300 bg-white pl-9 pr-3 py-2 text-xs text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:ring-2 focus:ring-blue-600/15"
          />
        </div>
      </div>

      {/* 카테고리 필터 탭 */}
      <div className="flex flex-wrap items-center gap-1 p-1 bg-slate-100 border border-slate-200 rounded-lg w-fit">
        {categories.map((cat) => (
          <button
            key={cat}
            type="button"
            onClick={() => setCategoryFilter(cat)}
            className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
              categoryFilter === cat
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            {cat}
          </button>
        ))}
      </div>

      {/* 정책 목록 */}
      {filtered.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-xl p-10 text-center">
          <p className="text-sm font-medium text-slate-900">검색 조건에 일치하는 정책이 없습니다.</p>
          <p className="text-xs text-slate-500 mt-1">검색어를 지우거나 전체 카테고리를 선택해 보세요.</p>
          <button
            type="button"
            onClick={() => {
              setQuery('');
              setCategoryFilter('전체');
            }}
            className="mt-4 px-3.5 py-2 text-xs font-semibold text-slate-900 bg-slate-100 hover:bg-slate-200 rounded-lg"
          >
            필터 초기화
          </button>
        </div>
      ) : (
        <div className="bg-white border border-slate-200 rounded-xl divide-y divide-slate-200">
          {filtered.map((policy) => {
            const isAttached = selectedPolicyIds.includes(policy.id);
            return (
              <article key={policy.id} className="p-6 space-y-3">
                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                  <div>
                    <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 mb-1">
                      <span className="font-mono font-medium text-slate-700">{policy.code}</span>
                      <span aria-hidden="true">·</span>
                      <span>{policy.category}</span>
                      <span aria-hidden="true">·</span>
                      <span>적용 단계: {policy.applicableStages.join(', ')}</span>
                    </div>
                    <h2 className="text-[15px] font-semibold text-slate-900">{policy.title}</h2>
                  </div>

                  <button
                    type="button"
                    onClick={() => onAttachPolicyAndGo(policy.id)}
                    className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 ${
                      isAttached
                        ? 'bg-emerald-50 text-emerald-800 border border-emerald-200 hover:bg-emerald-100'
                        : 'bg-slate-900 text-white hover:bg-slate-800'
                    }`}
                  >
                    {isAttached ? (
                      <>
                        <Check className="w-3.5 h-3.5" />
                        적용됨 · 워크스페이스 이동
                      </>
                    ) : (
                      <>
                        워크스페이스에 정책 첨부
                        <ArrowUpRight className="w-3.5 h-3.5" />
                      </>
                    )}
                  </button>
                </div>

                <pre className="whitespace-pre-wrap font-sans text-[13px] leading-relaxed text-slate-700 bg-slate-50/70 border border-slate-200 rounded-lg p-4">
                  {policy.fullText}
                </pre>

                <div className="text-xs text-slate-600">
                  <span className="font-semibold text-amber-800">선임 검토 기준:</span>{' '}
                  {policy.seniorReviewTrigger}
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
