import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { EMPTY_ARCHIVE_STATE, SEED_ARCHIVE_STATE } from '../data/seedArchive';
import {
  blobToDataUrl,
  cleanupOrphanedSpineImages,
  clearAllSpineImages,
  dataUrlToBlob,
  deleteSpineImage,
  getSpineImageBlob,
  prepareSpineImageBlob,
  saveSpineImageBlob,
} from '../services/imageStore';
import {
  exportArchiveToJson,
  loadArchive,
  loadViewMode,
  parseAndValidateImportJson,
  saveArchive,
  saveViewMode,
} from '../services/storageRepository';
import {
  ArchiveState,
  BookDraft,
  BookSpecimen,
  ReadingFragment,
  ShelfSection,
  ViewMode,
  formatSpecimenNumber,
} from '../types/specimen';

interface ArchiveContextValue {
  archive: ArchiveState;
  spineImageUrls: Record<string, string>;
  viewMode: ViewMode;
  setViewMode: (mode: ViewMode) => void;
  storageError: string | null;
  clearStorageError: () => void;
  notice: string | null;
  clearNotice: () => void;

  // Book CRUD
  addBook: (draft: BookDraft) => BookSpecimen | null;
  updateBook: (id: string, draft: Partial<BookDraft>) => boolean;
  deleteBook: (id: string) => void;
  reorderBookInShelf: (bookId: string, direction: 'left' | 'right') => void;
  moveBookBetweenShelves: (bookId: string, targetShelfId: string) => void;

  // Spine Image IndexedDB actions
  uploadSpineImage: (file: File, previousImageId?: string) => Promise<string>;
  removeSpineImageById: (imageId: string) => Promise<void>;

  // Shelf CRUD
  addShelf: (name: string, subtitle?: string) => ShelfSection;
  renameShelf: (shelfId: string, name: string, subtitle?: string) => void;
  deleteShelf: (shelfId: string) => void;

  // Fragment CRUD
  addFragment: (input: { bookId: string; quote: string; page?: string; recordedAt: string; memo?: string }) => ReadingFragment;
  updateFragment: (id: string, input: Partial<Omit<ReadingFragment, 'id' | 'createdAt'>>) => void;
  deleteFragment: (id: string) => void;

  // Data Management
  exportJson: () => Promise<void>;
  importJsonText: (rawText: string, mode: 'replace' | 'merge') => Promise<void>;
  clearAllData: () => void;
  restoreSampleData: () => void;
}

const ArchiveContext = createContext<ArchiveContextValue | null>(null);

