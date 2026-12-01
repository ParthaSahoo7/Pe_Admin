import React from 'react';

const Navbar = ({ name, icon: Icon, isActive, onClick }) => {
  const isComponent = typeof Icon === 'function' || (typeof Icon === 'object' && Icon !== null && !Icon.src && typeof Icon.$$typeof === 'symbol');

  return (
    <div className="flex items-center font-inter">
      {Icon && (
        <button
          className={`w-8 h-8 rounded-full flex justify-center cursor-pointer transition-colors duration-200 items-center ${
            isActive ? 'bg-[#FF725E]' : 'bg-gray-500'
          }`}
          onClick={onClick}
          style={{ marginRight: '0.5rem' }}
        >
          {isComponent ? (
            <Icon className="w-4 h-4 text-white" />
          ) : (
            <img
              src={Icon}
              alt={`${name} Icon`}
              className={`w-4 h-4 ${isActive ? 'invert' : ''}`}
            />
          )}
        </button>
      )}
      <span className={`text-lg ${isActive ? 'text-[#FF725E]' : 'text-gray-300'} font-lexend`}>{name}</span>
    </div>
  );
};

export default Navbar;