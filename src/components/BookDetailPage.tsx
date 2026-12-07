import { ArrowLeft, Edit3, Plus, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { useArchive } from '../context/ArchiveContext';
import { AppRoute, STATUS_LABELS } from '../types/specimen';
import { ConfirmDialog } from './ConfirmDialog';
import { CoverArtwork } from './CoverArtwork';
import { SpineVisual } from './SpineVisual';

interface BookDetailPageProps {
  bookId: string;
  onNavigate: (route: AppRoute) => void;
}

export function BookDetailPage({ bookId, onNavigate }: BookDetailPageProps) {
  const { archive, spineImageUrls, deleteBook, addFragment } = useArchive();
  const book = archive.books.find((b) => b.id === bookId);

  const [confirmDeleteOpen, setConfirmDeleteOpen] = useState(false);
  const [showAddFrag, setShowAddFrag] = useState(false);
  const [fragQuote, setFragQuote] = useState('');
  const [fragPage, setFragPage] = useState('');
  const [fragDate, setFragDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [fragMemo, setFragMemo] = useState('');

  if (!book) {
    return (
      <div className="max-w-[1140px] mx-auto px-5 sm:px-8 py-20 text-center">
        <p className="font-mono text-xs tracking-[0.16em] text-[#777777] uppercase mb-3">
          SPECIMEN NOT FOUND
        </p>
        <h1 className="font-serif text-2xl text-[#111111] mb-6">
          指定された書籍標本が見つかりませんでした。
        </h1>
        <button
          type="button"
          onClick={() => onNavigate({ page: 'HOME' })}
          className="px-6 py-2.5 text-xs font-medium bg-[#111111] text-[#FFFFFF] cursor-pointer"
        >
          COLLECTIONへ戻る
        </button>
      </div>
    );
  }

  const shelf = archive.shelves.find((s) => s.id === book.shelfId);
  const bookFragments = archive.fragments
    .filter((f) => f.bookId === book.id)
    .sort((a, b) => b.recordedAt.localeCompare(a.recordedAt));

  const tempPercent = Math.max(0, Math.min(100, ((book.afterTemperature + 10) / 55) * 100));

  const handleSaveFragment = (e: React.FormEvent) => {
    e.preventDefault();
    if (!fragQuote.trim()) return;
    addFragment({
      bookId: book.id,
      quote: fragQuote,
      page: fragPage,
      recordedAt: fragDate,
      memo: fragMemo,
    });
    setFragQuote('');
    setFragPage('');
    setFragMemo('');
    setShowAddFrag(false);
  };

  return (
    <div className="max-w-[1280px] mx-auto px-5 sm:px-8 lg:px-12 py-10 sm:py-14 space-y-14">
      {/* Top Action Bar */}
      <div className="flex flex-wrap items-center justify-between gap-4 pb-5 border-b border-[#111111]">
        <button
          type="button"
          onClick={() => onNavigate({ page: 'HOME' })}
          className="inline-flex items-center gap-2 font-mono text-xs tracking-[0.12em] text-[#777777] hover:text-[#111111] cursor-pointer"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          BACK TO COLLECTION
        </button>

        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => onNavigate({ page: 'EDIT', bookId: book.id })}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium border border-[#111111] bg-[#FFFFFF] text-[#111111] hover:bg-[#111111] hover:text-[#FFFFFF] cursor-pointer transition-colors"
          >
            <Edit3 className="w-3.5 h-3.5" />
            編集
          </button>
          <button
            type="button"
            onClick={() => setConfirmDeleteOpen(true)}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium border border-[#D0D0D0] bg-[#FFFFFF] text-[#777777] hover:border-[#991B1B] hover:text-[#991B1B] cursor-pointer transition-colors"
          >
            <Trash2 className="w-3.5 h-3.5" />
            削除
          </button>
        </div>
      </div>

      {/* Main Museum Specimen Sheet */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-start">
        {/* Left Column: Framed Artwork + Spine Specimen */}
        <div className="lg:col-span-4 space-y-8">
          <div className="bg-[#FFFFFF] border border-[#D0D0D0] p-5 sm:p-6">
            <CoverArtwork book={book} />
            <p className="mt-3 font-mono text-[10px] tracking-[0.12em] text-[#777777] text-center">
              FIG. {String(book.specimenSeq).padStart(3, '0')} — ARCHIVAL PLATE
            </p>
          </div>

          {/* Physical Spine Specimen Card */}
          <div className="bg-[#FFFFFF] border border-[#D0D0D0] p-6">
            <div className="flex items-center justify-between mb-4">
              <span className="font-mono text-[10px] tracking-[0.14em] text-[#777777] uppercase">
                SPINE REPLICA
              </span>
              <span className="font-mono text-[10px] text-[#777777] uppercase">
                {book.spineBackgroundMode === 'image' && book.spineImageId
                  ? 'IMAGE'
                  : book.spineColor}
              </span>
            </div>

            <div className="flex items-end justify-center border-b border-[#111111] pt-2 pb-0.5 min-h-[240px]">
              <SpineVisual
                book={book}
                spineImageUrl={book.spineImageId ? spineImageUrls[book.spineImageId] : undefined}
                scale={0.75}
              />
            </div>

            {shelf && (
              <p className="font-mono text-[10px] text-[#777777] mt-3 truncate">
                SHELF: {shelf.name}
              </p>
            )}
          </div>
        </div>

        {/* Right Column: Accession Details & Sensory Specimen */}
        <div className="lg:col-span-8 space-y-12">
          {/* Header Block */}
          <header className="space-y-4 border-b border-[#D0D0D0] pb-8">
            <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
              <span className="font-mono text-xs tracking-[0.16em] text-[#111111] font-medium tabular-nums">
                {book.specimenNumber}
              </span>
              <span className="text-[#D0D0D0]">/</span>
              <span className="font-mono text-xs tracking-[0.12em] text-[#777777]">
                {STATUS_LABELS[book.status].en}（{STATUS_LABELS[book.status].ja}）
              </span>
            </div>

            <h1 className="font-serif text-3xl sm:text-5xl font-medium leading-tight text-[#111111]">
              {book.title}
            </h1>

            <p className="text-lg text-[#444444]">
              {book.author}
            </p>
          </header>

          {/* Accession Metadata Grid */}
          <section>
            <h2 className="font-mono text-[11px] tracking-[0.16em] text-[#777777] uppercase mb-4">
              CATALOG DATA / 書誌・読書データ
            </h2>
            <dl className="grid grid-cols-1 sm:grid-cols-2 border-t border-[#D0D0D0]">
              {[
                { label: 'PUBLISHER / 出版社', value: book.publisher || '—' },
                { label: 'YEAR / 出版年', value: book.publishedYear || '—' },
                { label: 'GENRE / ジャンル', value: book.genre || '—' },
                { label: 'ISBN', value: book.isbn || '—' },
                { label: 'STARTED / 開始日', value: book.startedAt || '—' },
                { label: 'COMPLETED / 読了日', value: book.completedAt || '—' },
                { label: 'LOCATION / 読書場所', value: book.readingLocation || '—' },
                { label: 'DURATION / 読書時間', value: book.readingDuration || '—' },
              ].map((item) => (
                <div
                  key={item.label}
                  className="py-3.5 px-1 border-b border-[#D0D0D0] flex items-baseline justify-between gap-4 sm:odd:pr-6 sm:even:pl-6"
                >
                  <dt className="font-mono text-[10px] tracking-[0.12em] text-[#777777] shrink-0">
                    {item.label}
                  </dt>
                  <dd className="text-sm text-[#111111] text-right font-mono tabular-nums">
                    {item.value}
                  </dd>
                </div>
              ))}
              {book.rating && (
                <div className="py-3.5 px-1 border-b border-[#D0D0D0] sm:col-span-2 flex items-center justify-between">
                  <dt className="font-mono text-[10px] tracking-[0.12em] text-[#777777]">
                    RATING / 評価
                  </dt>
                  <dd className="flex items-center gap-1.5 font-mono text-xs text-[#111111]">
                    {[1, 2, 3, 4, 5].map((n) => (
                      <span
                        key={n}
                        className={`w-3 h-3 border border-[#111111] ${
                          n <= book.rating! ? 'bg-[#111111]' : 'bg-transparent'
                        }`}
                      />
                    ))}
                    <span className="ml-2 tabular-nums">{book.rating} / 5</span>
                  </dd>
                </div>
              )}
            </dl>
          </section>

          {/* Sensory & Emotional Specimen Section */}
          <section className="bg-[#FFFFFF] border border-[#D0D0D0] p-6 sm:p-8 space-y-8">
            <div className="flex items-center justify-between border-b border-[#EFEFEB] pb-4">
              <h2 className="font-mono text-[11px] tracking-[0.16em] text-[#777777] uppercase">
                SENSORY & EMOTIONAL RECORD / 読後の感覚標本
              </h2>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-8">
              {/* After-reading Color */}
              <div className="flex items-center gap-5">
                <div
                  className="w-16 h-16 shrink-0 border border-[#111111]/20"
                  style={{ backgroundColor: book.afterColor }}
                />
                <div>
                  <p className="font-mono text-[10px] tracking-[0.14em] text-[#777777] uppercase mb-1">
                    AFTER-READING COLOR / 読後の色
                  </p>
                  <p className="font-mono text-base font-medium text-[#111111] uppercase">
                    {book.afterColor}
                  </p>
                </div>
              </div>

              {/* After-reading Temperature */}
              <div>
                <div className="flex items-baseline justify-between mb-2">
                  <p className="font-mono text-[10px] tracking-[0.14em] text-[#777777] uppercase">
                    TEMPERATURE / 読後の温度
                  </p>
                  <p className="font-mono text-xl font-bold text-[#111111] tabular-nums">
                    {book.afterTemperature.toFixed(1)}°C
                  </p>
                </div>
                <div className="relative h-2 bg-[#F5F5F2] border border-[#D0D0D0]">
                  <div
                    className="absolute top-0 bottom-0 left-0 bg-[#111111]"
                    style={{ width: `${tempPercent}%` }}
                  />
                </div>
                <div className="flex justify-between font-mono text-[9px] text-[#777777] mt-1.5 tabular-nums">
                  <span>-10.0°C</span>
                  <span>+17.5°C</span>
                  <span>+45.0°C</span>
                </div>
              </div>
            </div>

            {/* Emotions (Zero-Pill unboxed typography) */}
            <div>
              <p className="font-mono text-[10px] tracking-[0.14em] text-[#777777] uppercase mb-2">
                EMOTIONS / 読後の感情
              </p>
              {book.emotions.length > 0 ? (
                <p className="text-sm text-[#111111] leading-relaxed">
                  {book.emotions.map((tag, idx) => (
                    <span key={tag}>
                      <span className="font-medium">#{tag}</span>
                      {idx < book.emotions.length - 1 && (
                        <span className="mx-3 text-[#D0D0D0]" aria-hidden="true">
                          /
                        </span>
                      )}
                    </span>
                  ))}
                </p>
              ) : (
                <p className="text-xs text-[#999999]">記録なし</p>
              )}
            </div>

            {/* Afterimage */}
            {book.afterimage && (
              <div className="pt-4 border-t border-[#EFEFEB]">
                <p className="font-mono text-[10px] tracking-[0.14em] text-[#777777] uppercase mb-2">
                  AFTERIMAGE / 読後に残ったイメージ
                </p>
                <p className="font-serif text-xl text-[#111111] leading-relaxed">
                  {book.afterimage}
                </p>
              </div>
            )}

            {/* Impression */}
            {book.impression && (
              <div className="pt-4 border-t border-[#EFEFEB]">
                <p className="font-mono text-[10px] tracking-[0.14em] text-[#777777] uppercase mb-2">
                  IMPRESSION / 感想
                </p>
                <p className="text-[15px] leading-[1.85] text-[#222222] max-w-prose whitespace-pre-wrap">
                  {book.impression}
                </p>
              </div>
            )}

            {/* Archive Memo */}
            {book.notes && (
              <div className="pt-4 border-t border-[#EFEFEB]">
                <p className="font-mono text-[10px] tracking-[0.14em] text-[#777777] uppercase mb-1.5">
                  NOTES / 覚書
                </p>
                <p className="text-xs leading-relaxed text-[#777777]">{book.notes}</p>
              </div>
            )}
          </section>

          {/* Collected Fragments Linked to this Book */}
          <section className="space-y-6 pt-4 border-t border-[#111111]">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <p className="font-mono text-[10px] tracking-[0.16em] text-[#777777] uppercase mb-1">
                  COLLECTED FRAGMENTS / 採集した文章
                </p>
                <h2 className="text-lg font-bold text-[#111111]">
                  この標本から採集した言葉（{bookFragments.length}）
                </h2>
              </div>

              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => setShowAddFrag((prev) => !prev)}
                  className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium bg-[#111111] text-[#FFFFFF] hover:bg-[#333333] cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  言葉を採集する
                </button>
                {bookFragments.length > 0 && (
                  <button
                    type="button"
                    onClick={() => onNavigate({ page: 'FRAGMENTS', filterBookId: book.id })}
                    className="text-xs text-[#777777] hover:text-[#111111] underline cursor-pointer"
                  >
                    FRAGMENTS一覧で見る
                  </button>
                )}
              </div>
            </div>

            {showAddFrag && (
              <form
                onSubmit={handleSaveFragment}
                className="bg-[#FFFFFF] border border-[#111111] p-6 space-y-4"
              >
                <div>
                  <label className="block font-mono text-[10px] tracking-[0.14em] text-[#777777] uppercase mb-1.5">
                    QUOTE / 引用した文章 *
                  </label>
                  <textarea
                    required
                    rows={3}
                    value={fragQuote}
                    onChange={(e) => setFragQuote(e.target.value)}
                    placeholder="心に残った一節をそのまま書き留めてください。"
                    className="w-full px-3.5 py-2.5 text-sm font-serif border border-[#D0D0D0] bg-[#F5F5F2] focus:border-[#111111] focus:bg-[#FFFFFF] outline-none"
                  />
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block font-mono text-[10px] tracking-[0.14em] text-[#777777] uppercase mb-1.5">
                      PAGE / ページ番号
                    </label>
                    <input
                      type="text"
                      value={fragPage}
                      onChange={(e) => setFragPage(e.target.value)}
                      placeholder="例：p.142"
                      className="w-full px-3 py-2 text-xs font-mono border border-[#D0D0D0] bg-[#F5F5F2] outline-none"
                    />
                  </div>
                  <div>
                    <label className="block font-mono text-[10px] tracking-[0.14em] text-[#777777] uppercase mb-1.5">
                      DATE / 採集日
                    </label>
                    <input
                      type="date"
                      value={fragDate}
                      onChange={(e) => setFragDate(e.target.value)}
                      className="w-full px-3 py-2 text-xs font-mono border border-[#D0D0D0] bg-[#F5F5F2] outline-none"
                    />
                  </div>
                </div>
                <div>
                  <label className="block font-mono text-[10px] tracking-[0.14em] text-[#777777] uppercase mb-1.5">
                    MEMO / 自由メモ
                  </label>
                  <input
                    type="text"
                    value={fragMemo}
                    onChange={(e) => setFragMemo(e.target.value)}
                    placeholder="この言葉に惹かれた理由や状況など"
                    className="w-full px-3 py-2 text-xs border border-[#D0D0D0] bg-[#F5F5F2] outline-none"
                  />
                </div>
                <div className="flex justify-end gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => setShowAddFrag(false)}
                    className="px-4 py-2 text-xs border border-[#D0D0D0] cursor-pointer"
                  >
                    閉じる
                  </button>
                  <button
                    type="submit"
                    className="px-5 py-2 text-xs font-medium bg-[#111111] text-[#FFFFFF] cursor-pointer"
                  >
                    採集を記録
                  </button>
                </div>
              </form>
            )}

            {bookFragments.length === 0 ? (
              <div className="border border-[#D0D0D0] bg-[#FFFFFF] px-6 py-10 text-center">
                <p className="text-xs text-[#777777]">
                  この書籍から採集された文章はまだありません。「言葉を採集する」から記録できます。
                </p>
              </div>
            ) : (
              <div className="space-y-4">
                {bookFragments.map((frag) => (
                  <article
                    key={frag.id}
                    className="bg-[#FFFFFF] border border-[#D0D0D0] p-6 sm:p-8 space-y-4"
                  >
                    <blockquote className="font-serif text-xl sm:text-2xl leading-[1.75] text-[#111111]">
                      「{frag.quote}」
                    </blockquote>
                    <div className="pt-3 border-t border-[#EFEFEB] flex flex-wrap items-center justify-between gap-2 text-xs text-[#777777]">
                      <div className="font-mono text-[11px] tabular-nums">
                        {frag.page ? `${frag.page} · ` : ''}
                        {frag.recordedAt}
                      </div>
                      {frag.memo && <p className="text-xs text-[#555555]">{frag.memo}</p>}
                    </div>
                  </article>
                ))}
              </div>
            )}
          </section>
        </div>
      </div>

      <ConfirmDialog
        open={confirmDeleteOpen}
        title={`${book.specimenNumber} を削除しますか？`}
        message={`『${book.title}』の標本記録および紐づけられた言葉の採集データを完全に削除します。一度付与された標本番号は他の書籍に再利用されません。`}
        confirmLabel="標本を削除する"
        onConfirm={() => {
          deleteBook(book.id);
          setConfirmDeleteOpen(false);
          onNavigate({ page: 'HOME' });
        }}
        onCancel={() => setConfirmDeleteOpen(false)}
      />
    </div>
  );
}
