import { BookSpecimen } from '../types/specimen';
import { getContrastTextColor } from '../utils/imageTools';

interface SpineVisualProps {
  book: Pick<
    BookSpecimen,
    | 'specimenSeq'
    | 'specimenNumber'
    | 'title'
    | 'author'
    | 'spineColor'
    | 'spineOrientation'
    | 'spineWidth'
    | 'spineHeight'
    | 'spineBackgroundMode'
    | 'spineImageId'
    | 'spineImagePosX'
    | 'spineImagePosY'
    | 'spineImageScale'
    | 'spineTextColor'
    | 'afterColor'
  >;
  spineImageUrl?: string;
  scale?: number;
  interactive?: boolean;
  selected?: boolean;
  onClick?: () => void;
  onMouseEnter?: () => void;
  onMouseLeave?: () => void;
  onFocus?: () => void;
}

export function resolveSpineInkColor(
  book: Pick<BookSpecimen, 'spineColor' | 'spineBackgroundMode' | 'spineTextColor'>,
  hasImage: boolean
): string {
  if (book.spineTextColor === 'white') return '#FFFFFF';
  if (book.spineTextColor === 'black') return '#111111';
  if (hasImage) return '#FFFFFF';
  return getContrastTextColor(book.spineColor || '#181818');
}

function renderAlignedSpineText(text: string, isHorizontal: boolean) {
  if (isHorizontal) return text;
  const parts = text.split(/([A-Za-z0-9][A-Za-z0-9\s.,:;'"!?&+\-/]*)/g);
  return parts.map((part, idx) => {
    if (!part) return null;
    if (/^[A-Za-z0-9]/.test(part)) {
      return (
        <span key={idx} className="align-middle relative left-[0.04em]">
          {part}
        </span>
      );
    }
    return (
      <span key={idx} className="align-middle">
        {part}
      </span>
    );
  });
}

export function SpineVisual({
  book,
  spineImageUrl,
  scale = 1,
  interactive = false,
  selected = false,
  onClick,
  onMouseEnter,
  onMouseLeave,
  onFocus,
}: SpineVisualProps) {
  const isImageMode = book.spineBackgroundMode === 'image' && Boolean(spineImageUrl);
  const posX = book.spineImagePosX ?? 50;
  const posY = book.spineImagePosY ?? 50;
  const zoom = book.spineImageScale ?? 1;
  const inkColor = resolveSpineInkColor(book, isImageMode);
  const isHorizontal = book.spineOrientation === 'horizontal';

  const renderedWidth = Math.round(book.spineWidth * scale);
  const renderedHeight = Math.round(book.spineHeight * scale);

  const textShadowStyle = isImageMode
    ? inkColor === '#FFFFFF'
      ? '0 1px 2px rgba(0, 0, 0, 0.55)'
      : '0 1px 2px rgba(255, 255, 255, 0.65)'
    : undefined;

  const content = (
    <>
      {/* Custom Spine Image Background (IndexedDB) */}
      {isImageMode && spineImageUrl && (
        <img
          src={spineImageUrl}
          alt=""
          aria-hidden="true"
          draggable={false}
          className="absolute inset-0 w-full h-full object-cover pointer-events-none select-none"
          style={{
            objectPosition: `${posX}% ${posY}%`,
            transform: zoom !== 1 ? `scale(${zoom})` : undefined,
            transformOrigin: `${posX}% ${posY}%`,
          }}
        />
      )}

      {/* Top archival spine mark */}
      <div className="relative z-10 w-full flex flex-col items-center gap-1.5 shrink-0">
        <span
          className="w-full h-[1px] opacity-30"
          style={{ backgroundColor: inkColor }}
        />
        <span
          className="font-mono text-[8px] tracking-tighter opacity-80 tabular-nums"
          style={{ textShadow: textShadowStyle }}
        >
          {String(book.specimenSeq).padStart(3, '0')}
        </span>
      </div>

      {/* Spine Title & Author */}
      <div className="relative z-10 flex-1 min-h-0 w-full flex flex-col items-center justify-between gap-2.5 py-2.5 overflow-hidden">
        <div className="flex-1 min-h-0 w-full flex items-center justify-center overflow-hidden">
          <span
            className={`${
              isHorizontal ? 'writing-sideways-rl' : 'writing-vertical-rl'
            } block font-sans text-[11px] font-medium leading-none tracking-[0.08em] whitespace-nowrap overflow-hidden text-ellipsis max-h-full`}
            style={{ textShadow: textShadowStyle }}
          >
            {renderAlignedSpineText(book.title || '書名未入力', isHorizontal)}
          </span>
        </div>

        {book.author && (
          <div className="shrink-0 w-full max-h-[30%] flex items-center justify-center overflow-hidden">
            <span
              className={`${
                isHorizontal ? 'writing-sideways-rl' : 'writing-vertical-rl'
              } block font-sans text-[9px] leading-none tracking-[0.08em] opacity-75 whitespace-nowrap overflow-hidden text-ellipsis max-h-full`}
              style={{ textShadow: textShadowStyle }}
            >
              {renderAlignedSpineText(book.author, isHorizontal)}
            </span>
          </div>
        )}
      </div>

      {/* Bottom archival band + after-color dot indicator */}
      <div className="relative z-10 w-full flex flex-col items-center gap-1.5 shrink-0">
        <span
          className="w-2 h-2 border"
          style={{
            backgroundColor: book.afterColor,
            borderColor: `${inkColor}40`,
          }}
          title={`読後の色: ${book.afterColor}`}
        />
        <span
          className="w-full h-[1px] opacity-30"
          style={{ backgroundColor: inkColor }}
        />
      </div>
    </>
  );

  const sharedStyle: React.CSSProperties = {
    width: `${renderedWidth}px`,
    height: `${renderedHeight}px`,
    backgroundColor: isImageMode ? '#181818' : book.spineColor,
    color: inkColor,
  };

  if (onClick) {
    return (
      <button
        type="button"
        onClick={onClick}
        onMouseEnter={onMouseEnter}
        onMouseLeave={onMouseLeave}
        onFocus={onFocus}
        aria-label={`${book.specimenNumber} ${book.title} / ${book.author}`}
        style={sharedStyle}
        className={`group relative shrink-0 overflow-hidden flex flex-col justify-between py-3 px-1.5 border border-[#111111]/20 cursor-pointer transition-transform duration-150 ease-[cubic-bezier(0.16,1,0.3,1)] ${
          interactive ? 'hover:-translate-y-2.5 focus-visible:-translate-y-2.5' : ''
        } ${selected ? '-translate-y-3 ring-2 ring-[#111111] ring-offset-2' : ''}`}
      >
        {content}
      </button>
    );
  }

  return (
    <div
      style={sharedStyle}
      className="relative shrink-0 overflow-hidden flex flex-col justify-between py-3 px-1.5 border border-[#111111]/20 select-none"
    >
      {content}
    </div>
  );
}
