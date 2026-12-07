import { ChevronDown, Search, X } from 'lucide-react';
import { useMemo, useState } from 'react';
import { useArchive } from '../context/ArchiveContext';
import { AppRoute, ReadingStatus, SortOption, STATUS_LABELS, ViewMode } from '../types/specimen';
import { GalleryView } from './GalleryView';
import { IndexView } from './IndexView';
import { ShelfView } from './ShelfView';

interface HomePageProps {
  onNavigate: (route: AppRoute) => void;
}

export function HomePage({ onNavigate }: HomePageProps) {
  const { archive, viewMode, setViewMode } = useArchive();

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedShelfId, setSelectedShelfId] = useState<'ALL' | string>('ALL');
  const [statusFilter, setStatusFilter] = useState<'ALL' | ReadingStatus>('ALL');
  const [tagFilter, setTagFilter] = useState<string>('ALL');
  const [sortOption, setSortOption] = useState<SortOption>('custom_order');

  const sortedShelves = useMemo(
    () => [...archive.shelves].sort((a, b) => a.order - b.order),
    [archive.shelves]
  );

  const activeShelfId =
    selectedShelfId === 'ALL' || sortedShelves.some((s) => s.id === selectedShelfId)
      ? selectedShelfId
      : 'ALL';

  const shelfCounts = useMemo(() => {
    const map = new Map<string, number>();
    archive.books.forEach((b) => {
      map.set(b.shelfId, (map.get(b.shelfId) ?? 0) + 1);
    });
    return map;
  }, [archive.books]);

  const formatCollectionLabel = (name: string) =>
    name.replace(/^SHELF\s+[IVX0-9]+\s*[—-]\s*/i, '');

  // Collection KPI counts
  const metrics = useMemo(() => {
    const total = archive.books.length;
    const completed = archive.books.filter((b) => b.status === 'COMPLETED').length;
    const reading = archive.books.filter((b) => b.status === 'READING').length;
    const unread = archive.books.filter((b) => b.status === 'WANT_TO_READ').length;
    return { total, completed, reading, unread };
  }, [archive.books]);

  // Unique emotion tags across all books
  const allTags = useMemo(() => {
    const set = new Set<string>();
    archive.books.forEach((b) => b.emotions.forEach((t) => set.add(t)));
    return Array.from(set).sort((a, b) => a.localeCompare(b, 'ja'));
  }, [archive.books]);

  // Filtered and sorted books (shared across SHELF / GALLERY / INDEX)
  const filteredBooks = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();

    const matched = archive.books.filter((book) => {
      if (activeShelfId !== 'ALL' && book.shelfId !== activeShelfId) return false;
      if (statusFilter !== 'ALL' && book.status !== statusFilter) return false;
      if (tagFilter !== 'ALL' && !book.emotions.includes(tagFilter)) return false;

      if (q) {
        const hay = `${book.title} ${book.author} ${book.specimenNumber} ${String(book.specimenSeq).padStart(3, '0')}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    return [...matched].sort((a, b) => {
      switch (sortOption) {
        case 'specimen_asc':
          return a.specimenSeq - b.specimenSeq;
        case 'specimen_desc':
          return b.specimenSeq - a.specimenSeq;
        case 'completed_desc': {
          const da = a.completedAt || '';
          const db = b.completedAt || '';
          if (da !== db) return db.localeCompare(da);
          return b.specimenSeq - a.specimenSeq;
        }
        case 'added_desc':
          return b.createdAt.localeCompare(a.createdAt);
        case 'title_asc':
          return a.title.localeCompare(b.title, 'ja');
        case 'custom_order':
        default:
          return a.orderIndex - b.orderIndex || a.specimenSeq - b.specimenSeq;
      }
    });
  }, [archive.books, activeShelfId, searchQuery, statusFilter, tagFilter, sortOption]);

  const hasNarrowTextOrAttrFilters =
    searchQuery.trim() !== '' || statusFilter !== 'ALL' || tagFilter !== 'ALL';
  const hasActiveFilters = hasNarrowTextOrAttrFilters || activeShelfId !== 'ALL';

  const resetFilters = () => {
    setSearchQuery('');
    setSelectedShelfId('ALL');
    setStatusFilter('ALL');
    setTagFilter('ALL');
  };

  return (
    <div className="max-w-[1440px] mx-auto px-5 sm:px-8 lg:px-12 py-10 sm:py-14 space-y-12">
      {/* Main Editorial Visual Masthead */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-end border-b border-[#111111] pb-10">
        <div className="lg:col-span-8">
          <p className="font-mono text-[11px] tracking-[0.2em] text-[#777777] uppercase mb-4">
            PERSONAL BOOK ARCHIVE / 読書標本室
          </p>
          <h1 className="text-[clamp(2.75rem,7vw,5.75rem)] font-bold leading-[0.92] tracking-[-0.04em] text-[#111111]">
            READING
            <br />
            COLLECTION
          </h1>
          <p className="mt-5 font-mono text-xs tracking-[0.18em] text-[#777777] uppercase">
            BOOKS, WORDS AND AFTERIMAGES.
          </p>
        </div>

        <div className="lg:col-span-4 lg:text-right">
          <p className="text-sm leading-relaxed text-[#444444] max-w-sm lg:ml-auto">
            本を読むことは、何かを採集すること。読んだ一冊、心に残った言葉、読後の温度と余韻を標本として保存する個人の書架。
          </p>
        </div>
      </section>

      {/* Collection Metrics Strip */}
      <section aria-label="Collection Summary" className="grid grid-cols-2 lg:grid-cols-4 border border-[#D0D0D0] bg-[#FFFFFF] divide-y lg:divide-y-0 divide-x-0 sm:divide-x divide-[#D0D0D0]">
        <div className="p-6 sm:p-7 border-r sm:border-r-0 border-[#D0D0D0]">
          <p className="font-mono text-[10px] tracking-[0.16em] text-[#777777] uppercase mb-3">
            TOTAL SPECIMENS
          </p>
          <p className="text-4xl sm:text-5xl font-bold tracking-[-0.03em] tabular-nums text-[#111111]">
            {String(metrics.total).padStart(2, '0')}
          </p>
        </div>
        <div className="p-6 sm:p-7">
          <p className="font-mono text-[10px] tracking-[0.16em] text-[#777777] uppercase mb-3">
            COMPLETED
          </p>
          <p className="text-4xl sm:text-5xl font-bold tracking-[-0.03em] tabular-nums text-[#111111]">
            {String(metrics.completed).padStart(2, '0')}
          </p>
        </div>
        <div className="p-6 sm:p-7 border-r sm:border-r-0 border-[#D0D0D0]">
          <p className="font-mono text-[10px] tracking-[0.16em] text-[#777777] uppercase mb-3">
            READING
          </p>
          <p className="text-4xl sm:text-5xl font-bold tracking-[-0.03em] tabular-nums text-[#111111]">
            {String(metrics.reading).padStart(2, '0')}
          </p>
        </div>
        <div className="p-6 sm:p-7">
          <p className="font-mono text-[10px] tracking-[0.16em] text-[#777777] uppercase mb-3">
            UNREAD
          </p>
          <p className="text-4xl sm:text-5xl font-bold tracking-[-0.03em] tabular-nums text-[#111111]">
            {String(metrics.unread).padStart(2, '0')}
          </p>
        </div>
      </section>

      {/* Collection Shelf Switcher + Search, Filter, Sort & View Mode Switcher */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-center gap-1.5 pb-4 border-b border-[#D0D0D0]">
          <span className="font-mono text-[10px] tracking-[0.14em] text-[#777777] uppercase mr-2">
            COLLECTIONS
          </span>
          <button
            type="button"
            onClick={() => setSelectedShelfId('ALL')}
            className={`px-3 py-1.5 text-xs border cursor-pointer transition-colors whitespace-nowrap shrink-0 inline-flex items-center gap-2 ${
              activeShelfId === 'ALL'
                ? 'bg-[#111111] text-[#FFFFFF] border-[#111111]'
                : 'bg-[#FFFFFF] text-[#444444] border-[#D0D0D0] hover:border-[#111111] hover:text-[#111111]'
            }`}
          >
            <span>すべてのコレクション</span>
            <span className="font-mono text-[10px] tabular-nums opacity-75">
              {archive.books.length}
            </span>
          </button>
          {sortedShelves.map((shelf) => {
            const active = activeShelfId === shelf.id;
            const count = shelfCounts.get(shelf.id) ?? 0;
            return (
              <button
                key={shelf.id}
                type="button"
                onClick={() => setSelectedShelfId(shelf.id)}
                className={`px-3 py-1.5 text-xs border cursor-pointer transition-colors whitespace-nowrap shrink-0 inline-flex items-center gap-2 ${
                  active
                    ? 'bg-[#111111] text-[#FFFFFF] border-[#111111]'
                    : 'bg-[#FFFFFF] text-[#444444] border-[#D0D0D0] hover:border-[#111111] hover:text-[#111111]'
                }`}
              >
                <span>[{formatCollectionLabel(shelf.name)}]</span>
                <span className="font-mono text-[10px] tabular-nums opacity-75">
                  {count}
                </span>
              </button>
            );
          })}
        </div>

        <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-4 pb-4 border-b border-[#D0D0D0]">
          {/* Search + Tag + Sort */}
          <div className="flex flex-col sm:flex-row flex-wrap items-stretch sm:items-center gap-3 flex-1">
            <div className="relative flex-1 min-w-[240px] max-w-md">
              <Search className="w-4 h-4 text-[#777777] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="書名・著者・標本番号（001）で検索"
                aria-label="書名・著者・標本番号で検索"
                className="w-full pl-9 pr-8 py-2 text-xs bg-[#FFFFFF] border border-[#D0D0D0] focus:border-[#111111] outline-none placeholder:text-[#999999]"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  aria-label="検索をクリア"
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#777777] hover:text-[#111111] cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            <div className="relative">
              <select
                value={tagFilter}
                onChange={(e) => setTagFilter(e.target.value)}
                aria-label="感情タグで絞り込み"
                className="w-full appearance-none pl-3.5 pr-10 py-2 text-xs bg-[#FFFFFF] border border-[#D0D0D0] focus:border-[#111111] outline-none cursor-pointer"
              >
                <option value="ALL">感情タグ：すべて</option>
                {allTags.map((tag) => (
                  <option key={tag} value={tag}>
                    # {tag}
                  </option>
                ))}
              </select>
              <ChevronDown className="w-3.5 h-3.5 text-[#111111] pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2" />
            </div>

            <div className="relative">
              <select
                value={sortOption}
                onChange={(e) => setSortOption(e.target.value as SortOption)}
                aria-label="並び替え"
                className="w-full appearance-none pl-3.5 pr-10 py-2 text-xs bg-[#FFFFFF] border border-[#D0D0D0] focus:border-[#111111] outline-none cursor-pointer"
              >
                <option value="custom_order">並び順：書架の配置順</option>
                <option value="specimen_asc">並び順：標本番号 昇順</option>
                <option value="specimen_desc">並び順：標本番号 降順</option>
                <option value="completed_desc">並び順：読了日 新しい順</option>
                <option value="added_desc">並び順：登録日 新しい順</option>
                <option value="title_asc">並び順：書名順</option>
              </select>
              <ChevronDown className="w-3.5 h-3.5 text-[#111111] pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2" />
            </div>
          </div>

          {/* View Mode Switcher: SHELF / GALLERY / INDEX */}
          <div className="flex items-center border border-[#111111] bg-[#FFFFFF] self-start xl:self-auto shrink-0">
            {(['SHELF', 'GALLERY', 'INDEX'] as ViewMode[]).map((mode) => {
              const active = viewMode === mode;
              return (
                <button
                  key={mode}
                  type="button"
                  onClick={() => setViewMode(mode)}
                  className={`px-4 py-2 font-mono text-xs tracking-[0.12em] cursor-pointer transition-colors whitespace-nowrap shrink-0 ${
                    active
                      ? 'bg-[#111111] text-[#F5F5F2]'
                      : 'bg-[#FFFFFF] text-[#777777] hover:text-[#111111]'
                  }`}
                >
                  {mode}
                </button>
              );
            })}
          </div>
        </div>

        {/* Status Filter Strip + Active Result Counter */}
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-1.5">
            {(['ALL', 'WANT_TO_READ', 'READING', 'COMPLETED', 'PAUSED'] as const).map((st) => {
              const active = statusFilter === st;
              const label = st === 'ALL' ? 'ALL' : `${STATUS_LABELS[st].en}`;
              return (
                <button
                  key={st}
                  type="button"
                  onClick={() => setStatusFilter(st)}
                  className={`px-3 py-1.5 font-mono text-[11px] tracking-[0.08em] border cursor-pointer transition-colors whitespace-nowrap shrink-0 ${
                    active
                      ? 'bg-[#111111] text-[#FFFFFF] border-[#111111]'
                      : 'bg-[#FFFFFF] text-[#777777] border-[#D0D0D0] hover:border-[#111111] hover:text-[#111111]'
                  }`}
                >
                  {label}
                </button>
              );
            })}

            {hasActiveFilters && (
              <button
                type="button"
                onClick={resetFilters}
                className="ml-2 text-xs text-[#777777] hover:text-[#111111] underline cursor-pointer"
              >
                条件をリセット
              </button>
            )}
          </div>

          <p className="font-mono text-[11px] text-[#777777] tabular-nums">
            DISPLAYING {String(filteredBooks.length).padStart(2, '0')} OF{' '}
            {String(archive.books.length).padStart(2, '0')} SPECIMENS
          </p>
        </div>
      </section>

      {/* Active View Content or Empty State */}
      {archive.books.length === 0 ? (
        <section className="border border-[#D0D0D0] bg-[#FFFFFF] px-6 py-20 text-center">
          <p className="font-mono text-xs tracking-[0.18em] text-[#777777] uppercase mb-3">
            EMPTY ARCHIVE
          </p>
          <h2 className="font-serif text-2xl sm:text-3xl text-[#111111] mb-4">
            まだ標本が登録されていません。
          </h2>
          <p className="text-sm text-[#777777] max-w-md mx-auto mb-8 leading-relaxed">
            最初の本を登録すると、固有の標本番号が付与され、あなたの書架が形作られ始めます。
          </p>
          <button
            type="button"
            onClick={() => onNavigate({ page: 'ADD' })}
            className="px-6 py-3 text-xs font-medium tracking-[0.12em] bg-[#111111] text-[#FFFFFF] hover:bg-[#333333] cursor-pointer"
          >
            最初の本を登録する
          </button>
        </section>
      ) : filteredBooks.length === 0 && !(viewMode === 'SHELF' && !hasNarrowTextOrAttrFilters) ? (
        <section className="border border-[#D0D0D0] bg-[#FFFFFF] px-6 py-16 text-center">
          <p className="font-mono text-xs tracking-[0.16em] text-[#777777] uppercase mb-2">
            NO MATCHING SPECIMENS
          </p>
          <p className="text-sm text-[#444444] mb-6">
            {activeShelfId !== 'ALL' && !hasNarrowTextOrAttrFilters
              ? 'このコレクションにはまだ書籍が登録されていません。'
              : '検索条件または絞り込み条件に一致する書籍が見つかりませんでした。'}
          </p>
          <div className="flex flex-wrap items-center justify-center gap-3">
            {activeShelfId !== 'ALL' && !hasNarrowTextOrAttrFilters && (
              <button
                type="button"
                onClick={() => onNavigate({ page: 'ADD', initialShelfId: activeShelfId })}
                className="px-5 py-2.5 text-xs font-medium bg-[#111111] text-[#FFFFFF] hover:bg-[#333333] cursor-pointer transition-colors"
              >
                このコレクションに本を登録する
              </button>
            )}
            <button
              type="button"
              onClick={resetFilters}
              className="px-5 py-2.5 text-xs font-medium border border-[#111111] bg-[#FFFFFF] text-[#111111] hover:bg-[#111111] hover:text-[#FFFFFF] cursor-pointer transition-colors"
            >
              すべての標本を表示
            </button>
          </div>
        </section>
      ) : (
        <section>
          {viewMode === 'SHELF' && (
            <ShelfView
              books={filteredBooks}
              sortOption={sortOption}
              visibleShelfId={activeShelfId}
              onSelectBook={(bookId) => onNavigate({ page: 'DETAIL', bookId })}
              onAddBook={(shelfId) => onNavigate({ page: 'ADD', initialShelfId: shelfId })}
            />
          )}
          {viewMode === 'GALLERY' && (
            <GalleryView
              books={filteredBooks}
              onSelectBook={(bookId) => onNavigate({ page: 'DETAIL', bookId })}
            />
          )}
          {viewMode === 'INDEX' && (
            <IndexView
              books={filteredBooks}
              onSelectBook={(bookId) => onNavigate({ page: 'DETAIL', bookId })}
            />
          )}
        </section>
      )}
    </div>
  );
}