export function ArchiveProvider({ children }: { children: React.ReactNode }) {
  const [archive, setArchive] = useState<ArchiveState>(() => loadArchive().state);
  const archiveRef = useRef<ArchiveState>(archive);
  const [spineImageUrls, setSpineImageUrls] = useState<Record<string, string>>({});
  const spineUrlsRef = useRef<Record<string, string>>({});
  const [viewMode, setViewModeState] = useState<ViewMode>(() => loadViewMode());
  const [storageError, setStorageError] = useState<string | null>(() => loadArchive().error ?? null);
  const [notice, setNotice] = useState<string | null>(null);

  const showNotice = useCallback((msg: string) => {
    setNotice(msg);
  }, []);

  useEffect(() => {
    if (!notice) return;
    const timer = window.setTimeout(() => setNotice(null), 3500);
    return () => window.clearTimeout(timer);
  }, [notice]);

  // Hydrate all spine images from IndexedDB on initial mount
  useEffect(() => {
    let cancelled = false;
    async function hydrateImages() {
      const ids = archiveRef.current.books
        .map((b) => b.spineImageId)
        .filter((id): id is string => Boolean(id));

      const activeSet = new Set(ids);
      const loaded: Record<string, string> = {};

      for (const id of activeSet) {
        try {
          const blob = await getSpineImageBlob(id);
          if (blob && !cancelled) {
            loaded[id] = URL.createObjectURL(blob);
          }
        } catch {
          // ignore individual image load error
        }
      }

      if (!cancelled) {
        spineUrlsRef.current = loaded;
        setSpineImageUrls(loaded);
        cleanupOrphanedSpineImages(activeSet).catch(() => {});
      } else {
        Object.values(loaded).forEach((u) => URL.revokeObjectURL(u));
      }
    }

    hydrateImages();

    return () => {
      cancelled = true;
      Object.values(spineUrlsRef.current).forEach((u) => URL.revokeObjectURL(u));
    };
  }, []);

  const commitArchive = useCallback((updater: (prev: ArchiveState) => ArchiveState): boolean => {
    const nextState = updater(archiveRef.current);
    const res = saveArchive(nextState);
    if (!res.ok && res.error) {
      setStorageError(res.error);
      return false;
    }
    archiveRef.current = nextState;
    setArchive(nextState);
    setStorageError(null);
    return true;
  }, []);

  const setViewMode = useCallback((mode: ViewMode) => {
    setViewModeState(mode);
    saveViewMode(mode);
  }, []);

  const removeSpineImageById = useCallback(async (imageId: string) => {
    const existingUrl = spineUrlsRef.current[imageId];
    if (existingUrl) {
      URL.revokeObjectURL(existingUrl);
      const nextMap = { ...spineUrlsRef.current };
      delete nextMap[imageId];
      spineUrlsRef.current = nextMap;
      setSpineImageUrls(nextMap);
    }
    try {
      await deleteSpineImage(imageId);
    } catch {
      // ignore IndexedDB cleanup failure
    }
  }, []);

  const uploadSpineImage = useCallback(
    async (file: File, previousImageId?: string): Promise<string> => {
      const blob = await prepareSpineImageBlob(file);
      const newId = `spine-img-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      await saveSpineImageBlob(newId, blob);

      const objectUrl = URL.createObjectURL(blob);
      const nextMap = { ...spineUrlsRef.current, [newId]: objectUrl };
      spineUrlsRef.current = nextMap;
      setSpineImageUrls(nextMap);

      // Clean up old image if replaced and no other book references it
      if (previousImageId && previousImageId !== newId) {
        const stillReferenced = archiveRef.current.books.some(
          (b) => b.spineImageId === previousImageId
        );
        if (!stillReferenced) {
          await removeSpineImageById(previousImageId);
        }
      }

      return newId;
    },
    [removeSpineImageById]
  );

  const addBook = useCallback(
    (draft: BookDraft): BookSpecimen | null => {
      let created: BookSpecimen | null = null;
      const now = new Date().toISOString();
      const ok = commitArchive((prev) => {
        const seq = prev.nextSpecimenSeq;
        const shelfBooks = prev.books.filter((b) => b.shelfId === draft.shelfId);
        const maxOrder = shelfBooks.reduce((m, b) => Math.max(m, b.orderIndex), -1);

        created = {
          id: `book-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
          specimenSeq: seq,
          specimenNumber: formatSpecimenNumber(seq),
          title: draft.title.trim(),
          author: draft.author.trim(),
          publisher: draft.publisher?.trim() || undefined,
          publishedYear: draft.publishedYear?.trim() || undefined,
          isbn: draft.isbn?.trim() || undefined,
          genre: draft.genre?.trim() || undefined,
          coverImage: draft.coverImage || undefined,
          spineColor: draft.spineColor || '#181818',
          spineOrientation: draft.spineOrientation || 'vertical',
          spineWidth: draft.spineWidth || 38,
          spineHeight: draft.spineHeight || 252,
          spineBackgroundMode: draft.spineBackgroundMode ?? 'color',
          spineImageId: draft.spineImageId,
          spineImagePosX: draft.spineImagePosX ?? 50,
          spineImagePosY: draft.spineImagePosY ?? 50,
          spineImageScale: draft.spineImageScale ?? 1,
          spineTextColor: draft.spineTextColor ?? 'auto',
          shelfId: draft.shelfId || prev.shelves[0]?.id || 'shelf-fiction',
          orderIndex: maxOrder + 1,
          notes: draft.notes?.trim() || undefined,
          status: draft.status,
          startedAt: draft.startedAt || undefined,
          completedAt: draft.completedAt || undefined,
          rating: draft.rating,
          readingLocation: draft.readingLocation?.trim() || undefined,
          readingDuration: draft.readingDuration?.trim() || undefined,
          afterColor: draft.afterColor || '#111111',
          afterTemperature: draft.afterTemperature,
          emotions: draft.emotions,
          afterimage: draft.afterimage.trim(),
          impression: draft.impression.trim(),
          createdAt: now,
          updatedAt: now,
        };

        return {
          ...prev,
          nextSpecimenSeq: seq + 1,
          books: [...prev.books, created],
        };
      });

      if (ok && created) {
        showNotice(`${(created as BookSpecimen).specimenNumber} を登録しました`);
      }
      return created;
    },
    [commitArchive, showNotice]
  );

  const updateBook = useCallback(
    (id: string, draft: Partial<BookDraft>): boolean => {
      const existing = archiveRef.current.books.find((b) => b.id === id);
      const oldImageId = existing?.spineImageId;
      const now = new Date().toISOString();
      const ok = commitArchive((prev) => ({
        ...prev,
        books: prev.books.map((book) => {
          if (book.id !== id) return book;
          return {
            ...book,
            ...draft,
            id: book.id,
            specimenSeq: book.specimenSeq,
            specimenNumber: book.specimenNumber,
            updatedAt: now,
          };
        }),
      }));
      if (ok) {
        if (
          oldImageId &&
          'spineImageId' in draft &&
          draft.spineImageId !== oldImageId
        ) {
          removeSpineImageById(oldImageId);
        }
        showNotice('標本データを更新しました');
      }
      return ok;
    },
    [commitArchive, removeSpineImageById, showNotice]
  );

  const deleteBook = useCallback(
    (id: string) => {
      const target = archiveRef.current.books.find((b) => b.id === id);
      commitArchive((prev) => ({
        ...prev,
        books: prev.books.filter((b) => b.id !== id),
        fragments: prev.fragments.filter((f) => f.bookId !== id),
      }));
      if (target?.spineImageId) {
        removeSpineImageById(target.spineImageId);
      }
      showNotice('標本と書棚記録を削除しました');
    },
    [commitArchive, removeSpineImageById, showNotice]
  );

  const reorderBookInShelf = useCallback(
    (bookId: string, direction: 'left' | 'right') => {
      commitArchive((prev) => {
        const target = prev.books.find((b) => b.id === bookId);
        if (!target) return prev;
        const shelfBooks = prev.books
          .filter((b) => b.shelfId === target.shelfId)
          .sort((a, b) => a.orderIndex - b.orderIndex || a.specimenSeq - b.specimenSeq);
        const idx = shelfBooks.findIndex((b) => b.id === bookId);
        const swapIdx = direction === 'left' ? idx - 1 : idx + 1;
        if (idx === -1 || swapIdx < 0 || swapIdx >= shelfBooks.length) return prev;

        const reordered = [...shelfBooks];
        const [moved] = reordered.splice(idx, 1);
        reordered.splice(swapIdx, 0, moved);

        const newOrderMap = new Map<string, number>();
        reordered.forEach((b, i) => newOrderMap.set(b.id, i));

        return {
          ...prev,
          books: prev.books.map((b) =>
            newOrderMap.has(b.id) ? { ...b, orderIndex: newOrderMap.get(b.id)! } : b
          ),
        };
      });
    },
    [commitArchive]
  );

  const moveBookBetweenShelves = useCallback(
    (bookId: string, targetShelfId: string) => {
      commitArchive((prev) => {
        const shelfBooks = prev.books.filter((b) => b.shelfId === targetShelfId);
        const maxOrder = shelfBooks.reduce((m, b) => Math.max(m, b.orderIndex), -1);
        return {
          ...prev,
          books: prev.books.map((b) =>
            b.id === bookId
              ? { ...b, shelfId: targetShelfId, orderIndex: maxOrder + 1, updatedAt: new Date().toISOString() }
              : b
          ),
        };
      });
      showNotice('書架の棚を移動しました');
    },
    [commitArchive, showNotice]
  );

  const addShelf = useCallback(
    (name: string, subtitle?: string): ShelfSection => {
      const created: ShelfSection = {
        id: `shelf-${Date.now()}`,
        name: name.trim(),
        subtitle: subtitle?.trim() || undefined,
        order: archiveRef.current.shelves.length,
      };
      commitArchive((prev) => ({
        ...prev,
        shelves: [...prev.shelves, { ...created, order: prev.shelves.length }],
      }));
      showNotice(`書架「${created.name}」を追加しました`);
      return created;
    },
    [commitArchive, showNotice]
  );

  const renameShelf = useCallback(
    (shelfId: string, name: string, subtitle?: string) => {
      commitArchive((prev) => ({
        ...prev,
        shelves: prev.shelves.map((s) =>
          s.id === shelfId
            ? { ...s, name: name.trim() || s.name, subtitle: subtitle?.trim() || undefined }
            : s
        ),
      }));
      showNotice('書架名を変更しました');
    },
    [commitArchive, showNotice]
  );

  const deleteShelf = useCallback(
    (shelfId: string) => {
      commitArchive((prev) => {
        if (prev.shelves.length <= 1) return prev;
        const remaining = prev.shelves.filter((s) => s.id !== shelfId);
        const fallbackId = remaining[0].id;
        return {
          ...prev,
          shelves: remaining.map((s, idx) => ({ ...s, order: idx })),
          books: prev.books.map((b) => (b.shelfId === shelfId ? { ...b, shelfId: fallbackId } : b)),
        };
      });
      showNotice('書架を削除し、蔵書を主書架へ移動しました');
    },
    [commitArchive, showNotice]
  );

  const addFragment = useCallback(
    (input: {
      bookId: string;
      quote: string;
      page?: string;
      recordedAt: string;
      memo?: string;
    }): ReadingFragment => {
      const created: ReadingFragment = {
        id: `frag-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        bookId: input.bookId,
        quote: input.quote.trim(),
        page: input.page?.trim() || undefined,
        recordedAt: input.recordedAt || new Date().toISOString().slice(0, 10),
        memo: input.memo?.trim() || undefined,
        createdAt: new Date().toISOString(),
      };
      commitArchive((prev) => ({
        ...prev,
        fragments: [created, ...prev.fragments],
      }));
      showNotice('言葉の採集を記録しました');
      return created;
    },
    [commitArchive, showNotice]
  );

  const updateFragment = useCallback(
    (id: string, input: Partial<Omit<ReadingFragment, 'id' | 'createdAt'>>) => {
      commitArchive((prev) => ({
        ...prev,
        fragments: prev.fragments.map((f) => (f.id === id ? { ...f, ...input } : f)),
      }));
      showNotice('採集記録を更新しました');
    },
    [commitArchive, showNotice]
  );

  const deleteFragment = useCallback(
    (id: string) => {
      commitArchive((prev) => ({
        ...prev,
        fragments: prev.fragments.filter((f) => f.id !== id),
      }));
      showNotice('採集記録を削除しました');
    },
    [commitArchive, showNotice]
  );

  const exportJson = useCallback(async () => {
    const spineImages: Record<string, string> = {};
    for (const book of archiveRef.current.books) {
      if (book.spineImageId) {
        try {
          const blob = await getSpineImageBlob(book.spineImageId);
          if (blob) {
            spineImages[book.spineImageId] = await blobToDataUrl(blob);
          }
        } catch {
          // skip unreadable blob
        }
      }
    }
    exportArchiveToJson(archiveRef.current, spineImages);
    showNotice('JSONアーカイブを書き出しました');
  }, [showNotice]);

  const importJsonText = useCallback(
    async (rawText: string, mode: 'replace' | 'merge') => {
      const { state: imported, spineImages } = parseAndValidateImportJson(rawText);

      // Restore any bundled spine images into IndexedDB
      const restoredUrls: Record<string, string> = {};
      for (const [imgId, dataUrl] of Object.entries(spineImages)) {
        try {
          const blob = dataUrlToBlob(dataUrl);
          await saveSpineImageBlob(imgId, blob);
          restoredUrls[imgId] = URL.createObjectURL(blob);
        } catch {
          // ignore individual image failure
        }
      }

      if (mode === 'replace') {
        Object.values(spineUrlsRef.current).forEach((u) => URL.revokeObjectURL(u));
        spineUrlsRef.current = restoredUrls;
        setSpineImageUrls(restoredUrls);
        commitArchive(() => imported);
        const activeIds = new Set(
          imported.books.map((b) => b.spineImageId).filter((id): id is string => Boolean(id))
        );
        cleanupOrphanedSpineImages(activeIds).catch(() => {});
        showNotice(`${imported.books.length}冊の標本データを復元しました`);
        return;
      }

      const nextUrls = { ...spineUrlsRef.current, ...restoredUrls };
      spineUrlsRef.current = nextUrls;
      setSpineImageUrls(nextUrls);

      commitArchive((prev) => {
        const existingIds = new Set(prev.books.map((b) => b.id));
        const existingFragIds = new Set(prev.fragments.map((f) => f.id));
        const existingShelfIds = new Set(prev.shelves.map((s) => s.id));

        let seqCursor = prev.nextSpecimenSeq;
        const idRemap = new Map<string, string>();

        const mergedShelves = [...prev.shelves];
        for (const s of imported.shelves) {
          if (!existingShelfIds.has(s.id)) {
            mergedShelves.push({ ...s, order: mergedShelves.length });
            existingShelfIds.add(s.id);
          }
        }

        const mergedBooks = [...prev.books];
        for (const b of imported.books) {
          const newId = existingIds.has(b.id)
            ? `book-mrg-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`
            : b.id;
          idRemap.set(b.id, newId);
          existingIds.add(newId);

          const seq = seqCursor++;
          mergedBooks.push({
            ...b,
            id: newId,
            specimenSeq: seq,
            specimenNumber: formatSpecimenNumber(seq),
            shelfId: existingShelfIds.has(b.shelfId) ? b.shelfId : mergedShelves[0].id,
          });
        }

        const mergedFragments = [...prev.fragments];
        for (const f of imported.fragments) {
          const mappedBookId = idRemap.get(f.bookId) ?? f.bookId;
          const newFragId = existingFragIds.has(f.id)
            ? `frag-mrg-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`
            : f.id;
          existingFragIds.add(newFragId);
          mergedFragments.push({
            ...f,
            id: newFragId,
            bookId: mappedBookId,
          });
        }

        return {
          version: 1,
          nextSpecimenSeq: seqCursor,
          shelves: mergedShelves,
          books: mergedBooks,
          fragments: mergedFragments,
        };
      });
      showNotice(`${imported.books.length}冊の標本を現在の書架に統合しました`);
    },
    [commitArchive, showNotice]
  );

  const clearAllData = useCallback(() => {
    Object.values(spineUrlsRef.current).forEach((u) => URL.revokeObjectURL(u));
    spineUrlsRef.current = {};
    setSpineImageUrls({});
    clearAllSpineImages().catch(() => {});
    commitArchive(() => EMPTY_ARCHIVE_STATE);
    showNotice('すべての標本データを初期化しました');
  }, [commitArchive, showNotice]);

  const restoreSampleData = useCallback(() => {
    Object.values(spineUrlsRef.current).forEach((u) => URL.revokeObjectURL(u));
    spineUrlsRef.current = {};
    setSpineImageUrls({});
    clearAllSpineImages().catch(() => {});
    commitArchive(() => SEED_ARCHIVE_STATE);
    showNotice('サンプル標本コレクションを復元しました');
  }, [commitArchive, showNotice]);

  return (
    <ArchiveContext.Provider
      value={{
        archive,
        spineImageUrls,
        viewMode,
        setViewMode,
        storageError,
        clearStorageError: () => setStorageError(null),
        notice,
        clearNotice: () => setNotice(null),
        addBook,
        updateBook,
        deleteBook,
        reorderBookInShelf,
        moveBookBetweenShelves,
        uploadSpineImage,
        removeSpineImageById,
        addShelf,
        renameShelf,
        deleteShelf,
        addFragment,
        updateFragment,
        deleteFragment,
        exportJson,
        importJsonText,
        clearAllData,
        restoreSampleData,
      }}
    >
      {children}
    </ArchiveContext.Provider>
  );
}

export function useArchive(): ArchiveContextValue {
  const ctx = useContext(ArchiveContext);
  if (!ctx) {
    throw new Error('useArchive must be used within ArchiveProvider');
  }
  return ctx;
}
