import React from 'react';
import './lanugage.css';

interface LanguageSelectorProps {
  isOpen: boolean;
  onClose: () => void;
  onSelect: (lang: 'en' | 'bn') => void;
}

export default function LanguageSelector({ isOpen, onClose, onSelect }: LanguageSelectorProps) {
  if (!isOpen) return null;

  return (
    <div className="language-container" onClick={onClose}>
      <div className="language-modal" onClick={(e) => e.stopPropagation()}>
        <h2 className="text-lg font-bold mb-4">Select Language</h2>
        <div className="flex flex-col gap-2">
          <button onClick={() => onSelect('en')} className="p-2 ] rounded">
            English (US)
          </button>
          <button onClick={() => onSelect('bn')} className="p-2 ] rounded">
            বাংলা (Bangla)
          </button>
        </div>
      </div>
    </div>
  );
}
