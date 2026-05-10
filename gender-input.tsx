import React, { useState } from 'react';
import { ChevronLeft, Loader2 } from 'lucide-react';
import './create.css';

interface GenderInputProps {
  onBack: () => void;
  onNext: () => void;
  gender: 'female' | 'male' | 'custom' | null;
  setGender: (gender: 'female' | 'male' | 'custom' | null) => void;
}

export default function GenderInput({ onBack, onNext, gender, setGender }: GenderInputProps) {
  const [error, setError] = useState(false);
  const [isLoading, setIsLoading] = useState(false);

  const handleNext = () => {
    if (!gender) {
      setError(true);
      return;
    }
    setIsLoading(true);
    setTimeout(() => {
      onNext();
    }, 2000);
  };

  return (
    <div className="create-container">
      <div className="w-full flex flex-row items-center mb-6 px-2">
        <button onClick={onBack} className="p-2">
          <ChevronLeft size={24} className="text-[#C0C0C0]" />
        </button>
      </div>
      <h1 className="text-2xl font-bold px-4 mb-2 self-start w-full">What's your gender?</h1>
      <p className="px-4 text-sm text-[#C0C0C0] mb-6 self-start">You can change who sees your gender on your profile later.</p>

      {error && (
        <div className="flex flex-col gap-2 mb-4 w-full">
          <div className="w-full h-[1px] bg-[#333333]"></div>
          <div className="flex items-center gap-2 px-4 py-2">
            <div className="w-5 h-5 rounded-full border border-[#C0C0C0] flex items-center justify-center text-xs text-[#C0C0C0]">i</div>
            <span className="text-[#C0C0C0] text-sm">Please Choose a gender option.</span>
          </div>
          <div className="w-full h-[1px] bg-[#333333]"></div>
        </div>
      )}

      <div className="w-[330px] mx-auto mb-8 border border-gray-400 rounded-xl overflow-hidden">
        {['female', 'male', 'custom'].map((g, i) => (
          <div 
            key={g} 
            className={`flex justify-between items-center py-3 px-4 cursor-pointer ${i !== 2 ? 'border-b border-gray-400' : ''}`} 
            onClick={() => { setGender(g as any); setError(false); }}
          >
            <span className="capitalize text-sm">{g}</span>
            <div className={`w-5 h-5 rounded-full border-[1.5px] ${gender === g ? 'border-[#C0C0C0]' : 'border-[#555555]'} relative`}>
              {gender === g && <div className="w-2.5 h-2.5 rounded-full bg-[#333333] absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2"></div>}
            </div>
          </div>
        ))}
      </div>

      <button
        type="button"
        className="w-[330px] mx-auto bg-[#333333] text-[#C0C0C0] py-3 h-[45px] rounded-full  transition duration-200 flex items-center justify-center gap-2"
        onClick={handleNext}
      >
        {isLoading ? <Loader2 className="animate-spin" size={20} /> : 'Next'}
      </button>
    </div>
  );
}
