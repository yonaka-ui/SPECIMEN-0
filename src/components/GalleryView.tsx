import { BookSpecimen, STATUS_LABELS } from '../types/specimen';
import { CoverArtwork } from './CoverArtwork';

interface GalleryViewProps {
  books: BookSpecimen[];
  onSelectBook: (bookId: string) => void;
}

export function GalleryView({ books, onSelectBook }: GalleryViewProps) {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-x-10 gap-y-16 items-start">
      {books.map((book, index) => {
        // Subtle editorial asymmetry: offset odd columns slightly on desktop for museum catalog cadence
        const asymmetricOffset = index % 2 === 1 ? 'lg:mt-10' : '';

        return (
          <article
            key={book.id}
            className={`group ${asymmetricOffset}`}
          >
            <button
              type="button"
              onClick={() => onSelectBook(book.id)}
              className="w-full text-left cursor-pointer focus-visible:outline-2 focus-visible:outline-[#111111]"
            >
              {/* Framed Exhibition Plate */}
              <div className="bg-[#FFFFFF] border border-[#D0D0D0] p-4 sm:p-5 transition-transform duration-200 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:-translate-y-1 group-hover:border-[#111111]">
                <CoverArtwork book={book} />
              </div>

              {/* Museum Catalog Caption (Zero-Pill Unboxed Metadata) */}
              <div className="mt-4 pt-3 border-t border-[#D0D0D0] space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-[11px] tracking-[0.12em] text-[#777777] tabular-nums">
                    {book.specimenNumber}
                  </span>
                  <div className="flex items-center gap-2 font-mono text-[10px] tracking-[0.08em] text-[#777777]">
                    <span>{STATUS_LABELS[book.status].en}</span>
                    <span
                      className="w-2.5 h-2.5 border border-[#111111]/20 shrink-0"
                      style={{ backgroundColor: book.afterColor }}
                      title={`読後の色: ${book.afterColor}`}
                    />
                  </div>
                </div>

                <h3 className="font-serif text-lg font-medium text-[#111111] leading-snug group-hover:underline underline-offset-4">
                  {book.title}
                </h3>

                <p className="text-xs text-[#777777]">
                  {book.author}
                  {book.publishedYear ? ` · ${book.publishedYear}` : ''}
                </p>
              </div>
            </button>
          </article>
        );
      })}
    </div>
  );
}
