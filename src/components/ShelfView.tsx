import { Plus, SlidersHorizontal, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { useArchive } from '../context/ArchiveContext';
import { BookSpecimen, SortOption, STATUS_LABELS } from '../types/specimen';
import { ConfirmDialog } from './ConfirmDialog';
import { SpineCustomizerPanel } from './SpineCustomizerPanel';
import { SpineVisual } from './SpineVisual';

interface ShelfViewProps {
  books: BookSpecimen[];
  sortOption: SortOption;
  visibleShelfId?: string;
  onSelectBook: (bookId: string) => void;
  onAddBook?: (shelfId: string) => void;
}

export function ShelfView({
  books,
  sortOption,
  visibleShelfId = 'ALL',
  onSelectBook,
  onAddBook,
}: ShelfViewProps) {
  const {
    archive,
    spineImageUrls,
    updateBook,
    reorderBookInShelf,
    moveBookBetweenShelves,
    addShelf,
    renameShelf,
    deleteShelf,
  } = useArchive();

  const [hoveredBook, setHoveredBook] = useState<BookSpecimen | null>(null);
  const [editMode, setEditMode] = useState(false);
  const [editingBookId, setEditingBookId] = useState<string | null>(null);
  const [showNewShelfForm, setShowNewShelfForm] = useState(false);
  const [newShelfName, setNewShelfName] = useState('');
  const [newShelfSubtitle, setNewShelfSubtitle] = useState('');
  const [renamingShelfId, setRenamingShelfId] = useState<string | null>(null);
  const [renameValue, setRenameValue] = useState('');
  const [renameSubtitle, setRenameSubtitle] = useState('');
  const [shelfToDelete, setShelfToDelete] = useState<string | null>(null);

  const sortedShelves = [...archive.shelves].sort((a, b) => a.order - b.order);
  const displayedShelves =
    visibleShelfId !== 'ALL'
      ? sortedShelves.filter((s) => s.id === visibleShelfId)
      : sortedShelves;
  const editingBook = books.find((b) => b.id === editingBookId) ?? null;
  const activeInspectBook = editingBook ?? hoveredBook;

  const handleCreateShelf = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newShelfName.trim()) return;
    addShelf(newShelfName, newShelfSubtitle);
    setNewShelfName('');
    setNewShelfSubtitle('');
    setShowNewShelfForm(false);
  };

  const getShelfBooks = (shelfId: string) => {
    const inShelf = books.filter((b) => b.shelfId === shelfId);
    if (sortOption === 'custom_order') {
      return [...inShelf].sort((a, b) => a.orderIndex - b.orderIndex || a.specimenSeq - b.specimenSeq);
    }
    return inShelf;
  };

  return (
    <div className="space-y-10">
      {/* Shelf Inspection & Controls Bar */}
      <div className="border border-[#D0D0D0] bg-[#FFFFFF] px-5 py-4 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div className="min-h-[42px] flex items-center gap-4">
          {activeInspectBook ? (
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
              <span
                className="w-3.5 h-3.5 shrink-0 border border-[#111111]/20"
                style={{ backgroundColor: activeInspectBook.spineColor }}
                aria-hidden="true"
              />
              <span className="font-mono text-xs text-[#777777] tabular-nums">
                {activeInspectBook.specimenNumber}
              </span>
              <span className="font-serif text-base font-medium text-[#111111]">
                {activeInspectBook.title}
              </span>
              <span className="text-xs text-[#777777]">{activeInspectBook.author}</span>
              <span className="text-xs text-[#777777]">·</span>
              <span className="font-mono text-[11px] tracking-wider text-[#111111]">
                {STATUS_LABELS[activeInspectBook.status].en}
              </span>
              <span className="text-xs text-[#777777]">·</span>
              <span className="font-mono text-[11px] text-[#777777] tabular-nums">
                {activeInspectBook.afterTemperature.toFixed(1)}°C
              </span>
            </div>
          ) : (
            <p className="text-xs text-[#777777]">
              {editMode
                ? '背表紙をクリックすると、色・高さ・背景画像・トリミングを編集できます。'
                : '背表紙にカーソルを合わせると標本情報が表示されます。クリックで詳細を開きます。'}
            </p>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={() => {
              setEditMode((prev) => {
                const next = !prev;
                if (!next) {
                  setEditingBookId(null);
                } else if (!editingBookId && books.length > 0) {
                  setEditingBookId(books[0].id);
                }
                return next;
              });
            }}
            className={`inline-flex items-center gap-2 px-3.5 py-2 text-xs font-medium tracking-[0.08em] border cursor-pointer transition-colors whitespace-nowrap shrink-0 ${
              editMode
                ? 'bg-[#111111] text-[#FFFFFF] border-[#111111]'
                : 'bg-[#FFFFFF] text-[#111111] border-[#D0D0D0] hover:border-[#111111]'
            }`}
          >
            <SlidersHorizontal className="w-3.5 h-3.5" />
            {editMode ? '背表紙カスタマイズ中' : '背表紙・書架を編集'}
          </button>

          <button
            type="button"
            onClick={() => setShowNewShelfForm((prev) => !prev)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium tracking-[0.08em] border border-[#D0D0D0] bg-[#FFFFFF] text-[#111111] hover:border-[#111111] cursor-pointer transition-colors whitespace-nowrap shrink-0"
          >
            <Plus className="w-3.5 h-3.5" />
            棚を追加
          </button>
        </div>
      </div>

      {/* Add New Shelf Inline Form */}
      {showNewShelfForm && (
        <form
          onSubmit={handleCreateShelf}
          className="border border-[#111111] bg-[#FFFFFF] p-5 flex flex-col sm:flex-row items-stretch sm:items-end gap-4"
        >
          <div className="flex-1">
            <label className="block font-mono text-[10px] tracking-[0.14em] text-[#777777] uppercase mb-1.5">
              SHELF TITLE / 棚の名称 *
            </label>
            <input
              type="text"
              required
              value={newShelfName}
              onChange={(e) => setNewShelfName(e.target.value)}
              placeholder="例：SHELF V — 評論・エッセイ"
              className="w-full px-3 py-2 text-sm border border-[#D0D0D0] bg-[#F5F5F2] focus:border-[#111111] focus:bg-[#FFFFFF] outline-none"
            />
          </div>
          <div className="flex-1">
            <label className="block font-mono text-[10px] tracking-[0.14em] text-[#777777] uppercase mb-1.5">
              SUBTITLE / 棚の分類メモ
            </label>
            <input
              type="text"
              value={newShelfSubtitle}
              onChange={(e) => setNewShelfSubtitle(e.target.value)}
              placeholder="例：詩集・翻訳文学"
              className="w-full px-3 py-2 text-sm border border-[#D0D0D0] bg-[#F5F5F2] focus:border-[#111111] focus:bg-[#FFFFFF] outline-none"
            />
          </div>
          <div className="flex items-center gap-2">
            <button
              type="submit"
              className="px-4 py-2 text-xs font-medium bg-[#111111] text-[#FFFFFF] hover:bg-[#333333] cursor-pointer whitespace-nowrap"
            >
              作成
            </button>
            <button
              type="button"
              onClick={() => setShowNewShelfForm(false)}
              className="px-4 py-2 text-xs border border-[#D0D0D0] bg-[#FFFFFF] text-[#111111] cursor-pointer whitespace-nowrap"
            >
              閉じる
            </button>
          </div>
        </form>
      )}

      {/* Selected Book Spine Customizer Panel (when in editMode & book chosen) */}
      {editMode && editingBook && (
        <SpineCustomizerPanel
          book={editingBook}
          shelves={sortedShelves}
          onChange={(patch) => updateBook(editingBook.id, patch)}
          onReorder={(dir) => reorderBookInShelf(editingBook.id, dir)}
          onMoveShelf={(targetShelfId) => moveBookBetweenShelves(editingBook.id, targetShelfId)}
          onOpenDetail={() => onSelectBook(editingBook.id)}
          onClose={() => setEditingBookId(null)}
        />
      )}

      {/* Render Graphic Shelves */}
      <div className="space-y-14">
        {displayedShelves.map((shelf) => {
          const shelfIdx = sortedShelves.findIndex((s) => s.id === shelf.id);
          const shelfBooks = getShelfBooks(shelf.id);
          const isRenaming = renamingShelfId === shelf.id;

          return (
            <section key={shelf.id} className="bg-[#FFFFFF] border border-[#D0D0D0] pt-6 pb-8 px-5 sm:px-8">
              {/* Shelf Header */}
              <div className="flex flex-wrap items-baseline justify-between gap-4 pb-5 border-b border-[#EFEFEB]">
                {isRenaming ? (
                  <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto">
                    <input
                      type="text"
                      value={renameValue}
                      onChange={(e) => setRenameValue(e.target.value)}
                      className="px-2.5 py-1 text-xs font-mono border border-[#111111] bg-[#F5F5F2]"
                    />
                    <input
                      type="text"
                      value={renameSubtitle}
                      onChange={(e) => setRenameSubtitle(e.target.value)}
                      placeholder="サブタイトル"
                      className="px-2.5 py-1 text-xs border border-[#D0D0D0] bg-[#F5F5F2]"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        renameShelf(shelf.id, renameValue, renameSubtitle);
                        setRenamingShelfId(null);
                      }}
                      className="px-3 py-1 text-xs bg-[#111111] text-[#FFFFFF] cursor-pointer"
                    >
                      保存
                    </button>
                    <button
                      type="button"
                      onClick={() => setRenamingShelfId(null)}
                      className="px-3 py-1 text-xs border border-[#D0D0D0] cursor-pointer"
                    >
                      取消
                    </button>
                  </div>
                ) : (
                  <div className="flex flex-wrap items-baseline gap-x-4 gap-y-1">
                    <h2 className="font-mono text-xs tracking-[0.14em] font-medium text-[#111111]">
                      {shelf.name}
                    </h2>
                    {shelf.subtitle && (
                      <span className="text-xs text-[#777777]">{shelf.subtitle}</span>
                    )}
                  </div>
                )}

                <div className="flex items-center gap-4">
                  <span className="font-mono text-[11px] text-[#777777] tabular-nums">
                    {String(shelfBooks.length).padStart(2, '0')} VOLS
                  </span>
                  {editMode && !isRenaming && (
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          setRenamingShelfId(shelf.id);
                          setRenameValue(shelf.name);
                          setRenameSubtitle(shelf.subtitle ?? '');
                        }}
                        className="text-[11px] text-[#777777] hover:text-[#111111] underline cursor-pointer"
                      >
                        名称変更
                      </button>
                      {sortedShelves.length > 1 && shelfIdx > 0 && (
                        <button
                          type="button"
                          onClick={() => setShelfToDelete(shelf.id)}
                          aria-label={`${shelf.name} を削除`}
                          className="text-[#777777] hover:text-[#991B1B] cursor-pointer p-1"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  )}
                </div>
              </div>

              {/* Graphic Book Spines Container */}
              {shelfBooks.length === 0 ? (
                <div className="h-[220px] flex flex-col items-center justify-center border-b border-[#111111] text-center px-4">
                  <p className="font-mono text-xs tracking-[0.12em] text-[#777777] mb-1">
                    EMPTY SHELF
                  </p>
                  <p className="text-xs text-[#999999] mb-4">
                    該当する書籍がありません。書籍を追加するか、編集モードから移動してください。
                  </p>
                  {onAddBook && (
                    <button
                      type="button"
                      onClick={() => onAddBook(shelf.id)}
                      className="px-4 py-2 text-xs font-medium border border-[#111111] bg-[#FFFFFF] text-[#111111] hover:bg-[#111111] hover:text-[#FFFFFF] cursor-pointer transition-colors"
                    >
                      この書架に本を登録する
                    </button>
                  )}
                </div>
              ) : (
                <div className="pt-10 overflow-x-auto specimen-scroll">
                  <div className="min-w-max flex items-end gap-[3px] px-2 pt-4 border-b-[1.5px] border-[#111111] min-h-[356px]">
                    {shelfBooks.map((book) => (
                      <SpineVisual
                        key={book.id}
                        book={book}
                        spineImageUrl={book.spineImageId ? spineImageUrls[book.spineImageId] : undefined}
                        interactive
                        selected={editingBookId === book.id}
                        onMouseEnter={() => setHoveredBook(book)}
                        onMouseLeave={() =>
                          setHoveredBook((curr) => (curr?.id === book.id ? null : curr))
                        }
                        onFocus={() => setHoveredBook(book)}
                        onClick={() => {
                          if (editMode) {
                            setEditingBookId(book.id);
                          } else {
                            onSelectBook(book.id);
                          }
                        }}
                      />
                    ))}
                  </div>

                  {/* Architectural Millimeter / Index Baseline */}
                  <div className="min-w-max flex items-center gap-[3px] px-2 pt-2">
                    {shelfBooks.map((book) => (
                      <div
                        key={`tick-${book.id}`}
                        style={{ width: `${book.spineWidth}px` }}
                        className="shrink-0 flex flex-col items-center"
                      >
                        <span className="w-[1px] h-1.5 bg-[#D0D0D0]" />
                        <span className="font-mono text-[8px] text-[#999999] tabular-nums mt-0.5">
                          {String(book.specimenSeq).padStart(3, '0')}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </section>
          );
        })}
      </div>

      <ConfirmDialog
        open={Boolean(shelfToDelete)}
        title="書架を削除しますか？"
        message={`この書架を削除すると、収められている書籍は先頭の書架（${sortedShelves[0]?.name ?? 'SHELF I'}）へ自動的に移動します。書籍データは削除されません。`}
        confirmLabel="書架を削除"
        onConfirm={() => {
          if (shelfToDelete) deleteShelf(shelfToDelete);
          setShelfToDelete(null);
        }}
        onCancel={() => setShelfToDelete(null)}
      />
    </div>
  );
}
