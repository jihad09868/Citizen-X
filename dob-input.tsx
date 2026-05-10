import React, { useState, useEffect, useRef } from 'react';
import { ChevronLeft, Loader2 } from 'lucide-react';
import './create.css';

interface DOBInputProps {
  onBack: () => void;
  onNext: () => void;
  day: number;
  setDay: (day: number) => void;
  month: number;
  setMonth: (month: number) => void;
  year: number;
  setYear: (year: number) => void;
}

const PickerColumn = ({ items, selectedIndex, onChange }: { items: (string | number)[], selectedIndex: number, onChange: (idx: number) => void }) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const ITEM_HEIGHT = 36;
  const isScrolling = useRef(false);
  const timeoutRef = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  useEffect(() => {
    if (containerRef.current && !isScrolling.current) {
       containerRef.current.scrollTop = selectedIndex * ITEM_HEIGHT;
    }
  }, [selectedIndex]);

  const handleScroll = (e: React.UIEvent<HTMLDivElement>) => {
    const idx = Math.round(e.currentTarget.scrollTop / ITEM_HEIGHT);
    
    isScrolling.current = true;
    clearTimeout(timeoutRef.current);
    timeoutRef.current = setTimeout(() => {
      isScrolling.current = false;
      if (idx !== selectedIndex && idx >= 0 && idx < items.length) {
         onChange(idx);
      }
    }, 100);
  };

  return (
    <div 
      className="flex-1 h-[108px] overflow-y-scroll [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden"
      ref={containerRef}
      onScroll={handleScroll}
    >
      <div className="h-[36px] flex-shrink-0" />
      {items.map((item, i) => (
         <div 
            key={i} 
            className={`h-[36px] flex-shrink-0 flex items-center justify-center text-[15px] cursor-pointer select-none transition-colors ${i === selectedIndex ? 'text-[#C0C0C0] font-normal' : 'text-[#C0C0C0]'}`}
            onClick={() => onChange(i)}
         >
           {item}
         </div>
      ))}
      <div className="h-[36px] flex-shrink-0" />
    </div>
  )
}

export default function DOBInput({ onBack, onNext, day, setDay, month, setMonth, year, setYear }: DOBInputProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [isLoading, setIsLoading] = useState(false);

  // Track initial DOB to compare changes
  const [initialDOB] = useState({ day, month, year });

  const days = Array.from({length: 31}, (_, i) => i + 1);
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const currentYear = new Date().getFullYear();
  // Allow years from current year down to 100 years ago
  const years = Array.from({length: 100}, (_, i) => currentYear - i);

  const [tempDayIdx, setTempDayIdx] = useState(0);
  const [tempMonthIdx, setTempMonthIdx] = useState(0);
  const [tempYearIdx, setTempYearIdx] = useState(0);

  useEffect(() => {
    if (isOpen) {
      setTempDayIdx(day - 1);
      setTempMonthIdx(month);
      const yIdx = years.findIndex(y => y === year);
      setTempYearIdx(yIdx >= 0 ? yIdx : 0);
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen]);

  const hasChanged = tempDayIdx !== (day - 1) || 
                     tempMonthIdx !== month || 
                     tempYearIdx !== years.findIndex(y => y === year);

  const dateForDisplay = new Date(year, month, day);
  const formattedDate = dateForDisplay.toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' });

  const calculateAge = (y: number, m: number, d: number) => {
    const today = new Date();
    let age = today.getFullYear() - y;
    const mDiff = today.getMonth() - m;
    if (mDiff < 0 || (mDiff === 0 && today.getDate() < d)) {
        age--;
    }
    return age < 0 ? 0 : age;
  };

  const handleNext = () => {
    setIsLoading(true);
    setTimeout(() => {
        onNext();
        setIsLoading(false);
    }, 2000);
  };

  const handleSetDate = () => {
    if (hasChanged) {
       setDay(days[tempDayIdx]);
       setMonth(tempMonthIdx);
       setYear(years[tempYearIdx]);
       setIsOpen(false);
    }
  };

  return (
    <div className="create-container">
      <div className="w-full flex flex-row items-center mb-6 px-2">
        <button onClick={onBack} className="p-2">
          <ChevronLeft size={24} className="text-[#C0C0C0]" />
        </button>
      </div>
      <h1 className="text-2xl font-bold px-4 mb-2 self-start w-full">What's your date of birth?</h1>
      <p className="px-4 text-sm text-[#C0C0C0] mb-6 self-start">Choose your date of birth. You can always make this private later.</p>
      
      <div className="w-full px-4 mb-6">
        <div 
          className="w-full h-[50px] p-4 border rounded-lg bg-[#1F1F1F] cursor-pointer flex flex-col justify-center"
          onClick={() => setIsOpen(true)}
        >
          <p className="text-[#C0C0C0] text-[10px]">Date of birth ({calculateAge(year, month, day)} years old)</p>
          <p className="font-normal text-md">{formattedDate}</p>
        </div>
      </div>

      {isOpen && (
        <div 
          className="fixed inset-0 bg-[#333333]/50 flex items-center justify-center p-4 z-50 transition-opacity"
          onClick={() => setIsOpen(false)}
        >
          <div 
            className="bg-[#1F1F1F] rounded-lg w-full max-w-sm shadow-xl overflow-hidden flex flex-col"
            onClick={(e) => e.stopPropagation()}
          >
            <h2 className="text-lg font-normal px-4 py-3 text-[#C0C0C0]">Set date</h2>
            <div className="w-full border-t border-[#555555]"></div>
            
            <div className="relative flex justify-center items-center h-[108px] w-[80%] mx-auto my-6 gap-2">
                {/* Selector Lines */}
                <div className="absolute top-1/2 left-0 right-0 h-[36px] -translate-y-1/2 pointer-events-none flex gap-2 w-full">
                    <div className="flex-1 border-y border-[#C0C0C0] mx-1"></div>
                    <div className="flex-1 border-y border-[#C0C0C0] mx-1"></div>
                    <div className="flex-1 border-y border-[#C0C0C0] mx-1"></div>
                </div>

                <PickerColumn items={days} selectedIndex={tempDayIdx} onChange={setTempDayIdx} />
                <PickerColumn items={months} selectedIndex={tempMonthIdx} onChange={setTempMonthIdx} />
                <PickerColumn items={years} selectedIndex={tempYearIdx} onChange={setTempYearIdx} />
            </div>
            
            <div className="w-full border-t border-[#555555]"></div>
            <div className="flex items-center w-full h-[50px]">
              <button 
                onClick={() => setIsOpen(false)} 
                className="flex-1 h-full text-[#C0C0C0] font-normal ] ] transition-colors"
              >
                Cancel
              </button>
              <div className="h-full border-l border-[#555555]"></div>
              <button 
                onClick={handleSetDate} 
                disabled={!hasChanged}
                className={`flex-1 h-full font-normal ] ] transition-colors ${hasChanged ? 'text-[#C0C0C0]' : 'text-[#555555]'}`}
              >
                Set
              </button>
            </div>
          </div>
        </div>
      )}

      <button
        type="button"
        className="w-[345px] bg-[#333333] text-[#C0C0C0] py-3 h-[47px] rounded-full  transition duration-200 flex items-center justify-center gap-2"
        onClick={handleNext}
      >
        {isLoading ? <Loader2 className="animate-spin" size={20} /> : 'Next'}
      </button>
    </div>
  );
}
