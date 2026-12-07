import { DEFAULT_CATEGORY_SHELVES, EMPTY_ARCHIVE_STATE, SEED_ARCHIVE_STATE } from '../data/seedArchive';
import { ArchiveState, BookSpecimen, ReadingFragment, ShelfSection, ViewMode } from '../types/specimen';

const ARCHIVE_STORAGE_KEY = 'specimen_archive_v1';
const VIEW_MODE_STORAGE_KEY = 'specimen_view_mode_v1';

export function loadViewMode(): ViewMode {
  try {
    const raw = localStorage.getItem(VIEW_MODE_STORAGE_KEY);
    if (raw === 'SHELF' || raw === 'GALLERY' || raw === 'INDEX') {
      return raw;
    }
  } catch {
    // ignore storage read error
  }
  return 'SHELF';
}

export function saveViewMode(mode: ViewMode): void {
  try {
    localStorage.setItem(VIEW_MODE_STORAGE_KEY, mode);
  } catch {
    // ignore storage write error
  }
}

export function loadArchive(): { state: ArchiveState; error?: string } {
  try {
    const raw = localStorage.getItem(ARCHIVE_STORAGE_KEY);
    if (!raw) {
      // First visit: persist starter curated archive
      saveArchive(SEED_ARCHIVE_STATE);
      return { state: SEED_ARCHIVE_STATE };
    }
    const parsed = JSON.parse(raw);
    const validated = normalizeArchiveState(parsed);
    return { state: validated };
  } catch (err) {
    return {
      state: SEED_ARCHIVE_STATE,
      error:
        err instanceof Error
          ? `保存データの読み込みに失敗しました（${err.message}）。初期アーカイブを表示しています。`
          : '保存データの読み込みに失敗しました。',
    };
  }
}

export function saveArchive(state: ArchiveState): { ok: boolean; error?: string } {
  try {
    const serialized = JSON.stringify(state);
    localStorage.setItem(ARCHIVE_STORAGE_KEY, serialized);
    return { ok: true };
  } catch (err) {
    if (err instanceof DOMException && (err.name === 'QuotaExceededError' || err.code === 22)) {
      return {
        ok: false,
        error:
          'ブラウザの保存容量上限（LocalStorage）に達しました。大きな書影画像を減らすか、JSONバックアップをエクスポートして整理してください。',
      };
    }
    return {
      ok: false,
      error: 'データの保存中にエラーが発生しました。ブラウザのストレージ設定をご確認ください。',
    };
  }
}

export interface ExportBundle extends ArchiveState {
  spineImages?: Record<string, string>;
}

