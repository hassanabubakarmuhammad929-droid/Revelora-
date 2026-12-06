import React from 'react';

export type StudioModal = 'none' | 'library' | 'planning' | 'character' | 'export';

interface HeaderProps {
  activeModal: StudioModal;
  onOpenModal: (modal: StudioModal) => void;
}

export const Header: React.FC<HeaderProps> = ({ activeModal, onOpenModal }) => {
  const navItems: { id: StudioModal; label: string }[] = [
    { id: 'none', label: 'Studio' },
    { id: 'library', label: 'Action Library' },
    { id: 'planning', label: 'Planning Document' },
    { id: 'character', label: 'Character Reference' },
  ];

  return (
    <header className="border-b border-[#1E2D4A] bg-[#0E1729] shrink-0">
      <div className="h-14 sm:h-16 px-4 sm:px-6 flex items-center justify-between gap-4 sm:gap-8">
        <button
          type="button"
          onClick={() => onOpenModal('none')}
          className="flex items-baseline gap-2.5 text-left whitespace-nowrap shrink-0 group focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#D4AF37]"
        >
          <span className="font-display text-lg sm:text-xl font-semibold tracking-wide text-[#F5EFE2] group-hover:text-[#D4AF37] transition-colors">
            REVELORA
          </span>
          <span className="hidden sm:inline text-[11px] font-medium tracking-wider uppercase text-[#D4AF37]/85">
            Animated Bible Stories
          </span>
        </button>

        <nav className="hidden md:flex items-center gap-7" aria-label="Studio views">
          {navItems.map((item) => {
            const isActive = activeModal === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onOpenModal(item.id)}
                className={`relative py-1 text-sm font-medium transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#D4AF37] ${
                  isActive
                    ? 'text-[#F5EFE2]'
                    : 'text-[#94A3B8] hover:text-[#F5EFE2]'
                }`}
              >
                {item.label}
                {isActive && (
                  <span className="absolute left-0 right-0 -bottom-0.5 h-[1.5px] bg-[#D4AF37]" />
                )}
              </button>
            );
          })}
        </nav>

        <div className="flex items-center shrink-0">
          <button
            type="button"
            onClick={() => onOpenModal('export')}
            className="px-3.5 sm:px-4 py-1.5 sm:py-2 text-xs sm:text-sm font-semibold rounded-lg bg-[#D4AF37] text-[#0A1120] hover:bg-[#E5C158] transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#D4AF37]"
          >
            Export MP4
          </button>
        </div>
      </div>

      <nav
        className="flex md:hidden items-center gap-5 px-4 pb-2.5 pt-0.5 overflow-x-auto border-t border-[#1A2640]"
        aria-label="Mobile studio views"
      >
        {navItems.map((item) => {
          const isActive = activeModal === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onOpenModal(item.id)}
              className={`relative py-1 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                isActive ? 'text-[#D4AF37]' : 'text-[#94A3B8] hover:text-[#F5EFE2]'
              }`}
            >
              {item.label}
              {isActive && (
                <span className="absolute left-0 right-0 -bottom-0.5 h-[1.5px] bg-[#D4AF37]" />
              )}
            </button>
          );
        })}
      </nav>
    </header>
  );
};
