import { ChevronDown, Download, RotateCcw, Trash2, Upload } from 'lucide-react';
import { useMemo, useRef, useState } from 'react';
import { useArchive } from '../context/ArchiveContext';
import { AppRoute, ReadingStatus, STATUS_LABELS } from '../types/specimen';
import { ConfirmDialog } from './ConfirmDialog';

interface ArchivePageProps {
  onNavigate: (route: AppRoute) => void;
}

export function ArchivePage({ onNavigate }: ArchivePageProps) {
  const {
    archive,
    exportJson,
    importJsonText,
    clearAllData,
    restoreSampleData,
  } = useArchive();

  const fileInputRef = useRef<HTMLInputElement>(null);
  const [importMode, setImportMode] = useState<'replace' | 'merge'>('merge');
  const [importError, setImportError] = useState<string | null>(null);
  const [confirmClearOpen, setConfirmClearOpen] = useState(false);
  const [confirmRestoreOpen, setConfirmRestoreOpen] = useState(false);

  const completedBooks = useMemo(
    () => archive.books.filter((b) => b.status === 'COMPLETED'),
    [archive.books]
  );

  // Determine available years from completed books
  const availableYears = useMemo(() => {
    const years = new Set<string>();
    completedBooks.forEach((b) => {
      if (b.completedAt && /^\d{4}/.test(b.completedAt)) {
        years.add(b.completedAt.slice(0, 4));
      }
    });
    return Array.from(years).sort((a, b) => b.localeCompare(a));
  }, [completedBooks]);

  const [selectedYear, setSelectedYear] = useState<string>(
    () => availableYears[0] ?? String(new Date().getFullYear())
  );

  const activeYear = availableYears.includes(selectedYear)
    ? selectedYear
    : availableYears[0] ?? String(new Date().getFullYear());

  // Monthly counts for activeYear (1..12)
  const monthlyData = useMemo(() => {
    const counts = Array.from({ length: 12 }, (_, idx) => ({
      month: idx + 1,
      label: String(idx + 1).padStart(2, '0'),
      count: 0,
    }));

    completedBooks.forEach((b) => {
      if (b.completedAt && b.completedAt.startsWith(`${activeYear}-`)) {
        const m = parseInt(b.completedAt.slice(5, 7), 10);
        if (m >= 1 && m <= 12) {
          counts[m - 1].count += 1;
        }
      }
    });

    const max = counts.reduce((acc, c) => Math.max(acc, c.count), 0);
    return { counts, max };
  }, [completedBooks, activeYear]);

  // Yearly completed breakdown
  const yearlyData = useMemo(() => {
    const map = new Map<string, number>();
    completedBooks.forEach((b) => {
      const yr = b.completedAt && /^\d{4}/.test(b.completedAt)
        ? b.completedAt.slice(0, 4)
        : '日付未記録';
      map.set(yr, (map.get(yr) ?? 0) + 1);
    });
    const list = Array.from(map.entries())
      .map(([year, count]) => ({ year, count }))
      .sort((a, b) => b.year.localeCompare(a.year));
    const max = list.reduce((acc, item) => Math.max(acc, item.count), 0);
    return { list, max };
  }, [completedBooks]);

  // Status breakdown
  const statusBreakdown = useMemo(() => {
    const total = archive.books.length;
    const statuses: ReadingStatus[] = ['COMPLETED', 'READING', 'WANT_TO_READ', 'PAUSED'];
    return statuses.map((st) => {
      const count = archive.books.filter((b) => b.status === st).length;
      const pct = total > 0 ? Math.round((count / total) * 100) : 0;
      return { status: st, count, pct };
    });
  }, [archive.books]);

  // Top Authors
  const topAuthors = useMemo(() => {
    const map = new Map<string, number>();
    archive.books.forEach((b) => {
      const name = b.author.trim();
      if (name) map.set(name, (map.get(name) ?? 0) + 1);
    });
    const list = Array.from(map.entries())
      .map(([author, count]) => ({ author, count }))
      .sort((a, b) => b.count - a.count || a.author.localeCompare(b.author, 'ja'))
      .slice(0, 8);
    const max = list[0]?.count ?? 0;
    return { list, max };
  }, [archive.books]);

  // Top Genres
  const topGenres = useMemo(() => {
    const map = new Map<string, number>();
    archive.books.forEach((b) => {
      const g = b.genre?.trim();
      if (g) map.set(g, (map.get(g) ?? 0) + 1);
    });
    const list = Array.from(map.entries())
      .map(([genre, count]) => ({ genre, count }))
      .sort((a, b) => b.count - a.count || a.genre.localeCompare(b.genre, 'ja'))
      .slice(0, 8);
    const max = list[0]?.count ?? 0;
    return { list, max };
  }, [archive.books]);

  // Reading History Timeline
  const timelineEvents = useMemo(() => {
    return [...archive.books]
      .map((b) => {
        const eventDate = b.completedAt || b.startedAt || b.createdAt.slice(0, 10);
        const eventType = b.completedAt
          ? 'COMPLETED'
          : b.startedAt
            ? 'STARTED'
            : 'REGISTERED';
        return {
          book: b,
          date: eventDate,
          type: eventType,
        };
      })
      .sort((a, b) => b.date.localeCompare(a.date) || b.book.specimenSeq - a.book.specimenSeq);
  }, [archive.books]);

  const avgTemp = useMemo(() => {
    if (archive.books.length === 0) return null;
    const sum = archive.books.reduce((acc, b) => acc + b.afterTemperature, 0);
    return sum / archive.books.length;
  }, [archive.books]);

  const handleImportFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setImportError(null);
    try {
      const text = await file.text();
      await importJsonText(text, importMode);
    } catch (err) {
      setImportError(err instanceof Error ? err.message : 'インポートに失敗しました。');
    } finally {
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  return (
    <div className="max-w-[1440px] mx-auto px-5 sm:px-8 lg:px-12 py-10 sm:py-14 space-y-14">
      {/* Masthead */}
      <section className="border-b border-[#111111] pb-8 flex flex-col md:flex-row md:items-end justify-between gap-6">
        <div>
          <p className="font-mono text-[11px] tracking-[0.2em] text-[#777777] uppercase mb-3">
            STATISTICS & ARCHIVE LEDGER / 読書統計と記録台帳
          </p>
          <h1 className="text-4xl sm:text-6xl font-bold tracking-[-0.04em] leading-none text-[#111111]">
            ARCHIVE
            <br />
            STATISTICS
          </h1>
        </div>
        <p className="text-xs leading-relaxed text-[#777777] max-w-sm">
          登録された実際の書籍データと読書日付から自動集計されるモノクローム統計資料。JSON形式でのバックアップ・復元も可能です。
        </p>
      </section>

      {/* Primary KPI Strip */}
      <section className="grid grid-cols-2 lg:grid-cols-4 border border-[#D0D0D0] bg-[#FFFFFF] divide-y lg:divide-y-0 sm:divide-x divide-[#D0D0D0]">
        <div className="p-6 sm:p-8 border-r sm:border-r-0 border-[#D0D0D0]">
          <p className="font-mono text-[10px] tracking-[0.16em] text-[#777777] uppercase mb-3">
            CUMULATIVE COMPLETED / 累計読了
          </p>
          <p className="text-4xl sm:text-5xl font-bold tabular-nums text-[#111111]">
            {archive.books.length > 0 ? String(completedBooks.length).padStart(2, '0') : '—'}
          </p>
        </div>
        <div className="p-6 sm:p-8">
          <p className="font-mono text-[10px] tracking-[0.16em] text-[#777777] uppercase mb-3">
            TOTAL SPECIMENS / 登録総数
          </p>
          <p className="text-4xl sm:text-5xl font-bold tabular-nums text-[#111111]">
            {archive.books.length > 0 ? String(archive.books.length).padStart(2, '0') : '—'}
          </p>
        </div>
        <div className="p-6 sm:p-8 border-r sm:border-r-0 border-[#D0D0D0]">
          <p className="font-mono text-[10px] tracking-[0.16em] text-[#777777] uppercase mb-3">
            COLLECTED FRAGMENTS / 採集数
          </p>
          <p className="text-4xl sm:text-5xl font-bold tabular-nums text-[#111111]">
            {archive.fragments.length > 0 ? String(archive.fragments.length).padStart(2, '0') : '—'}
          </p>
        </div>
        <div className="p-6 sm:p-8">
          <p className="font-mono text-[10px] tracking-[0.16em] text-[#777777] uppercase mb-3">
            MEAN TEMPERATURE / 平均読後温度
          </p>
          <p className="text-4xl sm:text-5xl font-bold tabular-nums text-[#111111]">
            {avgTemp !== null ? `${avgTemp.toFixed(1)}°` : '—'}
          </p>
        </div>
      </section>

      {archive.books.length === 0 ? (
        <section className="border border-[#D0D0D0] bg-[#FFFFFF] px-6 py-16 text-center">
          <p className="font-mono text-xs tracking-[0.16em] text-[#777777] uppercase mb-2">
            NO DATA TO ANALYZE
          </p>
          <p className="text-sm text-[#777777] mb-6">
            書籍が登録されると、月別・年別の読了グラフや著者・ジャンルの統計が生成されます。
          </p>
          <button
            type="button"
            onClick={() => onNavigate({ page: 'ADD' })}
            className="px-6 py-2.5 text-xs font-medium bg-[#111111] text-[#FFFFFF] cursor-pointer"
          >
            本を登録する
          </button>
        </section>
      ) : (
        <>
          {/* Monthly Chart + Yearly & Status Breakdown */}
          <section className="grid grid-cols-1 lg:grid-cols-12 gap-8">
            {/* Monthly Completed Books Bar Chart (Monochrome Graphic) */}
            <div className="lg:col-span-8 bg-[#FFFFFF] border border-[#D0D0D0] p-6 sm:p-8 flex flex-col justify-between">
              <div className="flex flex-wrap items-center justify-between gap-4 pb-5 border-b border-[#EFEFEB]">
                <div>
                  <p className="font-mono text-[10px] tracking-[0.16em] text-[#777777] uppercase mb-1">
                    MONTHLY COMPLETED / 月別読了冊数
                  </p>
                  <h2 className="text-lg font-bold text-[#111111]">
                    {activeYear}年 読了推移
                  </h2>
                </div>

                {availableYears.length > 0 && (
                  <div className="relative">
                    <select
                      value={activeYear}
                      onChange={(e) => setSelectedYear(e.target.value)}
                      aria-label="表示年を選択"
                      className="appearance-none pl-3.5 pr-9 py-1.5 font-mono text-xs border border-[#D0D0D0] bg-[#F5F5F2] outline-none cursor-pointer"
                    >
                      {availableYears.map((yr) => (
                        <option key={yr} value={yr}>
                          {yr}
                        </option>
                      ))}
                    </select>
                    <ChevronDown className="w-3.5 h-3.5 text-[#111111] pointer-events-none absolute right-3 top-1/2 -translate-y-1/2" />
                  </div>
                )}
              </div>

              {monthlyData.max === 0 ? (
                <div className="h-[220px] flex items-center justify-center text-center">
                  <p className="text-xs text-[#777777]">
                    {activeYear}年の読了日が記録された書籍はまだありません。
                  </p>
                </div>
              ) : (
                <div className="pt-8">
                  <div className="h-[210px] grid grid-cols-12 gap-2 sm:gap-4 items-end border-b border-[#111111] pb-0.5">
                    {monthlyData.counts.map((item) => {
                      const heightPct =
                        monthlyData.max > 0 ? Math.round((item.count / monthlyData.max) * 100) : 0;
                      return (
                        <div
                          key={item.month}
                          className="h-full flex flex-col justify-end items-center group"
                        >
                          <span className="font-mono text-[10px] text-[#777777] tabular-nums mb-1.5">
                            {item.count > 0 ? item.count : ''}
                          </span>
                          <div
                            className={`w-full transition-opacity ${
                              item.count > 0 ? 'bg-[#111111]' : 'bg-[#EFEFEB]'
                            }`}
                            style={{
                              height: item.count > 0 ? `${Math.max(heightPct, 8)}%` : '2px',
                            }}
                            title={`${activeYear}/${item.label}: ${item.count}冊`}
                          />
                        </div>
                      );
                    })}
                  </div>
                  <div className="grid grid-cols-12 gap-2 sm:gap-4 pt-2">
                    {monthlyData.counts.map((item) => (
                      <div key={`m-${item.month}`} className="text-center font-mono text-[10px] text-[#777777] tabular-nums">
                        {item.label}
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Yearly Breakdown + Status Distribution */}
            <div className="lg:col-span-4 space-y-8">
              {/* Status Distribution */}
              <div className="bg-[#FFFFFF] border border-[#D0D0D0] p-6 sm:p-7 space-y-5">
                <p className="font-mono text-[10px] tracking-[0.16em] text-[#777777] uppercase">
                  STATUS BREAKDOWN / ステータスの内訳
                </p>

                {/* Segmented Monochrome Bar */}
                <div className="h-4 w-full flex border border-[#111111] overflow-hidden bg-[#F5F5F2]">
                  {statusBreakdown.map((item, idx) => {
                    if (item.count === 0) return null;
                    const shades = ['#111111', '#555555', '#A3A3A3', '#DCDCD7'];
                    return (
                      <div
                        key={item.status}
                        style={{
                          width: `${(item.count / archive.books.length) * 100}%`,
                          backgroundColor: shades[idx],
                        }}
                        title={`${STATUS_LABELS[item.status].ja}: ${item.count}冊`}
                      />
                    );
                  })}
                </div>

                <div className="divide-y divide-[#EFEFEB]">
                  {statusBreakdown.map((item, idx) => {
                    const shades = ['#111111', '#555555', '#A3A3A3', '#DCDCD7'];
                    return (
                      <div
                        key={item.status}
                        className="py-2.5 flex items-center justify-between text-xs"
                      >
                        <div className="flex items-center gap-2.5">
                          <span
                            className="w-2.5 h-2.5 border border-[#111111]/30 shrink-0"
                            style={{ backgroundColor: shades[idx] }}
                          />
                          <span className="font-mono text-[11px] text-[#111111]">
                            {STATUS_LABELS[item.status].en}
                          </span>
                          <span className="text-[#777777]">{STATUS_LABELS[item.status].ja}</span>
                        </div>
                        <span className="font-mono tabular-nums text-[#111111]">
                          {item.count} <span className="text-[#777777]">({item.pct}%)</span>
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Yearly Completed */}
              <div className="bg-[#FFFFFF] border border-[#D0D0D0] p-6 sm:p-7 space-y-4">
                <p className="font-mono text-[10px] tracking-[0.16em] text-[#777777] uppercase">
                  YEARLY COMPLETED / 年別読了冊数
                </p>
                {yearlyData.list.length === 0 ? (
                  <p className="text-xs text-[#777777]">読了済みの書籍がまだありません。</p>
                ) : (
                  <div className="space-y-3">
                    {yearlyData.list.map((item) => (
                      <div key={item.year} className="space-y-1">
                        <div className="flex justify-between font-mono text-xs tabular-nums">
                          <span className="text-[#111111]">{item.year}</span>
                          <span className="text-[#777777]">{item.count} VOLS</span>
                        </div>
                        <div className="h-1.5 bg-[#F5F5F2] border border-[#EFEFEB]">
                          <div
                            className="h-full bg-[#111111]"
                            style={{
                              width: `${yearlyData.max > 0 ? (item.count / yearlyData.max) * 100 : 0}%`,
                            }}
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </section>

          {/* Authors & Genres */}
          <section className="grid grid-cols-1 md:grid-cols-2 gap-8">
            <div className="bg-[#FFFFFF] border border-[#D0D0D0] p-6 sm:p-8 space-y-5">
              <p className="font-mono text-[10px] tracking-[0.16em] text-[#777777] uppercase">
                FREQUENT AUTHORS / よく読んだ著者
              </p>
              {topAuthors.list.length === 0 ? (
                <p className="text-xs text-[#777777]">著者データがありません。</p>
              ) : (
                <div className="divide-y divide-[#EFEFEB]">
                  {topAuthors.list.map((row, idx) => (
                    <div key={row.author} className="py-3 space-y-1.5">
                      <div className="flex items-baseline justify-between gap-4">
                        <span className="text-sm font-medium text-[#111111]">
                          <span className="font-mono text-[11px] text-[#777777] mr-2.5 tabular-nums">
                            {String(idx + 1).padStart(2, '0')}
                          </span>
                          {row.author}
                        </span>
                        <span className="font-mono text-xs text-[#777777] tabular-nums">
                          {row.count} 冊
                        </span>
                      </div>
                      <div className="h-1 bg-[#F5F5F2]">
                        <div
                          className="h-full bg-[#111111]"
                          style={{
                            width: `${topAuthors.max > 0 ? (row.count / topAuthors.max) * 100 : 0}%`,
                          }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="bg-[#FFFFFF] border border-[#D0D0D0] p-6 sm:p-8 space-y-5">
              <p className="font-mono text-[10px] tracking-[0.16em] text-[#777777] uppercase">
                FREQUENT GENRES / よく読んだジャンル
              </p>
              {topGenres.list.length === 0 ? (
                <p className="text-xs text-[#777777]">
                  ジャンルが設定された書籍がまだありません。書籍編集からジャンルを設定できます。
                </p>
              ) : (
                <div className="divide-y divide-[#EFEFEB]">
                  {topGenres.list.map((row, idx) => (
                    <div key={row.genre} className="py-3 space-y-1.5">
                      <div className="flex items-baseline justify-between gap-4">
                        <span className="text-sm font-medium text-[#111111]">
                          <span className="font-mono text-[11px] text-[#777777] mr-2.5 tabular-nums">
                            {String(idx + 1).padStart(2, '0')}
                          </span>
                          {row.genre}
                        </span>
                        <span className="font-mono text-xs text-[#777777] tabular-nums">
                          {row.count} 冊
                        </span>
                      </div>
                      <div className="h-1 bg-[#F5F5F2]">
                        <div
                          className="h-full bg-[#111111]"
                          style={{
                            width: `${topGenres.max > 0 ? (row.count / topGenres.max) * 100 : 0}%`,
                          }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </section>

          {/* Reading History Timeline */}
          <section className="bg-[#FFFFFF] border border-[#D0D0D0] p-6 sm:p-8 space-y-6">
            <div className="flex items-baseline justify-between border-b border-[#EFEFEB] pb-4">
              <p className="font-mono text-[10px] tracking-[0.16em] text-[#777777] uppercase">
                READING TIMELINE / 読書履歴のタイムライン
              </p>
              <span className="font-mono text-[11px] text-[#777777] tabular-nums">
                {timelineEvents.length} ENTRIES
              </span>
            </div>

            <div className="divide-y divide-[#EFEFEB]">
              {timelineEvents.map(({ book, date, type }) => (
                <button
                  key={`tl-${book.id}`}
                  type="button"
                  onClick={() => onNavigate({ page: 'DETAIL', bookId: book.id })}
                  className="w-full py-3.5 px-2 text-left grid grid-cols-1 sm:grid-cols-12 gap-2 sm:gap-4 items-baseline hover:bg-[#F5F5F2] cursor-pointer transition-colors"
                >
                  <span className="sm:col-span-2 font-mono text-xs text-[#777777] tabular-nums">
                    {date}
                  </span>
                  <span className="sm:col-span-2 font-mono text-[10px] tracking-[0.1em] text-[#111111]">
                    {type}
                  </span>
                  <span className="sm:col-span-2 font-mono text-[11px] text-[#777777] tabular-nums">
                    {book.specimenNumber}
                  </span>
                  <span className="sm:col-span-4 font-serif text-base font-medium text-[#111111]">
                    {book.title}
                  </span>
                  <span className="sm:col-span-2 text-xs text-[#777777] sm:text-right">
                    {book.author}
                  </span>
                </button>
              ))}
            </div>
          </section>
        </>
      )}

      {/* Data Backup, Export & Import */}
      <section className="border border-[#111111] bg-[#FFFFFF] p-6 sm:p-8 space-y-6">
        <div className="border-b border-[#D0D0D0] pb-4">
          <p className="font-mono text-[10px] tracking-[0.16em] text-[#777777] uppercase mb-1">
            DATA MANAGEMENT / バックアップと復元
          </p>
          <h2 className="text-lg font-bold text-[#111111]">
            アーカイブデータのエクスポート・インポート
          </h2>
        </div>

        {importError && (
          <div className="border border-[#991B1B] px-4 py-3 text-xs text-[#991B1B]">
            {importError}
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          <div className="space-y-3">
            <p className="text-xs leading-relaxed text-[#555555]">
              登録した全書籍（書影・背表紙・感情記録を含む）、書架構成、採集した言葉を1つのJSONファイルとして保存します。
            </p>
            <button
              type="button"
              onClick={exportJson}
              className="inline-flex items-center gap-2 px-5 py-2.5 text-xs font-medium tracking-[0.08em] bg-[#111111] text-[#FFFFFF] hover:bg-[#333333] cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              JSONバックアップを書き出す
            </button>
          </div>

          <div className="space-y-3">
            <p className="text-xs leading-relaxed text-[#555555]">
              書き出したJSONファイルを読み込みます。現在の書架に統合するか、完全に置き換えて復元するかを選択できます。
            </p>
            <div className="flex flex-wrap items-center gap-3">
              <div className="inline-flex border border-[#D0D0D0]">
                <button
                  type="button"
                  onClick={() => setImportMode('merge')}
                  className={`px-3 py-2 text-[11px] cursor-pointer ${
                    importMode === 'merge'
                      ? 'bg-[#111111] text-[#FFFFFF]'
                      : 'bg-[#F5F5F2] text-[#777777]'
                  }`}
                >
                  現在の書架に統合
                </button>
                <button
                  type="button"
                  onClick={() => setImportMode('replace')}
                  className={`px-3 py-2 text-[11px] cursor-pointer ${
                    importMode === 'replace'
                      ? 'bg-[#111111] text-[#FFFFFF]'
                      : 'bg-[#F5F5F2] text-[#777777]'
                  }`}
                >
                  置換して復元
                </button>
              </div>

              <input
                ref={fileInputRef}
                type="file"
                accept="application/json,.json"
                onChange={handleImportFile}
                className="hidden"
                id="archive-import-input"
              />
              <label
                htmlFor="archive-import-input"
                className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium border border-[#111111] bg-[#FFFFFF] text-[#111111] hover:bg-[#111111] hover:text-[#FFFFFF] cursor-pointer transition-colors"
              >
                <Upload className="w-3.5 h-3.5" />
                JSONファイルを選択
              </label>
            </div>
          </div>
        </div>

        {/* Reset / Sample Data Actions */}
        <div className="pt-5 border-t border-[#EFEFEB] flex flex-wrap items-center justify-between gap-4">
          <p className="text-[11px] text-[#777777]">
            データはすべてお使いのブラウザ内（LocalStorage）に自動保存されています。
          </p>
          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => setConfirmRestoreOpen(true)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs border border-[#D0D0D0] text-[#555555] hover:border-[#111111] hover:text-[#111111] cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              サンプル標本を復元
            </button>
            <button
              type="button"
              onClick={() => setConfirmClearOpen(true)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs border border-[#D0D0D0] text-[#777777] hover:border-[#991B1B] hover:text-[#991B1B] cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" />
              全データを空にする
            </button>
          </div>
        </div>
      </section>

      <ConfirmDialog
        open={confirmClearOpen}
        title="すべてのデータを初期化しますか？"
        message="登録したすべての書籍標本と採集した言葉が削除され、空の書架になります。必要であれば先にJSONバックアップを書き出してください。"
        confirmLabel="空にする"
        onConfirm={() => {
          clearAllData();
          setConfirmClearOpen(false);
        }}
        onCancel={() => setConfirmClearOpen(false)}
      />

      <ConfirmDialog
        open={confirmRestoreOpen}
        title="初期サンプル標本を復元しますか？"
        message="現在の書架データが、初期収録の5冊のサンプル標本コレクションに置き換わります。"
        confirmLabel="復元する"
        destructive={false}
        onConfirm={() => {
          restoreSampleData();
          setConfirmRestoreOpen(false);
        }}
        onCancel={() => setConfirmRestoreOpen(false)}
      />
    </div>
  );
}
