import { X } from 'lucide-react';
import { useCallback, useState } from 'react';
import { ArchivePage } from './components/ArchivePage';
import { BookDetailPage } from './components/BookDetailPage';
import { BookFormPage } from './components/BookFormPage';
import { FragmentsPage } from './components/FragmentsPage';
import { Header } from './components/Header';
import { HomePage } from './components/HomePage';
import { ArchiveProvider, useArchive } from './context/ArchiveContext';
import { AppRoute } from './types/specimen';

function SpecimenShell() {
  const [route, setRoute] = useState<AppRoute>({ page: 'HOME' });
  const { storageError, clearStorageError, notice, clearNotice } = useArchive();

  const navigate = useCallback((nextRoute: AppRoute) => {
    setRoute(nextRoute);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  return (
    <div className="min-h-screen flex flex-col bg-[#F5F5F2] text-[#111111]">
      <Header currentRoute={route} onNavigate={navigate} />

      {/* Storage Error Alert */}
      {storageError && (
        <div
          role="alert"
          className="bg-[#FFFFFF] border-b border-[#991B1B] px-5 sm:px-8 py-3 flex items-center justify-between gap-4 text-xs text-[#991B1B]"
        >
          <span>{storageError}</span>
          <button
            type="button"
            onClick={clearStorageError}
            aria-label="エラーを閉じる"
            className="cursor-pointer p-1"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Main Content */}
      <main className="flex-1">
        {route.page === 'HOME' && <HomePage onNavigate={navigate} />}
        {route.page === 'DETAIL' && (
          <BookDetailPage bookId={route.bookId} onNavigate={navigate} />
        )}
        {route.page === 'ADD' && (
          <BookFormPage initialShelfId={route.initialShelfId} onNavigate={navigate} />
        )}
        {route.page === 'EDIT' && (
          <BookFormPage bookId={route.bookId} onNavigate={navigate} />
        )}
        {route.page === 'FRAGMENTS' && (
          <FragmentsPage initialBookId={route.filterBookId} onNavigate={navigate} />
        )}
        {route.page === 'ARCHIVE' && <ArchivePage onNavigate={navigate} />}
      </main>

      {/* Non-intrusive Action Confirmation Notice */}
      {notice && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-5 right-5 z-50 bg-[#111111] text-[#F5F5F2] px-4 py-3 text-xs tracking-wide flex items-center gap-4 border border-[#111111]"
        >
          <span>{notice}</span>
          <button
            type="button"
            onClick={clearNotice}
            aria-label="通知を閉じる"
            className="text-[#999999] hover:text-[#FFFFFF] cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Minimal Archival Footer */}
      <footer className="border-t border-[#D0D0D0] bg-[#F5F5F2] mt-16">
        <div className="max-w-[1440px] mx-auto px-5 sm:px-8 lg:px-12 py-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs text-[#777777]">
          <div className="flex items-center gap-3">
            <span className="font-bold tracking-[-0.03em] text-[#111111]">SPECIMEN.</span>
            <span>—</span>
            <span className="font-mono text-[11px] tracking-[0.12em]">
              PERSONAL BOOK ARCHIVE
            </span>
          </div>
          <div className="flex items-center gap-6 font-mono text-[11px] tracking-[0.1em]">
            <button
              type="button"
              onClick={() => navigate({ page: 'HOME' })}
              className="hover:text-[#111111] cursor-pointer"
            >
              COLLECTION
            </button>
            <button
              type="button"
              onClick={() => navigate({ page: 'FRAGMENTS' })}
              className="hover:text-[#111111] cursor-pointer"
            >
              FRAGMENTS
            </button>
            <button
              type="button"
              onClick={() => navigate({ page: 'ARCHIVE' })}
              className="hover:text-[#111111] cursor-pointer"
            >
              ARCHIVE
            </button>
          </div>
        </div>
      </footer>
    </div>
  );
}

export default function App() {
  return (
    <ArchiveProvider>
      <SpecimenShell />
    </ArchiveProvider>
  );
}
