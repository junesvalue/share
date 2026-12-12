import { BookOpen, BarChart3, FileText, X } from 'lucide-react';
import type { AppView, SampleCase } from '../types';
import { SAMPLE_CASES } from '../data/samples';

interface SidebarProps {
  activeView: AppView;
  onSelectView: (view: AppView) => void;
  activeSampleId: string | null;
  onLoadSample: (sample: SampleCase) => void;
  metricsCount: number;
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

export function Sidebar({
  activeView,
  onSelectView,
  activeSampleId,
  onLoadSample,
  metricsCount,
  mobileOpen,
  onCloseMobile,
}: SidebarProps) {
  const navItems: Array<{ id: AppView; label: string; icon: typeof FileText; count?: number }> = [
    { id: 'workspace', label: '문의 답변 워크스페이스', icon: FileText },
    { id: 'policies', label: '배송 정책 가이드', icon: BookOpen },
    { id: 'metrics', label: 'PoC 성과 및 테스트', icon: BarChart3, count: metricsCount },
  ];

  const content = (
    <div className="flex h-full flex-col bg-white border-r border-slate-200">
      <div className="flex items-center justify-between px-5 h-14 border-b border-slate-200 shrink-0">
        <span className="text-[15px] font-bold tracking-tight text-slate-900 whitespace-nowrap">
          AX Assistant Manager
        </span>
        <button
          type="button"
          onClick={onCloseMobile}
          aria-label="사이드바 닫기"
          className="lg:hidden p-1.5 text-slate-500 hover:text-slate-900 rounded-md"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      <nav className="px-3 py-4 space-y-1 border-b border-slate-200" aria-label="주 메뉴">
        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive = activeView === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                onSelectView(item.id);
                onCloseMobile();
              }}
              className={`w-full flex items-center justify-between px-3 py-2.5 text-[13px] font-medium rounded-lg transition-colors whitespace-nowrap ${
                isActive
                  ? 'bg-slate-900 text-white'
                  : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
              }`}
            >
              <span className="flex items-center gap-2.5 truncate">
                <Icon className="w-4 h-4 shrink-0" />
                <span className="truncate">{item.label}</span>
              </span>
              {typeof item.count === 'number' && item.count > 0 && (
                <span
                  className={`text-xs font-mono tabular-nums ${
                    isActive ? 'text-slate-300' : 'text-slate-400'
                  }`}
                >
                  {item.count}
                </span>
              )}
            </button>
          );
        })}
      </nav>

      <div className="flex-1 overflow-y-auto px-3 py-4">
        <div className="px-2 mb-2.5 flex items-center justify-between">
          <h2 className="text-xs font-semibold text-slate-500">테스트용 샘플 케이스</h2>
          <span className="text-xs font-mono tabular-nums text-slate-400">
            {SAMPLE_CASES.length}건
          </span>
        </div>

        <div className="space-y-1.5">
          {SAMPLE_CASES.map((sample) => {
            const isSelected = activeSampleId === sample.id && activeView === 'workspace';
            return (
              <button
                key={sample.id}
                type="button"
                onClick={() => {
                  onLoadSample(sample);
                  onCloseMobile();
                }}
                className={`w-full text-left px-3 py-2.5 rounded-lg border transition-colors ${
                  isSelected
                    ? 'bg-blue-50/70 border-blue-200 text-slate-900'
                    : 'bg-white border-transparent hover:bg-slate-50 hover:border-slate-200 text-slate-700'
                }`}
              >
                <div className="text-[11px] font-medium text-slate-500 mb-0.5">
                  {sample.scenarioTag}
                </div>
                <div className="text-[13px] font-medium text-slate-900 leading-snug line-clamp-1">
                  {sample.title}
                </div>
                <div className="text-[11px] text-slate-500 mt-0.5 line-clamp-2 leading-relaxed">
                  {sample.description}
                </div>
              </button>
            );
          })}
        </div>
      </div>

      <div className="px-5 py-3.5 border-t border-slate-200 bg-slate-50/70 text-[11px] text-slate-500 leading-relaxed">
        <div className="font-semibold text-slate-700 mb-0.5">PoC 운영 범위 안내</div>
        로그인·외부 연동·자동 발송·민감정보 저장 제외. 담당자 검토 후 직접 복사하여 등록합니다.
      </div>
    </div>
  );

  return (
    <>
      <aside className="hidden lg:block w-[272px] shrink-0 h-screen sticky top-0">
        {content}
      </aside>

      {mobileOpen && (
        <div className="fixed inset-0 z-40 lg:hidden flex">
          <div
            className="fixed inset-0 bg-slate-900/40"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <aside className="relative z-50 w-[280px] max-w-[85vw] h-full shadow-xl">
            {content}
          </aside>
        </div>
      )}
    </>
  );
}
