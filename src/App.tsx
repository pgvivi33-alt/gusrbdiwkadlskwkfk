import { useCallback, useState } from 'react';
import { Download, LogOut } from 'lucide-react';
import { ErrorBoundary } from './components/ErrorBoundary';
import { LostItemManager } from './components/LostItemManager';
import { RetentionCalculator } from './components/RetentionCalculator';
import { FirebaseProvider, useFirebaseAuth } from './contexts/FirebaseContext';
import { buildSingleHtmlContent } from './utils/singleHtmlExport';

function WorkspaceContent() {
  const { user, logOut } = useFirebaseAuth();
  const [summary, setSummary] = useState({ total: 0, stored: 0, returned: 0 });
  const [downloadedNotice, setDownloadedNotice] = useState(false);

  const handleSummaryChange = useCallback(
    (next: { total: number; stored: number; returned: number }) => {
      setSummary(next);
    },
    []
  );

  const handleDownloadSingleHtml = () => {
    const html = buildSingleHtmlContent();
    const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'lost-found-single.html';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    setDownloadedNotice(true);
    setTimeout(() => setDownloadedNotice(false), 2500);
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      {/* Top Bar Contract: 3 zones, gap-8, single-line controls */}
      <header className="bg-white border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between gap-8">
          <a
            href="#top"
            className="text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0"
          >
            분실물 관리 대장
          </a>

          <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-600">
            <a
              href="#register"
              className="hover:text-slate-900 transition-colors whitespace-nowrap shrink-0"
            >
              분실물 등록
            </a>
            <a
              href="#list"
              className="hover:text-slate-900 transition-colors whitespace-nowrap shrink-0"
            >
              보관 목록
            </a>
            <a
              href="#calculator"
              className="hover:text-slate-900 transition-colors whitespace-nowrap shrink-0"
            >
              보관 기한 계산기
            </a>
            <a
              href="#single-html"
              className="hover:text-slate-900 transition-colors whitespace-nowrap shrink-0"
            >
              단일 HTML
            </a>
          </nav>

          <div className="flex items-center shrink-0">
            <button
              type="button"
              onClick={handleDownloadSingleHtml}
              className="px-4 py-2 inline-flex items-center gap-1.5 text-xs font-medium text-white bg-blue-700 rounded-lg hover:bg-blue-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              <span>{downloadedNotice ? '저장됨' : '단일 HTML 다운로드'}</span>
            </button>
          </div>
        </div>
      </header>

      <main id="top" className="max-w-7xl mx-auto px-6 py-8 space-y-6">
        {/* Account bar + Summary KPI strip */}
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-slate-900 text-balance">
              습득물 등록·반환 및 보관 기한 관리
            </h1>
            <p className="mt-1 text-sm text-slate-600">
              Firebase Firestore 실시간 저장과 습득물 경과일 판정을 한 화면에서 처리합니다.
            </p>
          </div>

          {user && (
            <div className="flex items-center gap-3 text-sm text-slate-600">
              <span>{user.email ?? user.displayName ?? '로그인됨'}</span>
              <span aria-hidden="true" className="text-slate-300">·</span>
              <button
                type="button"
                onClick={logOut}
                className="inline-flex items-center gap-1 text-slate-700 hover:text-slate-900 font-medium cursor-pointer"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span>로그아웃</span>
              </button>
            </div>
          )}
        </div>

        {/* Summary KPI Strip */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="bg-white border border-slate-200 rounded-xl px-5 py-4">
            <p className="text-xs font-medium text-slate-500">전체 등록 물품</p>
            <p className="mt-1.5 text-2xl font-bold text-slate-900 font-mono-tabular">
              {summary.total}
            </p>
          </div>
          <div className="bg-white border border-slate-200 rounded-xl px-5 py-4">
            <p className="text-xs font-medium text-slate-500">현재 보관중</p>
            <p className="mt-1.5 text-2xl font-bold text-emerald-700 font-mono-tabular">
              {summary.stored}
            </p>
          </div>
          <div className="bg-white border border-slate-200 rounded-xl px-5 py-4">
            <p className="text-xs font-medium text-slate-500">반환 완료</p>
            <p className="mt-1.5 text-2xl font-bold text-slate-600 font-mono-tabular">
              {summary.returned}
            </p>
          </div>
        </div>

        {/* Main 2-column workspace */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-7">
            <LostItemManager onSummaryChange={handleSummaryChange} />
          </div>

          <div className="lg:col-span-5 space-y-6">
            <RetentionCalculator />

            <section
              id="single-html"
              className="bg-white border border-slate-200 rounded-xl p-6"
            >
              <h2 className="text-base font-semibold text-slate-900">
                단일 HTML 파일 내보내기
              </h2>
              <p className="mt-1.5 text-sm text-slate-600 leading-relaxed">
                별도의 빌드 도구 없이 브라우저에서 바로 실행할 수 있는 독립형 단일 HTML 문서(Firebase CDN SDK 및 보관 기한 계산기 포함)를 내려받을 수 있습니다.
              </p>
              <div className="mt-4">
                <button
                  type="button"
                  onClick={handleDownloadSingleHtml}
                  className="px-4 py-2 inline-flex items-center gap-2 text-sm font-medium text-slate-900 bg-slate-100 border border-slate-200 rounded-lg hover:bg-slate-200 transition-colors cursor-pointer"
                >
                  <Download className="w-4 h-4" />
                  <span>lost-found-single.html 다운로드</span>
                </button>
              </div>
            </section>
          </div>
        </div>
      </main>
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <FirebaseProvider>
        <WorkspaceContent />
      </FirebaseProvider>
    </ErrorBoundary>
  );
}
