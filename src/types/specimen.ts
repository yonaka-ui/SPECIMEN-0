export type ReadingStatus = 'WANT_TO_READ' | 'READING' | 'COMPLETED' | 'PAUSED';

export type SpineOrientation = 'vertical' | 'horizontal';

export type SpineBackgroundMode = 'color' | 'image';

export type SpineTextColorMode = 'auto' | 'white' | 'black';

export type ViewMode = 'SHELF' | 'GALLERY' | 'INDEX';

export type SortOption =
  | 'custom_order'
  | 'specimen_asc'
  | 'specimen_desc'
  | 'completed_desc'
  | 'added_desc'
  | 'title_asc';

export type AppRoute =
  | { page: 'HOME' }
  | { page: 'DETAIL'; bookId: string }
  | { page: 'ADD'; initialShelfId?: string }
  | { page: 'EDIT'; bookId: string }
  | { page: 'FRAGMENTS'; filterBookId?: string }
  | { page: 'ARCHIVE' };

export interface ShelfSection {
  id: string;
  name: string;
  subtitle?: string;
  order: number;
}

export interface BookSpecimen {
  id: string;
  specimenSeq: number;
  specimenNumber: string; // e.g. "SPECIMEN No.001" - immutable once assigned
  title: string;
  author: string;
  publisher?: string;
  publishedYear?: string;
  isbn?: string;
  genre?: string;
  coverImage?: string;
  spineColor: string;
  spineOrientation: SpineOrientation;
  spineWidth: number; // 28 - 64 px
  spineHeight: number; // 170 - 340 px
  spineBackgroundMode?: SpineBackgroundMode;
  spineImageId?: string; // IndexedDB key
  spineImagePosX?: number; // 0 - 100 %
  spineImagePosY?: number; // 0 - 100 %
  spineImageScale?: number; // 1.0 - 3.0
  spineTextColor?: SpineTextColorMode;
  shelfId: string;
  orderIndex: number;
  notes?: string;

  // Reading metadata
  status: ReadingStatus;
  startedAt?: string;
  completedAt?: string;
  rating?: number; // 1 - 5
  readingLocation?: string;
  readingDuration?: string;

  // Sensory & Emotional Specimen Record
  afterColor: string;
  afterTemperature: number; // -10.0 to 45.0 °C
  emotions: string[];
  afterimage: string;
  impression: string;

  createdAt: string;
  updatedAt: string;
}

export interface ReadingFragment {
  id: string;
  bookId: string;
  quote: string;
  page?: string;
  recordedAt: string;
  memo?: string;
  createdAt: string;
}

export interface ArchiveState {
  version: number;
  nextSpecimenSeq: number;
  shelves: ShelfSection[];
  books: BookSpecimen[];
  fragments: ReadingFragment[];
}

export interface BookDraft {
  title: string;
  author: string;
  publisher?: string;
  publishedYear?: string;
  isbn?: string;
  genre?: string;
  coverImage?: string;
  spineColor: string;
  spineOrientation: SpineOrientation;
  spineWidth: number;
  spineHeight: number;
  spineBackgroundMode?: SpineBackgroundMode;
  spineImageId?: string;
  spineImagePosX?: number;
  spineImagePosY?: number;
  spineImageScale?: number;
  spineTextColor?: SpineTextColorMode;
  shelfId: string;
  notes?: string;
  status: ReadingStatus;
  startedAt?: string;
  completedAt?: string;
  rating?: number;
  readingLocation?: string;
  readingDuration?: string;
  afterColor: string;
  afterTemperature: number;
  emotions: string[];
  afterimage: string;
  impression: string;
}

export const STATUS_LABELS: Record<ReadingStatus, { en: string; ja: string }> = {
  WANT_TO_READ: { en: 'WANT TO READ', ja: '読みたい' },
  READING: { en: 'READING', ja: '読書中' },
  COMPLETED: { en: 'COMPLETED', ja: '読了' },
  PAUSED: { en: 'PAUSED', ja: '中断' },
};

export function formatSpecimenNumber(seq: number): string {
  return `SPECIMEN No.${String(seq).padStart(3, '0')}`;
}
