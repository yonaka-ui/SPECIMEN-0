import { ArrowLeft, ArrowRight, Check, ChevronDown, Move, Palette, RotateCcw, Trash2, Upload } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { useArchive } from '../context/ArchiveContext';
import {
  BookDraft,
  BookSpecimen,
  ShelfSection,
  SpineBackgroundMode,
  SpineOrientation,
  SpineTextColorMode,
} from '../types/specimen';
import { extractDominantColor } from '../utils/imageTools';
import { SpineVisual } from './SpineVisual';

export const SPINE_PRESET_SWATCHES = [
  '#181818',
  '#F2EFE9',
  '#4A5D6E',
  '#B34227',
  '#2F3331',
  '#7A6B53',
  '#2B3A2E',
  '#8C7A6B',
  '#C9C5BA',
  '#3A2E39',
];

interface SpineCustomizerPanelProps {
  book: BookSpecimen;
  shelves: ShelfSection[];
  onChange: (patch: Partial<BookDraft>) => void;
  onReorder?: (direction: 'left' | 'right') => void;
  onMoveShelf?: (targetShelfId: string) => void;
  onOpenDetail?: () => void;
  onClose?: () => void;
}

export function SpineCustomizerPanel({
  book,
  shelves,
  onChange,
  onReorder,
  onMoveShelf,
  onOpenDetail,
  onClose,
}: SpineCustomizerPanelProps) {
  const { spineImageUrls, uploadSpineImage, removeSpineImageById } = useArchive();

  const fileInputRef = useRef<HTMLInputElement>(null);
  const cropAreaRef = useRef<HTMLDivElement>(null);
  const dragStateRef = useRef<{
    active: boolean;
    startX: number;
    startY: number;
    origPosX: number;
    origPosY: number;
  }>({ active: false, startX: 0, startY: 0, origPosX: 50, origPosY: 50 });

  const [hexInput, setHexInput] = useState(book.spineColor);
  const [heightInput, setHeightInput] = useState(String(book.spineHeight));
  const [extracting, setExtracting] = useState(false);
  const [uploadingImage, setUploadingImage] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [isDraggingCrop, setIsDraggingCrop] = useState(false);

  useEffect(() => {
    setHexInput(book.spineColor);
  }, [book.id, book.spineColor]);

  useEffect(() => {
    setHeightInput(String(book.spineHeight));
  }, [book.id, book.spineHeight]);

  const bgMode: SpineBackgroundMode = book.spineBackgroundMode ?? 'color';
  const posX = book.spineImagePosX ?? 50;
  const posY = book.spineImagePosY ?? 50;
  const scale = book.spineImageScale ?? 1;
  const textColorMode: SpineTextColorMode = book.spineTextColor ?? 'auto';
  const spineImageUrl = book.spineImageId ? spineImageUrls[book.spineImageId] : undefined;

  const handleHexChange = (val: string) => {
    setHexInput(val);
    const normalized = val.startsWith('#') ? val : `#${val}`;
    if (/^#[0-9A-Fa-f]{6}$/.test(normalized)) {
      onChange({ spineColor: normalized.toUpperCase() });
    }
  };

  const handleHeightNumberChange = (val: string) => {
    setHeightInput(val);
    const parsed = parseInt(val, 10);
    if (!Number.isNaN(parsed)) {
      const clamped = Math.max(170, Math.min(340, parsed));
      onChange({ spineHeight: clamped });
    }
  };

  const handleHeightBlur = () => {
    const parsed = parseInt(heightInput, 10);
    const clamped = Number.isNaN(parsed)
      ? book.spineHeight
      : Math.max(170, Math.min(340, parsed));
    setHeightInput(String(clamped));
    onChange({ spineHeight: clamped });
  };

  const handleExtractFromCover = async () => {
    if (!book.coverImage) return;
    setExtracting(true);
    try {
      const hex = await extractDominantColor(book.coverImage);
      onChange({ spineColor: hex, spineBackgroundMode: 'color' });
    } finally {
      setExtracting(false);
    }
  };

  const handleSpineImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadError(null);
    setUploadingImage(true);
    try {
      const newImageId = await uploadSpineImage(file, book.spineImageId);
      onChange({
        spineBackgroundMode: 'image',
        spineImageId: newImageId,
        spineImagePosX: 50,
        spineImagePosY: 50,
        spineImageScale: 1,
        spineTextColor: textColorMode === 'auto' ? 'white' : textColorMode,
      });
    } catch (err) {
      setUploadError(err instanceof Error ? err.message : '画像の読み込みに失敗しました。');
    } finally {
      setUploadingImage(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handleDeleteSpineImage = async () => {
    const oldId = book.spineImageId;
    onChange({
      spineBackgroundMode: 'color',
      spineImageId: undefined,
      spineImagePosX: 50,
      spineImagePosY: 50,
      spineImageScale: 1,
    });
    if (oldId) {
      await removeSpineImageById(oldId);
    }
  };

  const handleCropPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!spineImageUrl) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    dragStateRef.current = {
      active: true,
      startX: e.clientX,
      startY: e.clientY,
      origPosX: posX,
      origPosY: posY,
    };
    setIsDraggingCrop(true);
  };

  const handleCropPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragStateRef.current.active || !cropAreaRef.current) return;
    const rect = cropAreaRef.current.getBoundingClientRect();
    const dx = e.clientX - dragStateRef.current.startX;
    const dy = e.clientY - dragStateRef.current.startY;
    // Dragging image right moves object-position left (natural direct manipulation feel)
    const sensitivity = 100 / Math.max(rect.width, 60);
    const nextX = Math.max(0, Math.min(100, Math.round(dragStateRef.current.origPosX - dx * sensitivity)));
    const nextY = Math.max(0, Math.min(100, Math.round(dragStateRef.current.origPosY - dy * (100 / Math.max(rect.height, 120)))));
    onChange({ spineImagePosX: nextX, spineImagePosY: nextY });
  };

  const handleCropPointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragStateRef.current.active) return;
    dragStateRef.current.active = false;
    setIsDraggingCrop(false);
    try {
      e.currentTarget.releasePointerCapture(e.pointerId);
    } catch {
      // ignore if already released
    }
  };

  return (
    <div className="border border-[#111111] bg-[#FFFFFF] p-6 sm:p-8 space-y-8">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-[#D0D0D0]">
        <div>
          <span className="font-mono text-[11px] tracking-[0.12em] text-[#777777] mr-3">
            {book.specimenNumber}
          </span>
          <span className="text-lg font-medium text-[#111111]">{book.title}</span>
          <span className="ml-3 text-xs text-[#777777]">{book.author}</span>
        </div>
        <div className="flex items-center gap-2">
          {onOpenDetail && (
            <button
              type="button"
              onClick={onOpenDetail}
              className="px-3.5 py-1.5 text-xs border border-[#D0D0D0] hover:border-[#111111] cursor-pointer"
            >
              詳細ページへ
            </button>
          )}
          {onClose && (
            <button
              type="button"
              onClick={onClose}
              className="px-3.5 py-1.5 text-xs bg-[#111111] text-[#FFFFFF] cursor-pointer inline-flex items-center gap-1"
            >
              <Check className="w-3.5 h-3.5" />
              完了
            </button>
          )}
        </div>
      </div>

      {/* Main 3-Column Editor Grid: Controls | Image Crop & Background | Live Preview */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Column 1: Background Mode + Color / Image Upload */}
        <div className="lg:col-span-5 space-y-6">
          {/* Background Type Toggle */}
          <div>
            <label className="block font-mono text-[10px] tracking-[0.14em] text-[#777777] uppercase mb-2">
              BACKGROUND / 背景タイプ
            </label>
            <div className="grid grid-cols-2 border border-[#111111]">
              <button
                type="button"
                onClick={() => onChange({ spineBackgroundMode: 'color' })}
                className={`py-2 text-xs font-medium cursor-pointer transition-colors ${
                  bgMode === 'color'
                    ? 'bg-[#111111] text-[#FFFFFF]'
                    : 'bg-[#FFFFFF] text-[#777777] hover:text-[#111111]'
                }`}
              >
                単色
              </button>
              <button
                type="button"
                onClick={() => onChange({ spineBackgroundMode: 'image' })}
                className={`py-2 text-xs font-medium cursor-pointer transition-colors ${
                  bgMode === 'image'
                    ? 'bg-[#111111] text-[#FFFFFF]'
                    : 'bg-[#FFFFFF] text-[#777777] hover:text-[#111111]'
                }`}
              >
                画像
              </button>
            </div>
          </div>

          {/* Solid Color Controls */}
          {bgMode === 'color' ? (
            <div className="space-y-4 pt-2 border-t border-[#EFEFEB]">
              <label className="block font-mono text-[10px] tracking-[0.14em] text-[#777777] uppercase">
                SPINE COLOR / 背景色
              </label>
              <div className="flex flex-wrap items-center gap-2.5">
                <input
                  type="color"
                  value={book.spineColor}
                  onChange={(e) => onChange({ spineColor: e.target.value.toUpperCase() })}
                  aria-label="背表紙カラーピッカー"
                  className="w-10 h-10 border border-[#D0D0D0] p-0.5 bg-[#FFFFFF] cursor-pointer shrink-0"
                />
                <input
                  type="text"
                  value={hexInput}
                  onChange={(e) => handleHexChange(e.target.value)}
                  placeholder="#181818"
                  maxLength={7}
                  aria-label="HEXカラーコード"
                  className="w-28 px-2.5 py-2 font-mono text-xs border border-[#D0D0D0] bg-[#F5F5F2] focus:border-[#111111] focus:bg-[#FFFFFF] uppercase outline-none"
                />
                {book.coverImage && (
                  <button
                    type="button"
                    disabled={extracting}
                    onClick={handleExtractFromCover}
                    className="ml-auto inline-flex items-center gap-1.5 px-3 py-2 text-[11px] border border-[#D0D0D0] hover:border-[#111111] cursor-pointer"
                  >
                    <Palette className="w-3.5 h-3.5" />
                    {extracting ? '抽出中...' : '書影から抽出'}
                  </button>
                )}
              </div>

              <div>
                <span className="block text-[11px] text-[#777777] mb-2">プリセットカラー</span>
                <div className="flex flex-wrap gap-2">
                  {SPINE_PRESET_SWATCHES.map((swatch) => (
                    <button
                      key={swatch}
                      type="button"
                      aria-label={`背表紙色を ${swatch} に設定`}
                      onClick={() => onChange({ spineColor: swatch })}
                      className={`w-6 h-6 border cursor-pointer transition-transform ${
                        book.spineColor.toUpperCase() === swatch.toUpperCase()
                          ? 'border-[#111111] scale-110 ring-1 ring-[#111111] ring-offset-1'
                          : 'border-[#D0D0D0] hover:border-[#111111]'
                      }`}
                      style={{ backgroundColor: swatch }}
                    />
                  ))}
                </div>
              </div>
            </div>
          ) : (
            /* Image Background Controls */
            <div className="space-y-4 pt-2 border-t border-[#EFEFEB]">
              <label className="block font-mono text-[10px] tracking-[0.14em] text-[#777777] uppercase">
                SPINE IMAGE / 背表紙画像（JPG・PNG・WEBP）
              </label>

              {uploadError && (
                <p className="text-xs text-[#991B1B] border border-[#991B1B] px-3 py-2">
                  {uploadError}
                </p>
              )}

              <input
                ref={fileInputRef}
                type="file"
                accept="image/jpeg,image/png,image/webp"
                onChange={handleSpineImageUpload}
                className="hidden"
                id={`spine-img-upload-${book.id}`}
              />

              <div className="flex flex-wrap items-center gap-2.5">
                <label
                  htmlFor={`spine-img-upload-${book.id}`}
                  className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium border border-[#111111] bg-[#FFFFFF] text-[#111111] hover:bg-[#111111] hover:text-[#FFFFFF] cursor-pointer transition-colors"
                >
                  <Upload className="w-3.5 h-3.5" />
                  {uploadingImage
                    ? '保存中...'
                    : spineImageUrl
                      ? '画像を変更'
                      : '画像をアップロード'}
                </label>

                {spineImageUrl && (
                  <button
                    type="button"
                    onClick={handleDeleteSpineImage}
                    className="inline-flex items-center gap-1.5 px-3 py-2 text-xs border border-[#D0D0D0] text-[#777777] hover:border-[#991B1B] hover:text-[#991B1B] cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    画像を削除
                  </button>
                )}
              </div>

              {spineImageUrl ? (
                <div className="space-y-4 pt-2">
                  <div>
                    <div className="flex justify-between font-mono text-[11px] text-[#555555] mb-1">
                      <span>ZOOM / 拡大率</span>
                      <span className="tabular-nums">{Math.round(scale * 100)}%</span>
                    </div>
                    <input
                      type="range"
                      min={1}
                      max={3}
                      step={0.05}
                      value={scale}
                      onChange={(e) => onChange({ spineImageScale: Number(e.target.value) })}
                      className="w-full accent-[#111111]"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <div className="flex justify-between font-mono text-[11px] text-[#555555] mb-1">
                        <span>POS X / 横位置</span>
                        <span className="tabular-nums">{posX}%</span>
                      </div>
                      <input
                        type="range"
                        min={0}
                        max={100}
                        value={posX}
                        onChange={(e) => onChange({ spineImagePosX: Number(e.target.value) })}
                        className="w-full accent-[#111111]"
                      />
                    </div>
                    <div>
                      <div className="flex justify-between font-mono text-[11px] text-[#555555] mb-1">
                        <span>POS Y / 縦位置</span>
                        <span className="tabular-nums">{posY}%</span>
                      </div>
                      <input
                        type="range"
                        min={0}
                        max={100}
                        value={posY}
                        onChange={(e) => onChange({ spineImagePosY: Number(e.target.value) })}
                        className="w-full accent-[#111111]"
                      />
                    </div>
                  </div>

                  <div className="flex items-center justify-between pt-1">
                    <span className="text-[11px] text-[#777777]">
                      右のプレビュー枠をドラッグして位置調整できます
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        onChange({
                          spineImagePosX: 50,
                          spineImagePosY: 50,
                          spineImageScale: 1,
                        })
                      }
                      className="inline-flex items-center gap-1 text-[11px] text-[#777777] hover:text-[#111111] underline cursor-pointer"
                    >
                      <RotateCcw className="w-3 h-3" />
                      位置をリセット
                    </button>
                  </div>
                </div>
              ) : (
                <p className="text-xs leading-relaxed text-[#777777]">
                  画像をアップロードすると、背表紙の縦長比率に合わせて拡大・トリミング調整できます。画像はIndexedDBに高画質のまま保存されます。
                </p>
              )}
            </div>
          )}
        </div>

        {/* Column 2: Typography, Height, Width, Shelf Controls */}
        <div className="lg:col-span-4 space-y-6 lg:border-l lg:border-[#EFEFEB] lg:pl-8">
          {/* Spine Height */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <label className="font-mono text-[10px] tracking-[0.14em] text-[#777777] uppercase">
                SPINE HEIGHT / 背表紙の高さ
              </label>
              <div className="flex items-center gap-1">
                <input
                  type="number"
                  min={170}
                  max={340}
                  value={heightInput}
                  onChange={(e) => handleHeightNumberChange(e.target.value)}
                  onBlur={handleHeightBlur}
                  aria-label="背表紙の高さ(px)"
                  className="w-16 px-2 py-1 text-right font-mono text-xs border border-[#D0D0D0] bg-[#F5F5F2] focus:border-[#111111] outline-none tabular-nums"
                />
                <span className="font-mono text-[11px] text-[#777777]">px</span>
              </div>
            </div>
            <input
              type="range"
              min={170}
              max={340}
              value={book.spineHeight}
              onChange={(e) => onChange({ spineHeight: Number(e.target.value) })}
              className="w-full accent-[#111111]"
            />
            <div className="flex justify-between font-mono text-[10px] text-[#999999] mt-1 tabular-nums">
              <span>170px</span>
              <span>255px</span>
              <span>340px</span>
            </div>
          </div>

          {/* Spine Width */}
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className="font-mono text-[10px] tracking-[0.14em] text-[#777777] uppercase">
                SPINE WIDTH / 背幅（厚み）
              </label>
              <span className="font-mono text-xs text-[#111111] tabular-nums">
                {book.spineWidth}px
              </span>
            </div>
            <input
              type="range"
              min={28}
              max={64}
              value={book.spineWidth}
              onChange={(e) => onChange({ spineWidth: Number(e.target.value) })}
              className="w-full accent-[#111111]"
            />
          </div>

          {/* Text Color (White / Black / Auto) */}
          <div>
            <label className="block font-mono text-[10px] tracking-[0.14em] text-[#777777] uppercase mb-2">
              TEXT COLOR / 文字色
            </label>
            <div className="grid grid-cols-3 border border-[#D0D0D0]">
              {(
                [
                  { value: 'auto', label: '自動' },
                  { value: 'white', label: '白 (#FFF)' },
                  { value: 'black', label: '黒 (#111)' },
                ] as { value: SpineTextColorMode; label: string }[]
              ).map((opt) => (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => onChange({ spineTextColor: opt.value })}
                  className={`py-2 text-xs cursor-pointer transition-colors ${
                    textColorMode === opt.value
                      ? 'bg-[#111111] text-[#FFFFFF] font-medium'
                      : 'bg-[#FFFFFF] text-[#555555] hover:text-[#111111]'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          {/* Orientation */}
          <div>
            <label className="block font-mono text-[10px] tracking-[0.14em] text-[#777777] uppercase mb-2">
              ORIENTATION / 文字組
            </label>
            <div className="grid grid-cols-2 gap-2">
              {(
                [
                  { value: 'vertical', label: '縦組（英語のみ横向き）' },
                  { value: 'horizontal', label: '横向き（全体を90°回転）' },
                ] as { value: SpineOrientation; label: string }[]
              ).map((opt) => (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => onChange({ spineOrientation: opt.value })}
                  className={`py-1.5 text-xs border cursor-pointer ${
                    book.spineOrientation === opt.value
                      ? 'bg-[#111111] text-[#FFFFFF] border-[#111111]'
                      : 'bg-[#FFFFFF] text-[#111111] border-[#D0D0D0]'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          {/* Shelf Ordering & Section */}
          {(onReorder || onMoveShelf) && (
            <div className="pt-3 border-t border-[#EFEFEB] space-y-3">
              {onReorder && (
                <div>
                  <label className="block font-mono text-[10px] tracking-[0.14em] text-[#777777] uppercase mb-1.5">
                    ORDER / 棚内の並び順
                  </label>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => onReorder('left')}
                      className="flex-1 inline-flex items-center justify-center gap-1 py-1.5 text-xs border border-[#D0D0D0] hover:border-[#111111] cursor-pointer"
                    >
                      <ArrowLeft className="w-3.5 h-3.5" />
                      左へ移動
                    </button>
                    <button
                      type="button"
                      onClick={() => onReorder('right')}
                      className="flex-1 inline-flex items-center justify-center gap-1 py-1.5 text-xs border border-[#D0D0D0] hover:border-[#111111] cursor-pointer"
                    >
                      右へ移動
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              )}

              {onMoveShelf && (
                <div>
                  <label className="block font-mono text-[10px] tracking-[0.14em] text-[#777777] uppercase mb-1.5">
                    SHELF / 格納する棚
                  </label>
                  <div className="relative">
                    <select
                      value={book.shelfId}
                      onChange={(e) => onMoveShelf(e.target.value)}
                      className="w-full appearance-none pl-3.5 pr-10 py-2 text-xs border border-[#D0D0D0] bg-[#F5F5F2] focus:border-[#111111] outline-none cursor-pointer"
                    >
                      {shelves.map((shelf) => (
                        <option key={shelf.id} value={shelf.id}>
                          {shelf.name}
                        </option>
                      ))}
                    </select>
                    <ChevronDown className="w-3.5 h-3.5 text-[#111111] pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2" />
                  </div>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Column 3: Real-time Spine Preview + Drag Crop Surface */}
        <div className="lg:col-span-3 lg:border-l lg:border-[#EFEFEB] lg:pl-8 flex flex-col items-center">
          <div className="w-full flex items-center justify-between mb-3">
            <span className="font-mono text-[10px] tracking-[0.14em] text-[#777777] uppercase">
              LIVE PREVIEW
            </span>
            {bgMode === 'image' && spineImageUrl && (
              <span className="inline-flex items-center gap-1 font-mono text-[10px] text-[#777777]">
                <Move className="w-3 h-3" />
                DRAG TO PAN
              </span>
            )}
          </div>

          <div
            ref={cropAreaRef}
            onPointerDown={bgMode === 'image' && spineImageUrl ? handleCropPointerDown : undefined}
            onPointerMove={bgMode === 'image' && spineImageUrl ? handleCropPointerMove : undefined}
            onPointerUp={bgMode === 'image' && spineImageUrl ? handleCropPointerUp : undefined}
            onPointerCancel={bgMode === 'image' && spineImageUrl ? handleCropPointerUp : undefined}
            className={`w-full min-h-[360px] bg-[#F5F5F2] border border-[#D0D0D0] px-4 pt-6 pb-2 flex flex-col items-center justify-end select-none ${
              bgMode === 'image' && spineImageUrl
                ? isDraggingCrop
                  ? 'cursor-grabbing'
                  : 'cursor-grab'
                : ''
            }`}
          >
            <div className="w-full flex items-end justify-center border-b-[1.5px] border-[#111111]">
              <SpineVisual book={book} spineImageUrl={spineImageUrl} />
            </div>
            <span className="font-mono text-[10px] text-[#777777] tabular-nums mt-2">
              {book.spineWidth} × {book.spineHeight} px
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
