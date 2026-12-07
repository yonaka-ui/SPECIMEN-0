import { Menu, X } from 'lucide-react';
import { useState } from 'react';
import { AppRoute } from '../types/specimen';

interface HeaderProps {
  currentRoute: AppRoute;
  onNavigate: (route: AppRoute) => void;
}

export function Header({ currentRoute, onNavigate }: HeaderProps) {
  const [mobileOpen, setMobileOpen] = useState(false);

  const isNavActive = (target: 'HOME' | 'FRAGMENTS' | 'ARCHIVE') => {
    if (target === 'HOME') {
      return currentRoute.page === 'HOME' || currentRoute.page === 'DETAIL' || currentRoute.page === 'EDIT';
    }
    return currentRoute.page === target;
  };

  const handleNav = (route: AppRoute) => {
    setMobileOpen(false);
    onNavigate(route);
  };

  return (
    <header className="sticky top-0 z-40 bg-[#F5F5F2]/95 backdrop-blur-xs border-b border-[#D0D0D0]">
      <div className="max-w-[1440px] mx-auto px-5 sm:px-8 lg:px-12 h-16 flex items-center justify-between gap-8">
        {/* Zone 1: Single-element Brand Wordmark */}
        <button
          type="button"
          onClick={() => handleNav({ page: 'HOME' })}
          className="text-xl font-bold tracking-[-0.04em] text-[#111111] whitespace-nowrap shrink-0 cursor-pointer hover:opacity-75 transition-opacity"
        >
          SPECIMEN.
        </button>

        {/* Zone 2: Clean single-line navigation links (Desktop) */}
        <nav className="hidden md:flex items-center gap-8 text-xs font-medium tracking-[0.12em]">
          <button
            type="button"
            onClick={() => handleNav({ page: 'HOME' })}
            className={`py-1 whitespace-nowrap shrink-0 cursor-pointer border-b transition-colors ${
              isNavActive('HOME')
                ? 'text-[#111111] border-[#111111]'
                : 'text-[#777777] border-transparent hover:text-[#111111]'
            }`}
          >
            HOME
          </button>
          <button
            type="button"
            onClick={() => handleNav({ page: 'FRAGMENTS' })}
            className={`py-1 whitespace-nowrap shrink-0 cursor-pointer border-b transition-colors ${
              isNavActive('FRAGMENTS')
                ? 'text-[#111111] border-[#111111]'
                : 'text-[#777777] border-transparent hover:text-[#111111]'
            }`}
          >
            FRAGMENTS
          </button>
          <button
            type="button"
            onClick={() => handleNav({ page: 'ARCHIVE' })}
            className={`py-1 whitespace-nowrap shrink-0 cursor-pointer border-b transition-colors ${
              isNavActive('ARCHIVE')
                ? 'text-[#111111] border-[#111111]'
                : 'text-[#777777] border-transparent hover:text-[#111111]'
            }`}
          >
            ARCHIVE
          </button>
        </nav>

        {/* Zone 3: 1 Primary Action + Mobile Menu Trigger */}
        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={() => handleNav({ page: 'ADD' })}
            className={`px-4 py-2 text-xs font-medium tracking-[0.1em] whitespace-nowrap shrink-0 cursor-pointer transition-colors border ${
              currentRoute.page === 'ADD'
                ? 'bg-[#FFFFFF] text-[#111111] border-[#111111]'
                : 'bg-[#111111] text-[#F5F5F2] border-[#111111] hover:bg-[#2E2E2E]'
            }`}
          >
            ADD BOOK
          </button>
          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-label={mobileOpen ? 'メニューを閉じる' : 'メニューを開く'}
            aria-expanded={mobileOpen}
            className="md:hidden p-2 text-[#111111] border border-[#D0D0D0] bg-[#FFFFFF] cursor-pointer"
          >
            {mobileOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
          </button>
        </div>
      </div>

      {/* Mobile Navigation Drawer */}
      {mobileOpen && (
        <nav className="md:hidden border-t border-[#D0D0D0] bg-[#FFFFFF] px-5 py-4 flex flex-col gap-3 text-xs font-medium tracking-[0.12em]">
          <button
            type="button"
            onClick={() => handleNav({ page: 'HOME' })}
            className={`text-left py-2 border-b border-[#EFEFEB] cursor-pointer ${
              isNavActive('HOME') ? 'text-[#111111] font-bold' : 'text-[#777777]'
            }`}
          >
            HOME
          </button>
          <button
            type="button"
            onClick={() => handleNav({ page: 'FRAGMENTS' })}
            className={`text-left py-2 border-b border-[#EFEFEB] cursor-pointer ${
              isNavActive('FRAGMENTS') ? 'text-[#111111] font-bold' : 'text-[#777777]'
            }`}
          >
            FRAGMENTS
          </button>
          <button
            type="button"
            onClick={() => handleNav({ page: 'ARCHIVE' })}
            className={`text-left py-2 cursor-pointer ${
              isNavActive('ARCHIVE') ? 'text-[#111111] font-bold' : 'text-[#777777]'
            }`}
          >
            ARCHIVE
          </button>
        </nav>
      )}
    </header>
  );
}
