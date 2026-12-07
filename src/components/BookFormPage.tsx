import { ArrowLeft, ChevronDown, Palette, Plus, RotateCcw, Trash2, Upload, X } from 'lucide-react';
import { useMemo, useRef, useState } from 'react';
import { useArchive } from '../context/ArchiveContext';
import {
  AppRoute,
  BookDraft,
  formatSpecimenNumber,
  ReadingStatus,
  SpineBackgroundMode,
  SpineOrientation,
  SpineTextColorMode,
  STATUS_LABELS,
} from '../types/specimen';
import { compressImageFile, extractDominantColor } from '../utils/imageTools';
import { SPINE_PRESET_SWATCHES } from './SpineCustomizerPanel';
import { SpineVisual } from './SpineVisual';

interface BookFormPageProps {
  bookId?: string;
  initialShelfId?: string;
  onNavigate: (route: AppRoute) => void;
}

const PRESET_GENRES = ['小説・詩歌', '教養', 'メンタル', '創作'];

export function BookFormPage({ bookId, initialShelfId, onNavigate }: BookFormPageProps) {
  const { archive, spineImageUrls, addBook, updateBook, uploadSpineImage, removeSpineImageById } =
    useArchive();
  const existingBook = bookId ? archive.books.find((b) => b.id === bookId) : undefined;
  const isEditing = Boolean(existingBook);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const spineFileInputRef = useRef<HTMLInputElement>(null);

  const [title, setTitle] = useState(existingBook?.title ?? '');
  const [author, setAuthor] = useState(existingBook?.author ?? '');
  const [publisher, setPublisher] = useState(existingBook?.publisher ?? '');
  const [publishedYear, setPublishedYear] = useState(existingBook?.publishedYear ?? '');
  const [isbn, setIsbn] = useState(existingBook?.isbn ?? '');
  const [genre, setGenre] = useState(existingBook?.genre ?? '');
  const [shelfId, setShelfId] = useState(
    existingBook?.shelfId ?? initialShelfId ?? archive.shelves[0]?.id ?? 'shelf-fiction'
  );
  const [coverImage, setCoverImage] = useState<string | undefined>(existingBook?.coverImage);
  const [spineColor, setSpineColor] = useState(existingBook?.spineColor ?? '#181818');
  const [spineOrientation, setSpineOrientation] = useState<SpineOrientation>(
    existingBook?.spineOrientation ?? 'vertical'
  );
  const [spineWidth, setSpineWidth] = useState(existingBook?.spineWidth ?? 38);
  const [spineHeight, setSpineHeight] = useState(existingBook?.spineHeight ?? 252);
  const [spineBackgroundMode, setSpineBackgroundMode] = useState<SpineBackgroundMode>(
    existingBook?.spineBackgroundMode ?? 'color'
  );
  const [spineImageId, setSpineImageId] = useState<string | undefined>(existingBook?.spineImageId);
  const [spineImagePosX, setSpineImagePosX] = useState(existingBook?.spineImagePosX ?? 50);
  const [spineImagePosY, setSpineImagePosY] = useState(existingBook?.spineImagePosY ?? 50);
  const [spineImageScale, setSpineImageScale] = useState(existingBook?.spineImageScale ?? 1);
  const [spineTextColor, setSpineTextColor] = useState<SpineTextColorMode>(
    existingBook?.spineTextColor ?? 'auto'
  );
  const [notes, setNotes] = useState(existingBook?.notes ?? '');

  const [status, setStatus] = useState<ReadingStatus>(existingBook?.status ?? 'WANT_TO_READ');
  const [startedAt, setStartedAt] = useState(existingBook?.startedAt ?? '');
  const [completedAt, setCompletedAt] = useState(existingBook?.completedAt ?? '');
  const [rating, setRating] = useState<number | undefined>(existingBook?.rating);
  const [readingLocation, setReadingLocation] = useState(existingBook?.readingLocation ?? '');
  const [readingDuration, setReadingDuration] = useState(existingBook?.readingDuration ?? '');

  const [afterColor, setAfterColor] = useState(existingBook?.afterColor ?? '#262320');
  const [afterTemperature, setAfterTemperature] = useState<number>(
    existingBook?.afterTemperature ?? 18.0
  );
  const [emotions, setEmotions] = useState<string[]>(existingBook?.emotions ?? []);
  const [emotionInput, setEmotionInput] = useState('');
  const [afterimage, setAfterimage] = useState(existingBook?.afterimage ?? '');
  const [impression, setImpression] = useState(existingBook?.impression ?? '');

  const [formError, setFormError] = useState<string | null>(null);
  const [isProcessingImage, setIsProcessingImage] = useState(false);

  const previewSpecimenNumber = existingBook
    ? existingBook.specimenNumber
    : formatSpecimenNumber(archive.nextSpecimenSeq);

  const suggestedTags = useMemo(() => {
    const set = new Set<string>();
    archive.books.forEach((b) => b.emotions.forEach((t) => set.add(t)));
    return Array.from(set).filter((t) => !emotions.includes(t)).slice(0, 10);
  }, [archive.books, emotions]);

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setFormError(null);
    setIsProcessingImage(true);
    try {
      const compressed = await compressImageFile(file);
      setCoverImage(compressed);
      const extracted = await extractDominantColor(compressed);
      setSpineColor(extracted);
    } catch (err) {
      setFormError(err instanceof Error ? err.message : '画像の処理に失敗しました。');
    } finally {
      setIsProcessingImage(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handleExtractColorFromCover = async () => {
    if (!coverImage) return;
    setIsProcessingImage(true);
    try {
      const extracted = await extractDominantColor(coverImage);
      setSpineColor(extracted);
    } catch (err) {
      setFormError(err instanceof Error ? err.message : '色の抽出に失敗しました。');
    } finally {
      setIsProcessingImage(false);
    }
  };

  const addEmotionTag = (raw: string) => {
    const cleaned = raw.trim().replace(/^#/, '');
    if (!cleaned) return;
    if (!emotions.includes(cleaned)) {
      setEmotions((prev) => [...prev, cleaned]);
    }
    setEmotionInput('');
  };

  const handleSpineImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setFormError(null);
    setIsProcessingImage(true);
    try {
      const nextId = await uploadSpineImage(file, spineImageId);
      setSpineImageId(nextId);
      setSpineBackgroundMode('image');
      setSpineImagePosX(50);
      setSpineImagePosY(50);
      setSpineImageScale(1);
      if (spineTextColor === 'auto') setSpineTextColor('white');
    } catch (err) {
      setFormError(err instanceof Error ? err.message : '背表紙画像の処理に失敗しました。');
    } finally {
      setIsProcessingImage(false);
      if (spineFileInputRef.current) spineFileInputRef.current.value = '';
    }
  };

  const handleRemoveSpineImage = async () => {
    const oldId = spineImageId;
    setSpineImageId(undefined);
    setSpineBackgroundMode('color');
    setSpineImagePosX(50);
    setSpineImagePosY(50);
    setSpineImageScale(1);
    if (oldId && oldId !== existingBook?.spineImageId) {
      await removeSpineImageById(oldId);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    if (!title.trim()) {
      setFormError('書名を入力してください。');
      return;
    }
    if (!author.trim()) {
      setFormError('著者名を入力してください。');
      return;
    }

    const draft: BookDraft = {
      title: title.trim(),
      author: author.trim(),
      publisher: publisher.trim() || undefined,
      publishedYear: publishedYear.trim() || undefined,
      isbn: isbn.trim() || undefined,
      genre: genre.trim() || undefined,
      coverImage,
      spineColor,
      spineOrientation,
      spineWidth,
      spineHeight,
      spineBackgroundMode,
      spineImageId,
      spineImagePosX,
      spineImagePosY,
      spineImageScale,
      spineTextColor,
      shelfId,
      notes: notes.trim() || undefined,
      status,
      startedAt: startedAt || undefined,
      completedAt: completedAt || undefined,
      rating,
      readingLocation: readingLocation.trim() || undefined,
      readingDuration: readingDuration.trim() || undefined,
      afterColor,
      afterTemperature,
      emotions,
      afterimage: afterimage.trim(),
      impression: impression.trim(),
    };

    if (isEditing && existingBook) {
      const ok = updateBook(existingBook.id, draft);
      if (ok) {
        onNavigate({ page: 'DETAIL', bookId: existingBook.id });
      }
    } else {
      const created = addBook(draft);
      if (created) {
        onNavigate({ page: 'DETAIL', bookId: created.id });
      }
    }
  };

  const spineImageUrl = spineImageId ? spineImageUrls[spineImageId] : undefined;

  const temperatureMood =
    afterTemperature <= 8
      ? 'COLD / 凛とした冷気'
      : afterTemperature <= 17
        ? 'COOL / 静謐・薄明'
        : afterTemperature <= 26
          ? 'TEMPERATE / 穏やかな体温'
          : 'WARM / 熱・余燼';

  return (
    <div className="max-w-[1140px] mx-auto px-5 sm:px-8 lg:px-12 py-10 sm:py-14">
      {/* Top Navigation & Title */}
      <div className="mb-10 pb-6 border-b border-[#111111] flex flex-wrap items-end justify-between gap-4">
        <div>
          <button
            type="button"
            onClick={() =>
              isEditing && existingBook
                ? onNavigate({ page: 'DETAIL', bookId: existingBook.id })
                : onNavigate({ page: 'HOME' })
            }
            className="inline-flex items-center gap-2 font-mono text-xs tracking-[0.12em] text-[#777777] hover:text-[#111111] mb-4 cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            {isEditing ? 'BACK TO SPECIMEN' : 'BACK TO COLLECTION'}
          </button>
          <p className="font-mono text-xs tracking-[0.16em] text-[#777777] uppercase mb-1">
            {previewSpecimenNumber} {isEditing ? '· EDIT RECORD' : '· NEW ACCESSION'}
          </p>
          <h1 className="text-3xl sm:text-4xl font-bold tracking-[-0.03em] text-[#111111]">
            {isEditing ? '標本記録を編集する' : '新しい標本を登録する'}
          </h1>
        </div>
      </div>

      {formError && (
        <div
          role="alert"
          className="mb-8 border border-[#991B1B] bg-[#FFFFFF] px-5 py-4 text-sm text-[#991B1B]"
        >
          {formError}
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-14">
        {/* SECTION 01: BASIC INFORMATION & COVER / SPINE */}
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12">
          <div className="lg:col-span-4">
            <p className="font-mono text-[11px] tracking-[0.16em] text-[#777777] uppercase mb-2">
              01. BASIC & PHYSICAL SPECIMEN
            </p>
            <h2 className="text-xl font-bold text-[#111111] mb-3">書誌情報と装丁</h2>
            <p className="text-xs leading-relaxed text-[#777777] mb-6">
              登録時に標本番号が自動で採番されます。表紙画像をアップロードすると自動的に軽量圧縮され、背表紙の色彩も抽出できます。
            </p>

            {/* Live Graphic Spine Preview */}
            <div className="border border-[#D0D0D0] bg-[#FFFFFF] p-6 flex flex-col items-center">
              <p className="font-mono text-[10px] tracking-[0.14em] text-[#777777] uppercase mb-5 self-start">
                SPINE PREVIEW
              </p>
              <div className="h-[290px] flex items-end justify-center border-b border-[#111111] w-full pb-0.5">
                <SpineVisual
                  book={{
                    specimenSeq: existingBook?.specimenSeq ?? archive.nextSpecimenSeq,
                    specimenNumber: previewSpecimenNumber,
                    title: title || '書名未入力',
                    author: author || '',
                    spineColor,
                    spineOrientation,
                    spineWidth,
                    spineHeight,
                    spineBackgroundMode,
                    spineImageId,
                    spineImagePosX,
                    spineImagePosY,
                    spineImageScale,
                    spineTextColor,
                    afterColor,
                  }}
                  spineImageUrl={spineImageUrl}
                  scale={0.8}
                />
              </div>
              <span className="font-mono text-[10px] text-[#777777] tabular-nums mt-2">
                {spineWidth} × {spineHeight} px
              </span>
            </div>
          </div>

          <div className="lg:col-span-8 bg-[#FFFFFF] border border-[#D0D0D0] p-6 sm:p-8 space-y-6">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
              <div className="sm:col-span-2">
                <label className="block font-mono text-[10px] tracking-[0.14em] text-[#777777] uppercase mb-1.5">
                  TITLE / 書名 *
                </label>
                <input
                  type="text"
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="例：陰翳礼讃"
                  className="w-full px-3.5 py-2.5 text-sm border border-[#D0D0D0] bg-[#F5F5F2] focus:border-[#111111] focus:bg-[#FFFFFF] outline-none"
                />
              </div>

              <div>
                <label className="block font-mono text-[10px] tracking-[0.14em] text-[#777777] uppercase mb-1.5">
                  AUTHOR / 著者名 *
                </label>
                <input
                  type="text"
                  required
                  value={author}
                  onChange={(e) => setAuthor(e.target.value)}
                  placeholder="例：谷崎潤一郎"
                  className="w-full px-3.5 py-2.5 text-sm border border-[#D0D0D0] bg-[#F5F5F2] focus:border-[#111111] focus:bg-[#FFFFFF] outline-none"
                />
              </div>

              <div>
                <label className="block font-mono text-[10px] tracking-[0.14em] text-[#777777] uppercase mb-1.5">
                  GENRE / ジャンル
                </label>
                <input
                  type="text"
                  value={genre}
                  onChange={(e) => setGenre(e.target.value)}
                  placeholder="例：小説・詩歌、教養、メンタル、創作"
                  className="w-full px-3.5 py-2.5 text-sm border border-[#D0D0D0] bg-[#F5F5F2] focus:border-[#111111] focus:bg-[#FFFFFF] outline-none"
                />
                <div className="mt-1.5 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[11px] text-[#777777]">
                  <span>分類候補：</span>
                  {PRESET_GENRES.map((preset) => (
                    <button
                      key={preset}
                      type="button"
                      onClick={() => setGenre(preset)}
                      className={`underline cursor-pointer hover:text-[#111111] ${
                        genre === preset ? 'text-[#111111] font-medium' : ''
                      }`}
                    >
                      {preset}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block font-mono text-[10px] tracking-[0.14em] text-[#777777] uppercase mb-1.5">
                  PUBLISHER / 出版社
                </label>
                <input
                  type="text"
                  value={publisher}
                  onChange={(e) => setPublisher(e.target.value)}
                  placeholder="例：中央公論新社"
                  className="w-full px-3.5 py-2.5 text-sm border border-[#D0D0D0] bg-[#F5F5F2] focus:border-[#111111] focus:bg-[#FFFFFF] outline-none"
                />
              </div>

              <div>
                <label className="block font-mono text-[10px] tracking-[0.14em] text-[#777777] uppercase mb-1.5">
                  PUBLISHED YEAR / 出版年
                </label>
                <input
                  type="text"
                  value={publishedYear}
                  onChange={(e) => setPublishedYear(e.target.value)}
                  placeholder="例：1933"
                  className="w-full px-3.5 py-2.5 text-sm font-mono border border-[#D0D0D0] bg-[#F5F5F2] focus:border-[#111111] focus:bg-[#FFFFFF] outline-none"
                />
              </div>

              <div>
                <label className="block font-mono text-[10px] tracking-[0.14em] text-[#777777] uppercase mb-1.5">
                  ISBN
                </label>
                <input
                  type="text"
                  value={isbn}
                  onChange={(e) => setIsbn(e.target.value)}
                  placeholder="例：978-4122024724"
                  className="w-full px-3.5 py-2.5 text-sm font-mono border border-[#D0D0D0] bg-[#F5F5F2] focus:border-[#111111] focus:bg-[#FFFFFF] outline-none"
                />
              </div>

              <div>
                <label className="block font-mono text-[10px] tracking-[0.14em] text-[#777777] uppercase mb-1.5">
                  SHELF / 格納する書架
                </label>
                <div className="relative">
                  <select
                    value={shelfId}
                    onChange={(e) => setShelfId(e.target.value)}
                    className="w-full appearance-none pl-3.5 pr-10 py-2.5 text-sm border border-[#D0D0D0] bg-[#F5F5F2] focus:border-[#111111] focus:bg-[#FFFFFF] outline-none cursor-pointer"
                  >
                    {archive.shelves.map((shelf) => (
                      <option key={shelf.id} value={shelf.id}>
                        {shelf.name}
                      </option>
                    ))}
                  </select>
                  <ChevronDown className="w-3.5 h-3.5 text-[#111111] pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2" />
                </div>
              </div>
            </div>

            {/* Cover Upload */}
            <div className="pt-4 border-t border-[#EFEFEB]">
              <label className="block font-mono text-[10px] tracking-[0.14em] text-[#777777] uppercase mb-2">
                COVER IMAGE / 表紙画像
              </label>
              <div className="flex flex-wrap items-start gap-5">
                {coverImage ? (
                  <div className="relative w-28 border border-[#D0D0D0] bg-[#F5F5F2] p-1.5">
                    <img
                      src={coverImage}
                      alt="表紙プレビュー"
                      referrerPolicy="no-referrer"
                      className="w-full h-auto block object-cover"
                    />
                    <button
                      type="button"
                      onClick={() => setCoverImage(undefined)}
                      aria-label="表紙画像を削除"
                      className="absolute -top-2 -right-2 w-6 h-6 bg-[#111111] text-[#FFFFFF] flex items-center justify-center cursor-pointer"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ) : null}

                <div className="flex flex-col gap-2.5">
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/*"
                    onChange={handleImageUpload}
                    className="hidden"
                    id="cover-upload-input"
                  />
                  <label
                    htmlFor="cover-upload-input"
                    className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium border border-[#111111] bg-[#FFFFFF] text-[#111111] hover:bg-[#111111] hover:text-[#FFFFFF] cursor-pointer transition-colors"
                  >
                    <Upload className="w-3.5 h-3.5" />
                    {isProcessingImage
                      ? '処理中...'
                      : coverImage
                        ? '別の表紙画像に変更'
                        : '表紙画像をアップロード'}
                  </label>
                  {coverImage && (
                    <button
                      type="button"
                      onClick={handleExtractColorFromCover}
                      disabled={isProcessingImage}
                      className="inline-flex items-center gap-2 px-4 py-2 text-xs border border-[#D0D0D0] bg-[#F5F5F2] hover:border-[#111111] cursor-pointer"
                    >
                      <Palette className="w-3.5 h-3.5" />
                      書影から背表紙カラーを自動抽出
                    </button>
                  )}
                  <p className="text-[11px] text-[#777777]">
                    画像は保存容量に合わせて自動的に最適化圧縮されます。未登録でも美しい組版表紙が生成されます。
                  </p>
                </div>
              </div>
            </div>

            {/* Spine Design Controls */}
            <div className="pt-5 border-t border-[#EFEFEB] space-y-6">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <label className="font-mono text-[10px] tracking-[0.14em] text-[#777777] uppercase">
                  SPINE DESIGN / 背表紙カスタマイズ
                </label>
                <div className="inline-flex border border-[#111111]">
                  <button
                    type="button"
                    onClick={() => setSpineBackgroundMode('color')}
                    className={`px-4 py-1.5 text-xs cursor-pointer ${
                      spineBackgroundMode === 'color'
                        ? 'bg-[#111111] text-[#FFFFFF]'
                        : 'bg-[#FFFFFF] text-[#777777]'
                    }`}
                  >
                    単色
                  </button>
                  <button
                    type="button"
                    onClick={() => setSpineBackgroundMode('image')}
                    className={`px-4 py-1.5 text-xs cursor-pointer ${
                      spineBackgroundMode === 'image'
                        ? 'bg-[#111111] text-[#FFFFFF]'
                        : 'bg-[#FFFFFF] text-[#777777]'
                    }`}
                  >
                    画像
                  </button>
                </div>
              </div>

              {spineBackgroundMode === 'color' ? (
                <div className="space-y-3">
                  <div className="flex flex-wrap items-center gap-3">
                    <input
                      type="color"
                      value={spineColor}
                      onChange={(e) => setSpineColor(e.target.value.toUpperCase())}
                      className="w-11 h-10 border border-[#D0D0D0] p-0.5 bg-[#FFFFFF] cursor-pointer"
                    />
                    <input
                      type="text"
                      value={spineColor}
                      onChange={(e) => setSpineColor(e.target.value)}
                      className="w-28 px-2.5 py-2 font-mono text-xs border border-[#D0D0D0] bg-[#F5F5F2] uppercase"
                    />
                    <div className="flex flex-wrap gap-1.5">
                      {SPINE_PRESET_SWATCHES.map((swatch) => (
                        <button
                          key={swatch}
                          type="button"
                          onClick={() => setSpineColor(swatch)}
                          className={`w-5 h-5 border cursor-pointer ${
                            spineColor.toUpperCase() === swatch.toUpperCase()
                              ? 'border-[#111111] ring-1 ring-[#111111] ring-offset-1'
                              : 'border-[#D0D0D0]'
                          }`}
                          style={{ backgroundColor: swatch }}
                          aria-label={`背表紙カラー ${swatch}`}
                        />
                      ))}
                    </div>
                  </div>
                </div>
              ) : (
                <div className="space-y-4 border border-[#D0D0D0] bg-[#F5F5F2] p-4">
                  <input
                    ref={spineFileInputRef}
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    onChange={handleSpineImageUpload}
                    className="hidden"
                    id="form-spine-img-input"
                  />
                  <div className="flex flex-wrap items-center gap-2.5">
                    <label
                      htmlFor="form-spine-img-input"
                      className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium border border-[#111111] bg-[#FFFFFF] text-[#111111] hover:bg-[#111111] hover:text-[#FFFFFF] cursor-pointer"
                    >
                      <Upload className="w-3.5 h-3.5" />
                      {spineImageUrl ? '背表紙画像を変更' : '背表紙画像をアップロード（JPG/PNG/WEBP）'}
                    </label>
                    {spineImageUrl && (
                      <button
                        type="button"
                        onClick={handleRemoveSpineImage}
                        className="inline-flex items-center gap-1 px-3 py-2 text-xs border border-[#D0D0D0] bg-[#FFFFFF] text-[#777777] hover:text-[#991B1B] cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        削除
                      </button>
                    )}
                  </div>

                  {spineImageUrl && (
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-1">
                      <div>
                        <span className="block font-mono text-[10px] text-[#555555] mb-1">
                          ZOOM: {Math.round(spineImageScale * 100)}%
                        </span>
                        <input
                          type="range"
                          min={1}
                          max={3}
                          step={0.05}
                          value={spineImageScale}
                          onChange={(e) => setSpineImageScale(Number(e.target.value))}
                          className="w-full accent-[#111111]"
                        />
                      </div>
                      <div>
                        <span className="block font-mono text-[10px] text-[#555555] mb-1">
                          POS X: {spineImagePosX}%
                        </span>
                        <input
                          type="range"
                          min={0}
                          max={100}
                          value={spineImagePosX}
                          onChange={(e) => setSpineImagePosX(Number(e.target.value))}
                          className="w-full accent-[#111111]"
                        />
                      </div>
                      <div>
                        <span className="block font-mono text-[10px] text-[#555555] mb-1">
                          POS Y: {spineImagePosY}%
                        </span>
                        <input
                          type="range"
                          min={0}
                          max={100}
                          value={spineImagePosY}
                          onChange={(e) => setSpineImagePosY(Number(e.target.value))}
                          className="w-full accent-[#111111]"
                        />
                      </div>
                      <div className="sm:col-span-3 flex justify-end">
                        <button
                          type="button"
                          onClick={() => {
                            setSpineImagePosX(50);
                            setSpineImagePosY(50);
                            setSpineImageScale(1);
                          }}
                          className="inline-flex items-center gap-1 text-[11px] text-[#777777] hover:text-[#111111] underline cursor-pointer"
                        >
                          <RotateCcw className="w-3 h-3" />
                          トリミング位置をリセット
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                <div>
                  <label className="block font-mono text-[10px] tracking-[0.14em] text-[#777777] uppercase mb-2">
                    SPINE TEXT COLOR / 背表紙の文字色
                  </label>
                  <div className="grid grid-cols-3 border border-[#D0D0D0]">
                    {(
                      [
                        { value: 'auto', label: '自動' },
                        { value: 'white', label: '白' },
                        { value: 'black', label: '黒' },
                      ] as { value: SpineTextColorMode; label: string }[]
                    ).map((opt) => (
                      <button
                        key={opt.value}
                        type="button"
                        onClick={() => setSpineTextColor(opt.value)}
                        className={`py-2 text-xs cursor-pointer ${
                          spineTextColor === opt.value
                            ? 'bg-[#111111] text-[#FFFFFF] font-medium'
                            : 'bg-[#FFFFFF] text-[#555555]'
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="block font-mono text-[10px] tracking-[0.14em] text-[#777777] uppercase mb-2">
                    SPINE TEXT ORIENTATION / 背表紙の文字組
                  </label>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => setSpineOrientation('vertical')}
                      className={`flex-1 py-2 text-xs border cursor-pointer ${
                        spineOrientation === 'vertical'
                          ? 'bg-[#111111] text-[#FFFFFF] border-[#111111]'
                          : 'bg-[#FFFFFF] text-[#111111] border-[#D0D0D0]'
                      }`}
                    >
                      縦組（英語のみ横向き）
                    </button>
                    <button
                      type="button"
                      onClick={() => setSpineOrientation('horizontal')}
                      className={`flex-1 py-2 text-xs border cursor-pointer ${
                        spineOrientation === 'horizontal'
                          ? 'bg-[#111111] text-[#FFFFFF] border-[#111111]'
                          : 'bg-[#FFFFFF] text-[#111111] border-[#D0D0D0]'
                      }`}
                    >
                      横向き（全体を90°回転）
                    </button>
                  </div>
                </div>

                <div>
                  <label className="block font-mono text-[10px] tracking-[0.14em] text-[#777777] uppercase mb-1.5">
                    SPINE WIDTH / 背幅: {spineWidth}px
                  </label>
                  <input
                    type="range"
                    min={28}
                    max={64}
                    value={spineWidth}
                    onChange={(e) => setSpineWidth(Number(e.target.value))}
                    className="w-full accent-[#111111]"
                  />
                </div>

                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <label className="font-mono text-[10px] tracking-[0.14em] text-[#777777] uppercase">
                      SPINE HEIGHT / 背表紙の高さ
                    </label>
                    <div className="flex items-center gap-1">
                      <input
                        type="number"
                        min={170}
                        max={340}
                        value={spineHeight}
                        onChange={(e) => {
                          const v = parseInt(e.target.value, 10);
                          if (!Number.isNaN(v)) {
                            setSpineHeight(Math.max(170, Math.min(340, v)));
                          }
                        }}
                        className="w-16 px-2 py-0.5 text-right font-mono text-xs border border-[#D0D0D0] bg-[#F5F5F2] tabular-nums"
                      />
                      <span className="font-mono text-[10px] text-[#777777]">px</span>
                    </div>
                  </div>
                  <input
                    type="range"
                    min={170}
                    max={340}
                    value={spineHeight}
                    onChange={(e) => setSpineHeight(Number(e.target.value))}
                    className="w-full accent-[#111111]"
                  />
                </div>
              </div>
            </div>

            <div>
              <label className="block font-mono text-[10px] tracking-[0.14em] text-[#777777] uppercase mb-1.5">
                ARCHIVE MEMO / 書籍メモ
              </label>
              <textarea
                rows={2}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="版型、入手経路、装丁についての覚書など"
                className="w-full px-3.5 py-2.5 text-sm border border-[#D0D0D0] bg-[#F5F5F2] focus:border-[#111111] focus:bg-[#FFFFFF] outline-none"
              />
            </div>
          </div>
        </section>

        {/* SECTION 02: READING RECORD */}
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 pt-10 border-t border-[#D0D0D0]">
          <div className="lg:col-span-4">
            <p className="font-mono text-[11px] tracking-[0.16em] text-[#777777] uppercase mb-2">
              02. READING LOG
            </p>
            <h2 className="text-xl font-bold text-[#111111] mb-3">読書記録</h2>
            <p className="text-xs leading-relaxed text-[#777777]">
              現在の読書ステータス、読み始めた日・読了日、読んだ場所や時間の経過を記録します。
            </p>
          </div>

          <div className="lg:col-span-8 bg-[#FFFFFF] border border-[#D0D0D0] p-6 sm:p-8 space-y-6">
            <div>
              <label className="block font-mono text-[10px] tracking-[0.14em] text-[#777777] uppercase mb-2">
                READING STATUS / 読書ステータス
              </label>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                {(['WANT_TO_READ', 'READING', 'COMPLETED', 'PAUSED'] as ReadingStatus[]).map(
                  (st) => (
                    <button
                      key={st}
                      type="button"
                      onClick={() => setStatus(st)}
                      className={`py-2.5 px-3 text-center border cursor-pointer transition-colors ${
                        status === st
                          ? 'bg-[#111111] text-[#FFFFFF] border-[#111111]'
                          : 'bg-[#F5F5F2] text-[#111111] border-[#D0D0D0] hover:border-[#111111]'
                      }`}
                    >
                      <span className="block font-mono text-[10px] tracking-wider">
                        {STATUS_LABELS[st].en}
                      </span>
                      <span className="block text-[11px] opacity-80 mt-0.5">
                        {STATUS_LABELS[st].ja}
                      </span>
                    </button>
                  )
                )}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
              <div>
                <label className="block font-mono text-[10px] tracking-[0.14em] text-[#777777] uppercase mb-1.5">
                  STARTED DATE / 読み始めた日
                </label>
                <input
                  type="date"
                  value={startedAt}
                  onChange={(e) => setStartedAt(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-sm font-mono border border-[#D0D0D0] bg-[#F5F5F2] focus:border-[#111111] focus:bg-[#FFFFFF] outline-none"
                />
              </div>

              <div>
                <label className="block font-mono text-[10px] tracking-[0.14em] text-[#777777] uppercase mb-1.5">
                  COMPLETED DATE / 読了日
                </label>
                <input
                  type="date"
                  value={completedAt}
                  onChange={(e) => setCompletedAt(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-sm font-mono border border-[#D0D0D0] bg-[#F5F5F2] focus:border-[#111111] focus:bg-[#FFFFFF] outline-none"
                />
              </div>

              <div>
                <label className="block font-mono text-[10px] tracking-[0.14em] text-[#777777] uppercase mb-1.5">
                  READING LOCATION / 読書した場所
                </label>
                <input
                  type="text"
                  value={readingLocation}
                  onChange={(e) => setReadingLocation(e.target.value)}
                  placeholder="例：朝の喫茶店、夜の自室"
                  className="w-full px-3.5 py-2.5 text-sm border border-[#D0D0D0] bg-[#F5F5F2] focus:border-[#111111] focus:bg-[#FFFFFF] outline-none"
                />
              </div>

              <div>
                <label className="block font-mono text-[10px] tracking-[0.14em] text-[#777777] uppercase mb-1.5">
                  READING TIME / 読書時間（任意）
                </label>
                <input
                  type="text"
                  value={readingDuration}
                  onChange={(e) => setReadingDuration(e.target.value)}
                  placeholder="例：6時間30分 / 5日間"
                  className="w-full px-3.5 py-2.5 text-sm border border-[#D0D0D0] bg-[#F5F5F2] focus:border-[#111111] focus:bg-[#FFFFFF] outline-none"
                />
              </div>
            </div>

            <div>
              <label className="block font-mono text-[10px] tracking-[0.14em] text-[#777777] uppercase mb-2">
                RATING / 評価（任意）
              </label>
              <div className="flex items-center gap-2">
                {[1, 2, 3, 4, 5].map((n) => (
                  <button
                    key={n}
                    type="button"
                    onClick={() => setRating(rating === n ? undefined : n)}
                    className={`w-9 h-9 font-mono text-xs border cursor-pointer transition-colors ${
                      rating && rating >= n
                        ? 'bg-[#111111] text-[#FFFFFF] border-[#111111]'
                        : 'bg-[#F5F5F2] text-[#777777] border-[#D0D0D0] hover:border-[#111111]'
                    }`}
                  >
                    {n}
                  </button>
                ))}
                {rating && (
                  <button
                    type="button"
                    onClick={() => setRating(undefined)}
                    className="ml-2 text-xs text-[#777777] hover:text-[#111111] underline cursor-pointer"
                  >
                    評価を外す
                  </button>
                )}
              </div>
            </div>
          </div>
        </section>

        {/* SECTION 03: SENSORY & EMOTIONAL SPECIMEN RECORD */}
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 pt-10 border-t border-[#D0D0D0]">
          <div className="lg:col-span-4">
            <p className="font-mono text-[11px] tracking-[0.16em] text-[#777777] uppercase mb-2">
              03. SENSORY AFTERIMAGE
            </p>
            <h2 className="text-xl font-bold text-[#111111] mb-3">読後の感情・印象</h2>
            <p className="text-xs leading-relaxed text-[#777777]">
              本を閉じた直後に残る「色」「温度」「感情」「残像」を採集し、一冊だけの感覚標本として定着させます。
            </p>
          </div>

          <div className="lg:col-span-8 bg-[#FFFFFF] border border-[#D0D0D0] p-6 sm:p-8 space-y-7">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
              {/* Post-reading Color */}
              <div>
                <label className="block font-mono text-[10px] tracking-[0.14em] text-[#777777] uppercase mb-2">
                  AFTER-READING COLOR / 読後の色
                </label>
                <div className="flex items-center gap-3">
                  <input
                    type="color"
                    value={afterColor}
                    onChange={(e) => setAfterColor(e.target.value)}
                    className="w-12 h-11 border border-[#D0D0D0] p-0.5 bg-[#FFFFFF] cursor-pointer"
                  />
                  <div>
                    <input
                      type="text"
                      value={afterColor}
                      onChange={(e) => setAfterColor(e.target.value)}
                      className="w-28 px-2.5 py-1.5 font-mono text-xs border border-[#D0D0D0] bg-[#F5F5F2] uppercase block"
                    />
                    <span className="text-[11px] text-[#777777] mt-1 block">
                      読後感を表す固有色
                    </span>
                  </div>
                </div>
              </div>

              {/* Post-reading Temperature */}
              <div>
                <div className="flex items-baseline justify-between mb-2">
                  <label className="font-mono text-[10px] tracking-[0.14em] text-[#777777] uppercase">
                    TEMPERATURE / 読後の温度
                  </label>
                  <span className="font-mono text-base font-medium text-[#111111] tabular-nums">
                    {afterTemperature.toFixed(1)}°C
                  </span>
                </div>
                <input
                  type="range"
                  min={-10}
                  max={45}
                  step={0.5}
                  value={afterTemperature}
                  onChange={(e) => setAfterTemperature(Number(e.target.value))}
                  className="w-full accent-[#111111]"
                />
                <div className="flex justify-between font-mono text-[10px] text-[#777777] mt-1">
                  <span>-10.0°C</span>
                  <span>{temperatureMood}</span>
                  <span>+45.0°C</span>
                </div>
              </div>
            </div>

            {/* Emotion Tags */}
            <div>
              <label className="block font-mono text-[10px] tracking-[0.14em] text-[#777777] uppercase mb-2">
                EMOTIONS / 読後の感情タグ
              </label>
              <div className="flex gap-2 mb-3">
                <input
                  type="text"
                  value={emotionInput}
                  onChange={(e) => setEmotionInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      addEmotionTag(emotionInput);
                    }
                  }}
                  placeholder="例：静謐、喪失、透明感（Enterで追加）"
                  className="flex-1 px-3.5 py-2 text-sm border border-[#D0D0D0] bg-[#F5F5F2] focus:border-[#111111] focus:bg-[#FFFFFF] outline-none"
                />
                <button
                  type="button"
                  onClick={() => addEmotionTag(emotionInput)}
                  className="px-4 py-2 text-xs font-medium border border-[#111111] bg-[#FFFFFF] text-[#111111] hover:bg-[#111111] hover:text-[#FFFFFF] cursor-pointer inline-flex items-center gap-1"
                >
                  <Plus className="w-3.5 h-3.5" />
                  追加
                </button>
              </div>

              {emotions.length > 0 && (
                <div className="flex flex-wrap gap-3 mb-3 py-2 border-y border-[#EFEFEB]">
                  {emotions.map((tag) => (
                    <span
                      key={tag}
                      className="inline-flex items-center gap-1.5 text-xs text-[#111111]"
                    >
                      <span>#{tag}</span>
                      <button
                        type="button"
                        onClick={() => setEmotions((prev) => prev.filter((t) => t !== tag))}
                        aria-label={`${tag} を削除`}
                        className="text-[#777777] hover:text-[#111111] cursor-pointer"
                      >
                        <X className="w-3 h-3" />
                      </button>
                    </span>
                  ))}
                </div>
              )}

              {suggestedTags.length > 0 && (
                <div className="flex flex-wrap items-center gap-2 text-[11px] text-[#777777]">
                  <span>既存のタグから追加：</span>
                  {suggestedTags.map((tag) => (
                    <button
                      key={tag}
                      type="button"
                      onClick={() => addEmotionTag(tag)}
                      className="underline hover:text-[#111111] cursor-pointer"
                    >
                      #{tag}
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Afterimage */}
            <div>
              <label className="block font-mono text-[10px] tracking-[0.14em] text-[#777777] uppercase mb-1.5">
                AFTERIMAGE / 読後に残ったイメージ
              </label>
              <input
                type="text"
                value={afterimage}
                onChange={(e) => setAfterimage(e.target.value)}
                placeholder="例：冬の午後に障子越しに差し込む淡い光と、漆の黒"
                className="w-full px-3.5 py-2.5 text-sm border border-[#D0D0D0] bg-[#F5F5F2] focus:border-[#111111] focus:bg-[#FFFFFF] outline-none"
              />
            </div>

            {/* Impression */}
            <div>
              <label className="block font-mono text-[10px] tracking-[0.14em] text-[#777777] uppercase mb-1.5">
                IMPRESSION / 自由記述の感想
              </label>
              <textarea
                rows={5}
                value={impression}
                onChange={(e) => setImpression(e.target.value)}
                placeholder="読書を通じて感じたこと、思考の変化、この本と過ごした時間について自由に記述してください。"
                className="w-full px-3.5 py-3 text-sm leading-relaxed border border-[#D0D0D0] bg-[#F5F5F2] focus:border-[#111111] focus:bg-[#FFFFFF] outline-none"
              />
            </div>
          </div>
        </section>

        {/* Submit Footer */}
        <div className="pt-8 border-t border-[#111111] flex flex-wrap items-center justify-end gap-4">
          <button
            type="button"
            onClick={() =>
              isEditing && existingBook
                ? onNavigate({ page: 'DETAIL', bookId: existingBook.id })
                : onNavigate({ page: 'HOME' })
            }
            className="px-6 py-3 text-xs font-medium tracking-[0.1em] border border-[#D0D0D0] bg-[#FFFFFF] text-[#111111] hover:border-[#111111] cursor-pointer"
          >
            キャンセル
          </button>
          <button
            type="submit"
            className="px-8 py-3 text-xs font-medium tracking-[0.12em] bg-[#111111] text-[#F5F5F2] hover:bg-[#2E2E2E] cursor-pointer"
          >
            {isEditing ? '変更を保存する' : '標本としてアーカイブに登録する'}
          </button>
        </div>
      </form>
    </div>
  );
}
