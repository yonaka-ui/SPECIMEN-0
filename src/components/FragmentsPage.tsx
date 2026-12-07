import { ChevronDown, Edit3, Plus, Search, Trash2, X } from 'lucide-react';
import { useMemo, useState } from 'react';
import { useArchive } from '../context/ArchiveContext';
import { AppRoute, ReadingFragment } from '../types/specimen';
import { ConfirmDialog } from './ConfirmDialog';

interface FragmentsPageProps {
  initialBookId?: string;
  onNavigate: (route: AppRoute) => void;
}

export function FragmentsPage({ initialBookId, onNavigate }: FragmentsPageProps) {
  const { archive, addFragment, updateFragment, deleteFragment } = useArchive();

  const [filterBookId, setFilterBookId] = useState<string>(initialBookId ?? 'ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [showForm, setShowForm] = useState(false);

  // Add / Edit state
  const [editingFragId, setEditingFragId] = useState<string | null>(null);
  const [bookId, setBookId] = useState<string>(
    initialBookId ?? archive.books[0]?.id ?? ''
  );
  const [quote, setQuote] = useState('');
  const [page, setPage] = useState('');
  const [recordedAt, setRecordedAt] = useState(() => new Date().toISOString().slice(0, 10));
  const [memo, setMemo] = useState('');
  const [fragToDelete, setFragToDelete] = useState<ReadingFragment | null>(null);

  const bookMap = useMemo(() => {
    const map = new Map(archive.books.map((b) => [b.id, b]));
    return map;
  }, [archive.books]);

  const filteredFragments = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return archive.fragments
      .filter((frag) => {
        if (filterBookId !== 'ALL' && frag.bookId !== filterBookId) return false;
        if (q) {
          const book = bookMap.get(frag.bookId);
          const hay = `${frag.quote} ${frag.memo ?? ''} ${book?.title ?? ''} ${book?.author ?? ''}`.toLowerCase();
          if (!hay.includes(q)) return false;
        }
        return true;
      })
      .sort((a, b) => b.recordedAt.localeCompare(a.recordedAt) || b.createdAt.localeCompare(a.createdAt));
  }, [archive.fragments, filterBookId, searchQuery, bookMap]);

  const openNewForm = () => {
    setEditingFragId(null);
    setBookId(filterBookId !== 'ALL' ? filterBookId : archive.books[0]?.id ?? '');
    setQuote('');
    setPage('');
    setRecordedAt(new Date().toISOString().slice(0, 10));
    setMemo('');
    setShowForm(true);
  };

  const openEditForm = (frag: ReadingFragment) => {
    setEditingFragId(frag.id);
    setBookId(frag.bookId);
    setQuote(frag.quote);
    setPage(frag.page ?? '');
    setRecordedAt(frag.recordedAt);
    setMemo(frag.memo ?? '');
    setShowForm(true);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!quote.trim() || !bookId) return;

    if (editingFragId) {
      updateFragment(editingFragId, {
        bookId,
        quote: quote.trim(),
        page: page.trim() || undefined,
        recordedAt,
        memo: memo.trim() || undefined,
      });
    } else {
      addFragment({
        bookId,
        quote,
        page,
        recordedAt,
        memo,
      });
    }

    setShowForm(false);
    setEditingFragId(null);
    setQuote('');
    setPage('');
    setMemo('');
  };

  return (
    <div className="max-w-[1200px] mx-auto px-5 sm:px-8 lg:px-12 py-10 sm:py-14 space-y-12">
      {/* Masthead */}
      <section className="border-b border-[#111111] pb-8 flex flex-col md:flex-row md:items-end justify-between gap-6">
        <div>
          <p className="font-mono text-[11px] tracking-[0.2em] text-[#777777] uppercase mb-3">
            COLLECTED EXCERPTS / 言葉の採集
          </p>
          <h1 className="text-4xl sm:text-6xl font-bold tracking-[-0.04em] leading-none text-[#111111]">
            READING
            <br />
            FRAGMENTS
          </h1>
        </div>

        <div className="flex flex-col sm:items-end gap-3">
          <p className="font-mono text-xs text-[#777777] tabular-nums">
            {String(archive.fragments.length).padStart(2, '0')} FRAGMENTS ARCHIVED
          </p>
          <button
            type="button"
            disabled={archive.books.length === 0}
            onClick={openNewForm}
            className="inline-flex items-center gap-2 px-5 py-2.5 text-xs font-medium tracking-[0.1em] bg-[#111111] text-[#FFFFFF] hover:bg-[#333333] disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed"
          >
            <Plus className="w-3.5 h-3.5" />
            言葉を採集する
          </button>
        </div>
      </section>

      {/* Fragment Registration / Edit Form */}
      {showForm && (
        <form
          onSubmit={handleSubmit}
          className="bg-[#FFFFFF] border border-[#111111] p-6 sm:p-8 space-y-5"
        >
          <div className="flex items-center justify-between pb-3 border-b border-[#D0D0D0]">
            <h2 className="font-mono text-xs tracking-[0.14em] uppercase text-[#111111]">
              {editingFragId ? 'EDIT FRAGMENT / 採集記録を編集' : 'NEW FRAGMENT / 新しい言葉を採集'}
            </h2>
            <button
              type="button"
              onClick={() => setShowForm(false)}
              className="text-[#777777] hover:text-[#111111] cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div>
            <label className="block font-mono text-[10px] tracking-[0.14em] text-[#777777] uppercase mb-1.5">
              QUOTE / 引用した文章 *
            </label>
            <textarea
              required
              rows={4}
              value={quote}
              onChange={(e) => setQuote(e.target.value)}
              placeholder="書籍から抜き出した文章を入力してください。"
              className="w-full px-4 py-3 text-base font-serif leading-relaxed border border-[#D0D0D0] bg-[#F5F5F2] focus:border-[#111111] focus:bg-[#FFFFFF] outline-none"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="sm:col-span-1">
              <label className="block font-mono text-[10px] tracking-[0.14em] text-[#777777] uppercase mb-1.5">
                SOURCE SPECIMEN / 出典書籍 *
              </label>
              <div className="relative">
                <select
                  required
                  value={bookId}
                  onChange={(e) => setBookId(e.target.value)}
                  className="w-full appearance-none pl-3.5 pr-10 py-2.5 text-xs border border-[#D0D0D0] bg-[#F5F5F2] focus:border-[#111111] outline-none cursor-pointer"
                >
                  {archive.books.map((b) => (
                    <option key={b.id} value={b.id}>
                      {b.specimenNumber} — {b.title}
                    </option>
                  ))}
                </select>
                <ChevronDown className="w-3.5 h-3.5 text-[#111111] pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2" />
              </div>
            </div>

            <div>
              <label className="block font-mono text-[10px] tracking-[0.14em] text-[#777777] uppercase mb-1.5">
                PAGE / ページ番号
              </label>
              <input
                type="text"
                value={page}
                onChange={(e) => setPage(e.target.value)}
                placeholder="例：p.142"
                className="w-full px-3 py-2.5 text-xs font-mono border border-[#D0D0D0] bg-[#F5F5F2] focus:border-[#111111] outline-none"
              />
            </div>

            <div>
              <label className="block font-mono text-[10px] tracking-[0.14em] text-[#777777] uppercase mb-1.5">
                DATE / 登録日
              </label>
              <input
                type="date"
                value={recordedAt}
                onChange={(e) => setRecordedAt(e.target.value)}
                className="w-full px-3 py-2.5 text-xs font-mono border border-[#D0D0D0] bg-[#F5F5F2] focus:border-[#111111] outline-none"
              />
            </div>
          </div>

          <div>
            <label className="block font-mono text-[10px] tracking-[0.14em] text-[#777777] uppercase mb-1.5">
              MEMO / 自由メモ
            </label>
            <input
              type="text"
              value={memo}
              onChange={(e) => setMemo(e.target.value)}
              placeholder="注釈や連想したことなど"
              className="w-full px-3.5 py-2.5 text-sm border border-[#D0D0D0] bg-[#F5F5F2] focus:border-[#111111] focus:bg-[#FFFFFF] outline-none"
            />
          </div>

          <div className="flex justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={() => setShowForm(false)}
              className="px-4 py-2 text-xs border border-[#D0D0D0] bg-[#FFFFFF] cursor-pointer"
            >
              キャンセル
            </button>
            <button
              type="submit"
              className="px-6 py-2 text-xs font-medium bg-[#111111] text-[#FFFFFF] cursor-pointer"
            >
              {editingFragId ? '更新する' : '採集を保存する'}
            </button>
          </div>
        </form>
      )}

      {/* Search & Book Filter Bar */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 pb-4 border-b border-[#D0D0D0]">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-[#777777] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="引用文・メモ・書名で検索"
            className="w-full pl-9 pr-4 py-2 text-xs bg-[#FFFFFF] border border-[#D0D0D0] focus:border-[#111111] outline-none"
          />
        </div>

        <div className="relative max-w-xs w-full sm:w-auto">
          <select
            value={filterBookId}
            onChange={(e) => setFilterBookId(e.target.value)}
            className="w-full appearance-none pl-3.5 pr-10 py-2 text-xs bg-[#FFFFFF] border border-[#D0D0D0] focus:border-[#111111] outline-none cursor-pointer"
          >
            <option value="ALL">すべての書籍（{archive.fragments.length}）</option>
            {archive.books.map((b) => (
              <option key={b.id} value={b.id}>
                {b.specimenNumber} — {b.title}
              </option>
            ))}
          </select>
          <ChevronDown className="w-3.5 h-3.5 text-[#111111] pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2" />
        </div>
      </div>

      {/* Fragments Editorial Exhibition List */}
      {archive.books.length === 0 ? (
        <div className="border border-[#D0D0D0] bg-[#FFFFFF] p-16 text-center">
          <p className="text-sm text-[#777777] mb-5">
            言葉を採集するには、先に出典となる書籍標本を登録してください。
          </p>
          <button
            type="button"
            onClick={() => onNavigate({ page: 'ADD' })}
            className="px-5 py-2.5 text-xs font-medium bg-[#111111] text-[#FFFFFF] cursor-pointer"
          >
            本を登録する
          </button>
        </div>
      ) : filteredFragments.length === 0 ? (
        <div className="border border-[#D0D0D0] bg-[#FFFFFF] p-16 text-center">
          <p className="font-mono text-xs tracking-[0.14em] text-[#777777] uppercase mb-2">
            NO FRAGMENTS FOUND
          </p>
          <p className="text-sm text-[#777777]">
            該当する採集記録がありません。
          </p>
        </div>
      ) : (
        <div className="space-y-8">
          {filteredFragments.map((frag) => {
            const sourceBook = bookMap.get(frag.bookId);

            return (
              <article
                key={frag.id}
                className="bg-[#FFFFFF] border border-[#D0D0D0] p-7 sm:p-10 lg:p-12 space-y-6"
              >
                <blockquote className="font-serif text-2xl sm:text-[28px] leading-[1.7] text-[#111111] max-w-3xl">
                  「{frag.quote}」
                </blockquote>

                {frag.memo && (
                  <p className="text-xs leading-relaxed text-[#555555] max-w-2xl">
                    {frag.memo}
                  </p>
                )}

                <div className="pt-5 border-t border-[#EFEFEB] flex flex-wrap items-center justify-between gap-4">
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[#777777]">
                    {sourceBook ? (
                      <button
                        type="button"
                        onClick={() => onNavigate({ page: 'DETAIL', bookId: sourceBook.id })}
                        className="inline-flex items-center gap-2 text-[#111111] hover:underline underline-offset-4 cursor-pointer text-left"
                      >
                        <span
                          className="w-2.5 h-2.5 border border-[#111111]/20 shrink-0"
                          style={{ backgroundColor: sourceBook.spineColor }}
                        />
                        <span className="font-mono text-[11px] text-[#777777] tabular-nums">
                          {sourceBook.specimenNumber}
                        </span>
                        <span className="font-medium">{sourceBook.title}</span>
                        <span className="text-[#777777]">— {sourceBook.author}</span>
                      </button>
                    ) : (
                      <span>出典不明</span>
                    )}
                    {frag.page && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className="font-mono text-[11px]">{frag.page}</span>
                      </>
                    )}
                    <span aria-hidden="true">·</span>
                    <span className="font-mono text-[11px] tabular-nums">{frag.recordedAt}</span>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => openEditForm(frag)}
                      aria-label="採集記録を編集"
                      className="p-1.5 text-[#777777] hover:text-[#111111] cursor-pointer"
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setFragToDelete(frag)}
                      aria-label="採集記録を削除"
                      className="p-1.5 text-[#777777] hover:text-[#991B1B] cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      <ConfirmDialog
        open={Boolean(fragToDelete)}
        title="採集した文章を削除しますか？"
        message="この引用フレーズとメモをアーカイブから削除します。出典の書籍データはそのまま残ります。"
        confirmLabel="削除する"
        onConfirm={() => {
          if (fragToDelete) deleteFragment(fragToDelete.id);
          setFragToDelete(null);
        }}
        onCancel={() => setFragToDelete(null)}
      />
    </div>
  );
}
