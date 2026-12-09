import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { X } from 'lucide-react';
import logoSquare from '../assets/logo-square.png';

export default function BrandLogo({ size = 36, className = '', expandable = false }) {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (!open) return undefined;
    const onKeyDown = (e) => {
      if (e.key === 'Escape') setOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open]);

  const boxClasses = `rounded-xl bg-white p-0.5 overflow-hidden flex items-center justify-center shrink-0 shadow-md shadow-[#FF725E]/20 border border-white/15 ${
    expandable ? 'cursor-pointer transition-transform duration-200 hover:scale-105 hover:ring-2 hover:ring-[#FF725E]/70 focus:outline-none focus:ring-2 focus:ring-[#FF725E]' : ''
  } ${className}`;

  const modalNode =
    open && typeof document !== 'undefined'
      ? createPortal(
          <div
            className="fixed inset-0 z-[9999] bg-black/85 backdrop-blur-md flex flex-col items-center justify-center p-4 sm:p-8"
            onClick={() => setOpen(false)}
            role="dialog"
            aria-modal="true"
            aria-label="Music Collision Radio Logo Preview"
          >
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label="Close logo preview"
              className="fixed top-5 right-5 w-11 h-11 rounded-full bg-white/10 hover:bg-[#FF725E] text-white border border-white/20 flex items-center justify-center transition-colors shadow-lg"
            >
              <X className="w-5 h-5" />
            </button>

            <div
              className="relative max-w-[min(88vw,560px)] w-full flex flex-col items-center gap-4"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="w-full aspect-square max-h-[75vh] rounded-3xl bg-white p-6 sm:p-10 shadow-2xl border border-white/20 flex items-center justify-center overflow-hidden">
                <img
                  src={logoSquare}
                  alt="Music Collision Radio"
                  className="w-full h-full object-contain"
                />
              </div>
              <div className="text-center">
                <p className="font-lexend font-bold text-base sm:text-lg text-white tracking-wide">
                  Music Collision Radio
                </p>
                <p className="text-xs text-gray-400 mt-0.5">
                  Press Esc or click anywhere outside to close
                </p>
              </div>
            </div>
          </div>,
          document.body
        )
      : null;

  if (!expandable) {
    return (
      <div style={{ width: size, height: size }} className={boxClasses}>
        <img
          src={logoSquare}
          alt="Music Collision Radio"
          className="w-full h-full object-contain"
        />
      </div>
    );
  }

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        style={{ width: size, height: size }}
        className={boxClasses}
        title="Click to view full logo"
        aria-label="Open fullscreen logo preview"
      >
        <img
          src={logoSquare}
          alt="Music Collision Radio"
          className="w-full h-full object-contain"
        />
      </button>
      {modalNode}
    </>
  );
}
