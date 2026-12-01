// src/components/Loader.jsx
import React from 'react';

const Loader = ({
  bars = 5,
  color = '#FF725E',
  height = 80,
  width = 10,
  gap = 10,
  speed = 1500,
  className = '',
  label = 'Loading'
}) => {
  const barArray = Array.from({ length: bars });

  return (
    <div
      className={`flex items-center justify-center ${className}`}
      role="status"
      aria-label={label}
    >
      <div
        className="flex items-center"
        style={{ gap: `${gap}px` }}
      >
        {barArray.map((_, i) => (
          <div
            key={i}
            className="rounded-full"
            style={{
              height: `${height}px`,
              width: `${width}px`,
              background: color,
              transformOrigin: 'center',
              animation: `wave ${speed}ms ease-in-out infinite`,
              animationDelay: `${(i * speed) / bars}ms`,
              boxShadow: `0 0 12px ${color}55`,
            }}
          />
        ))}
      </div>

      <span className="sr-only">{label}...</span>

      <style>{`
        @keyframes wave {
          0%   { transform: scaleY(0.4); opacity: 0.6; }
          25%  { transform: scaleY(1); opacity: 1; }
          50%  { transform: scaleY(-0.4); opacity: 0.6; } /* negative Y */
          75%  { transform: scaleY(-1); opacity: 1; }     /* full flip */
          100% { transform: scaleY(0.4); opacity: 0.6; }
        }
      `}</style>
    </div>
  );
};

export default Loader;
