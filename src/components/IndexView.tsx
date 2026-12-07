import { BookSpecimen, STATUS_LABELS } from '../types/specimen';

interface IndexViewProps {
  books: BookSpecimen[];
  onSelectBook: (bookId: string) => void;
}

export function IndexView({ books, onSelectBook }: IndexViewProps) {
  return (
    <div className="bg-[#FFFFFF] border border-[#D0D0D0] overflow-x-auto">
      <table className="w-full text-left border-collapse min-w-[680px]">
        <thead>
          <tr className="border-b border-[#111111] font-mono text-[10px] tracking-[0.14em] text-[#777777] uppercase">
            <th className="py-4 px-5 font-medium w-[170px]">SPECIMEN NUMBER</th>
            <th className="py-4 px-5 font-medium">TITLE</th>
            <th className="py-4 px-5 font-medium w-[220px]">AUTHOR</th>
            <th className="py-4 px-5 font-medium w-[150px]">STATUS</th>
            <th className="py-4 px-5 font-medium w-[140px]">DATE</th>
            <th className="py-4 px-5 font-medium w-[110px] text-right">AFTERGLOW</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-[#D0D0D0]">
          {books.map((book) => {
            const displayDate =
              book.completedAt || book.startedAt || book.createdAt.slice(0, 10);

            return (
              <tr
                key={book.id}
                onClick={() => onSelectBook(book.id)}
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    onSelectBook(book.id);
                  }
                }}
                className="group cursor-pointer hover:bg-[#F5F5F2] transition-colors focus-visible:bg-[#F5F5F2] outline-none"
              >
                <td className="py-4 px-5 font-mono text-xs text-[#777777] tabular-nums whitespace-nowrap">
                  {book.specimenNumber}
                </td>
                <td className="py-4 px-5">
                  <span className="font-serif text-base font-medium text-[#111111] group-hover:underline underline-offset-4">
                    {book.title}
                  </span>
                  {book.genre && (
                    <span className="ml-3 text-[11px] text-[#777777] hidden sm:inline">
                      {book.genre}
                    </span>
                  )}
                </td>
                <td className="py-4 px-5 text-sm text-[#444444]">{book.author}</td>
                <td className="py-4 px-5 font-mono text-[11px] tracking-[0.06em] text-[#111111] whitespace-nowrap">
                  {STATUS_LABELS[book.status].en}
                  <span className="ml-1.5 text-[#777777] font-sans text-[11px]">
                    ({STATUS_LABELS[book.status].ja})
                  </span>
                </td>
                <td className="py-4 px-5 font-mono text-xs text-[#777777] tabular-nums whitespace-nowrap">
                  {displayDate}
                </td>
                <td className="py-4 px-5 text-right whitespace-nowrap">
                  <div className="inline-flex items-center justify-end gap-2">
                    <span className="font-mono text-[11px] text-[#777777] tabular-nums">
                      {book.afterTemperature.toFixed(1)}°C
                    </span>
                    <span
                      className="w-3 h-3 border border-[#111111]/25 shrink-0"
                      style={{ backgroundColor: book.afterColor }}
                      title={`読後の色: ${book.afterColor}`}
                    />
                  </div>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
