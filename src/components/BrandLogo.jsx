import React from 'react';
import logoSquare from '../assets/logo-square.png';

export default function BrandLogo({ size = 36, className = '' }) {
  return (
    <div
      style={{ width: size, height: size }}
      className={`rounded-xl bg-white p-0.5 overflow-hidden flex items-center justify-center shrink-0 shadow-md shadow-[#FF725E]/20 border border-white/15 ${className}`}
    >
      <img
        src={logoSquare}
        alt="Music Collision Radio"
        className="w-full h-full object-contain"
      />
    </div>
  );
}
