import { useState } from 'react';
import { BookSpecimen } from '../types/specimen';
import { getContrastTextColor } from '../utils/imageTools';

interface CoverArtworkProps {
  book: Pick<BookSpecimen, 'title' | 'author' | 'specimenNumber' | 'coverImage' | 'spineColor' | 'publishedYear'>;
  className?: string;
}

export function CoverArtwork({ book, className = '' }: CoverArtworkProps) {
  const [imgError, setImgError] = useState(false);

  if (book.coverImage && !imgError) {
    return (
      <img
        src={book.coverImage}
        alt={`${book.title} — ${book.author}`}
        referrerPolicy="no-referrer"
        onError={() => setImgError(true)}
        className={`w-full h-auto block object-cover ${className}`}
      />
    );
  }

  // Fallback: Swiss typographic museum plate when no cover image is uploaded
  const textColor = getContrastTextColor(book.spineColor || '#F5F5F2');

  return (
    <div
      className={`aspect-[3/4] w-full flex flex-col justify-between p-5 border border-[#D0D0D0] select-none ${className}`}
      style={{ backgroundColor: book.spineColor || '#FFFFFF', color: textColor }}
    >
      <div className="flex items-center justify-between border-b pb-2" style={{ borderColor: `${textColor}30` }}>
        <span className="font-mono text-[10px] tracking-[0.12em] opacity-80">
          {book.specimenNumber}
        </span>
        {book.publishedYear && (
          <span className="font-mono text-[10px] opacity-70">{book.publishedYear}</span>
        )}
      </div>

      <div className="my-auto py-4">
        <p className="font-serif text-lg sm:text-xl leading-snug font-medium line-clamp-4">
          {book.title}
        </p>
      </div>

      <div className="pt-3 border-t flex items-center justify-between" style={{ borderColor: `${textColor}30` }}>
        <span className="text-xs tracking-wide opacity-85 truncate">{book.author}</span>
        <span className="font-mono text-[9px] tracking-widest opacity-60">ARCHIVE</span>
      </div>
    </div>
  );
}
