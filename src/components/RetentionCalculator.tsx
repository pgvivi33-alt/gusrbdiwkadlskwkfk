import { useState, type FormEvent } from 'react';
import { Calculator } from 'lucide-react';

interface CalculationResult {
  elapsedDays: number;
  retentionDays: number;
  isTransferTarget: boolean;
  remainingDays: number;
  overdueDays: number;
  foundDate: string;
  baseDate: string;
}

function getTodayIso(): string {
  const now = new Date();
  const yyyy = now.getFullYear();
  const mm = String(now.getMonth() + 1).padStart(2, '0');
  const dd = String(now.getDate()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd}`;
}

function getDaysAgoIso(days: number): string {
  const d = new Date();
  d.setDate(d.getDate() - days);
  const yyyy = d.getFullYear();
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const dd = String(d.getDate()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd}`;
}

function parseUtcMidnight(isoDate: string): number {
  const [y, m, d] = isoDate.split('-').map(Number);
  return Date.UTC(y, m - 1, d);
}

export function RetentionCalculator() {
  const [foundDate, setFoundDate] = useState(() => getDaysAgoIso(5));
  const [baseDate, setBaseDate] = useState(() => getTodayIso());
  const [retentionInput, setRetentionInput] = useState('7');
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<CalculationResult | null>(null);

  const handleCalculate = (event: FormEvent) => {
    event.preventDefault();
    setError(null);

    if (!foundDate || !baseDate || !retentionInput.trim()) {
      setResult(null);
      setError('습득일, 기준일, 보관 기한(일)을 모두 입력해 주세요.');
      return;
    }

    const retentionDays = Number(retentionInput);
    if (!Number.isFinite(retentionDays) || !Number.isInteger(retentionDays) || retentionDays < 1) {
      setResult(null);
      setError('보관 기한(일)은 1 이상의 정수로 입력해 주세요.');
      return;
    }

    const foundMs = parseUtcMidnight(foundDate);
    const baseMs = parseUtcMidnight(baseDate);
    const elapsedDays = Math.floor((baseMs - foundMs) / 86400000);

    if (elapsedDays < 0) {
      setResult(null);
      setError('기준일은 습득일과 같거나 이후 날짜여야 합니다.');
      return;
    }

    const isTransferTarget = elapsedDays >= retentionDays;
    const remainingDays = isTransferTarget ? 0 : retentionDays - elapsedDays;
    const overdueDays = isTransferTarget ? elapsedDays - retentionDays : 0;

    setResult({
      elapsedDays,
      retentionDays,
      isTransferTarget,
      remainingDays,
      overdueDays,
      foundDate,
      baseDate,
    });
  };

  return (
    <section
      id="calculator"
      className="bg-white border border-slate-200 rounded-xl p-6"
    >
      <div className="pb-4 border-b border-slate-100">
        <h2 className="text-lg font-semibold text-slate-900">보관 기한 계산기</h2>
        <p className="mt-1 text-sm text-slate-600">
          습득일, 기준일, 보관 기한(일)을 입력해 이관 대상 여부와 남은 일수를 확인합니다.
        </p>
      </div>

      <form onSubmit={handleCalculate} className="mt-5 space-y-4">
        <div>
          <label htmlFor="calc-found-date" className="block text-sm font-medium text-slate-700 mb-1.5">
            습득일
          </label>
          <input
            id="calc-found-date"
            type="date"
            value={foundDate}
            onChange={(e) => setFoundDate(e.target.value)}
            className="w-full h-10 px-3 text-sm bg-white border border-slate-300 rounded-lg text-slate-900 font-mono-tabular focus:outline-none focus:ring-2 focus:ring-blue-600 focus:border-blue-600"
          />
        </div>

        <div>
          <label htmlFor="calc-base-date" className="block text-sm font-medium text-slate-700 mb-1.5">
            기준일
          </label>
          <input
            id="calc-base-date"
            type="date"
            value={baseDate}
            onChange={(e) => setBaseDate(e.target.value)}
            className="w-full h-10 px-3 text-sm bg-white border border-slate-300 rounded-lg text-slate-900 font-mono-tabular focus:outline-none focus:ring-2 focus:ring-blue-600 focus:border-blue-600"
          />
        </div>

        <div>
          <label htmlFor="calc-retention-days" className="block text-sm font-medium text-slate-700 mb-1.5">
            보관 기한(일)
          </label>
          <input
            id="calc-retention-days"
            type="number"
            min={1}
            step={1}
            value={retentionInput}
            onChange={(e) => setRetentionInput(e.target.value)}
            placeholder="예: 7"
            className="w-full h-10 px-3 text-sm bg-white border border-slate-300 rounded-lg text-slate-900 font-mono-tabular focus:outline-none focus:ring-2 focus:ring-blue-600 focus:border-blue-600"
          />
        </div>

        <button
          type="submit"
          className="w-full h-10 px-4 inline-flex items-center justify-center gap-1.5 text-sm font-medium text-white bg-slate-900 rounded-lg hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Calculator className="w-4 h-4" />
          <span>계산하기</span>
        </button>
      </form>

      {error && (
        <div className="mt-4 p-3 bg-red-50 border border-red-200 rounded-lg text-sm text-red-700" role="alert">
          {error}
        </div>
      )}

      {result && (
        <div className="mt-6 pt-5 border-t border-slate-200 space-y-4" aria-live="polite">
          <div className="flex items-baseline justify-between gap-4">
            <span className="text-sm font-medium text-slate-600">판정 결과</span>
            {result.isTransferTarget ? (
              <span className="text-xl font-bold text-red-600">이관 대상</span>
            ) : (
              <span className="text-xl font-bold text-emerald-700">보관 중</span>
            )}
          </div>

          <dl className="grid grid-cols-2 gap-4 pt-3 border-t border-slate-100 text-sm">
            <div>
              <dt className="text-slate-500">경과일 (기준일 − 습득일)</dt>
              <dd className="mt-1 text-base font-semibold text-slate-900 font-mono-tabular">
                {result.elapsedDays}일
              </dd>
            </div>
            <div>
              <dt className="text-slate-500">
                {result.isTransferTarget ? '기한 대비 상태' : '남은 일수 (보관 기한 − 경과일)'}
              </dt>
              <dd
                className={`mt-1 text-base font-semibold font-mono-tabular ${
                  result.isTransferTarget ? 'text-red-600' : 'text-emerald-700'
                }`}
              >
                {result.isTransferTarget
                  ? result.overdueDays === 0
                    ? '기한 만료 (0일 남음)'
                    : `${result.overdueDays}일 경과`
                  : `${result.remainingDays}일`}
              </dd>
            </div>
          </dl>

          <p className="text-xs text-slate-500 font-mono-tabular">
            {result.foundDate} → {result.baseDate} · 설정 보관 기한 {result.retentionDays}일
          </p>
        </div>
      )}
    </section>
  );
}