export function exportArchiveToJson(state: ArchiveState, spineImages?: Record<string, string>): void {
  const bundle: ExportBundle = spineImages && Object.keys(spineImages).length > 0
    ? { ...state, spineImages }
    : state;
  const payload = JSON.stringify(bundle, null, 2);
  const blob = new Blob([payload], { type: 'application/json;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const dateStr = new Date().toISOString().slice(0, 10);
  const a = document.createElement('a');
  a.href = url;
  a.download = `specimen-archive-${dateStr}.json`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export function parseAndValidateImportJson(rawText: string): {
  state: ArchiveState;
  spineImages: Record<string, string>;
} {
  let parsed: unknown;
  try {
    parsed = JSON.parse(rawText);
  } catch {
    throw new Error('JSONの構文が正しくありません。有効なバックアップファイルを選択してください。');
  }
  const state = normalizeArchiveState(parsed);
  const rawObj = parsed as Record<string, unknown>;
  const spineImages: Record<string, string> = {};
  if (rawObj.spineImages && typeof rawObj.spineImages === 'object') {
    for (const [key, val] of Object.entries(rawObj.spineImages as Record<string, unknown>)) {
      if (typeof val === 'string' && val.startsWith('data:image/')) {
        spineImages[key] = val;
      }
    }
  }
  return { state, spineImages };
}

function normalizeArchiveState(raw: unknown): ArchiveState {
  if (!raw || typeof raw !== 'object') {
    throw new Error('アーカイブデータの形式が不正です。');
  }
  const obj = raw as Record<string, unknown>;
  if (!Array.isArray(obj.books)) {
    throw new Error('書籍配列（books）が見つかりません。');
  }

  const rawShelves: ShelfSection[] = Array.isArray(obj.shelves) && obj.shelves.length > 0
    ? (obj.shelves as ShelfSection[]).map((s, idx) => ({
        id: String(s.id || `shelf-${idx + 1}`),
        name: String(s.name || `SHELF ${idx + 1}`),
        subtitle: s.subtitle ? String(s.subtitle) : undefined,
        order: typeof s.order === 'number' ? s.order : idx,
      }))
    : [...EMPTY_ARCHIVE_STATE.shelves];

  const isLegacyUnmodifiedShelves =
    rawShelves.length === 2 &&
    rawShelves[0].id === 'shelf-main' &&
    rawShelves[0].name === 'SHELF I — LITERARY & ESSAYS' &&
    rawShelves[1].id === 'shelf-art' &&
    rawShelves[1].name === 'SHELF II — ARCHITECTURE & POETICS';

  const shelves: ShelfSection[] = isLegacyUnmodifiedShelves
    ? DEFAULT_CATEGORY_SHELVES.map((s) => ({ ...s }))
    : rawShelves;

  const defaultShelfId = shelves[0].id;
  const shelfIds = new Set(shelves.map((s) => s.id));

  const seenSeqs = new Set<number>();
  let maxSeq = 0;

  const books: BookSpecimen[] = (obj.books as Partial<BookSpecimen>[]).map((b, idx) => {
    let seq = typeof b.specimenSeq === 'number' && b.specimenSeq > 0 ? Math.floor(b.specimenSeq) : idx + 1;
    while (seenSeqs.has(seq)) {
      seq += 1;
    }
    seenSeqs.add(seq);
    if (seq > maxSeq) maxSeq = seq;

    const specimenNumber =
      typeof b.specimenNumber === 'string' && b.specimenNumber.trim().length > 0
        ? b.specimenNumber
        : `SPECIMEN No.${String(seq).padStart(3, '0')}`;

    const status =
      b.status === 'WANT_TO_READ' ||
      b.status === 'READING' ||
      b.status === 'COMPLETED' ||
      b.status === 'PAUSED'
        ? b.status
        : 'WANT_TO_READ';

    let resolvedShelfId = b.shelfId && shelfIds.has(b.shelfId) ? b.shelfId : defaultShelfId;
    let resolvedGenre = b.genre ? String(b.genre) : undefined;

    if (isLegacyUnmodifiedShelves) {
      if ((b.id === 'book-001' || b.id === 'book-002') && (b.shelfId === 'shelf-main' || b.shelfId === 'shelf-art')) {
        resolvedShelfId = 'shelf-liberal';
        if (b.genre === '随筆・美学' || b.genre === '哲学・空間論') {
          resolvedGenre = '教養';
        }
      } else if ((b.id === 'book-003' || b.id === 'book-004') && b.shelfId === 'shelf-main') {
        resolvedShelfId = 'shelf-fiction';
        if (b.genre === '小説' || b.genre === 'エッセイ') {
          resolvedGenre = '小説・詩歌';
        }
      } else if (b.id === 'book-005' && b.shelfId === 'shelf-art') {
        resolvedShelfId = 'shelf-creative';
        if (b.genre === '写真・美術論') {
          resolvedGenre = '創作';
        }
      } else if (b.shelfId === 'shelf-main') {
        resolvedShelfId = 'shelf-fiction';
      } else if (b.shelfId === 'shelf-art') {
        resolvedShelfId = 'shelf-creative';
      }
    }

    return {
      id: String(b.id || `book-imp-${Date.now()}-${idx}`),
      specimenSeq: seq,
      specimenNumber,
      title: String(b.title || '無題の標本'),
      author: String(b.author || '著者不明'),
      publisher: b.publisher ? String(b.publisher) : undefined,
      publishedYear: b.publishedYear ? String(b.publishedYear) : undefined,
      isbn: b.isbn ? String(b.isbn) : undefined,
      genre: resolvedGenre,
      coverImage: b.coverImage ? String(b.coverImage) : undefined,
      spineColor: typeof b.spineColor === 'string' ? b.spineColor : '#181818',
      spineOrientation:
        b.id === 'book-005' &&
        b.updatedAt === '2026-04-12T09:00:00.000Z' &&
        b.spineOrientation === 'horizontal'
          ? 'vertical'
          : b.spineOrientation === 'horizontal'
            ? 'horizontal'
            : 'vertical',
      spineWidth: typeof b.spineWidth === 'number' ? Math.max(24, Math.min(72, b.spineWidth)) : 38,
      spineHeight: typeof b.spineHeight === 'number' ? Math.max(170, Math.min(340, b.spineHeight)) : 252,
      spineBackgroundMode: b.spineBackgroundMode === 'image' ? 'image' : 'color',
      spineImageId: typeof b.spineImageId === 'string' ? b.spineImageId : undefined,
      spineImagePosX: typeof b.spineImagePosX === 'number' ? Math.max(0, Math.min(100, b.spineImagePosX)) : 50,
      spineImagePosY: typeof b.spineImagePosY === 'number' ? Math.max(0, Math.min(100, b.spineImagePosY)) : 50,
      spineImageScale: typeof b.spineImageScale === 'number' ? Math.max(1, Math.min(3, b.spineImageScale)) : 1,
      spineTextColor:
        b.spineTextColor === 'white' || b.spineTextColor === 'black' || b.spineTextColor === 'auto'
          ? b.spineTextColor
          : 'auto',
      shelfId: resolvedShelfId,
      orderIndex: typeof b.orderIndex === 'number' ? b.orderIndex : idx,
      notes: b.notes ? String(b.notes) : undefined,
      status,
      startedAt: b.startedAt ? String(b.startedAt) : undefined,
      completedAt: b.completedAt ? String(b.completedAt) : undefined,
      rating: typeof b.rating === 'number' ? Math.max(1, Math.min(5, b.rating)) : undefined,
      readingLocation: b.readingLocation ? String(b.readingLocation) : undefined,
      readingDuration: b.readingDuration ? String(b.readingDuration) : undefined,
      afterColor: typeof b.afterColor === 'string' ? b.afterColor : '#111111',
      afterTemperature: typeof b.afterTemperature === 'number' ? b.afterTemperature : 20,
      emotions: Array.isArray(b.emotions) ? b.emotions.map(String).filter(Boolean) : [],
      afterimage: typeof b.afterimage === 'string' ? b.afterimage : '',
      impression: typeof b.impression === 'string' ? b.impression : '',
      createdAt: b.createdAt ? String(b.createdAt) : new Date().toISOString(),
      updatedAt: b.updatedAt ? String(b.updatedAt) : new Date().toISOString(),
    };
  });

  const bookIds = new Set(books.map((b) => b.id));
  const fragments: ReadingFragment[] = Array.isArray(obj.fragments)
    ? (obj.fragments as Partial<ReadingFragment>[])
        .filter((f) => f.bookId && bookIds.has(f.bookId) && f.quote)
        .map((f, idx) => ({
          id: String(f.id || `frag-imp-${Date.now()}-${idx}`),
          bookId: String(f.bookId),
          quote: String(f.quote),
          page: f.page ? String(f.page) : undefined,
          recordedAt: f.recordedAt ? String(f.recordedAt) : new Date().toISOString().slice(0, 10),
          memo: f.memo ? String(f.memo) : undefined,
          createdAt: f.createdAt ? String(f.createdAt) : new Date().toISOString(),
        }))
    : [];

  const nextSeqCandidate =
    typeof obj.nextSpecimenSeq === 'number' ? Math.floor(obj.nextSpecimenSeq) : maxSeq + 1;

  return {
    version: 1,
    nextSpecimenSeq: Math.max(nextSeqCandidate, maxSeq + 1),
    shelves,
    books,
    fragments,
  };
}
