import React, { useState } from 'react';
import { ChevronLeft, Loader2 } from 'lucide-react';
import './create.css';

interface AgreeProps {
  onBack: () => void;
  onAgree: () => void;
}

export default function Agree({ onBack, onAgree }: AgreeProps) {
  const [isLoading, setIsLoading] = useState(false);

  const handleAgree = () => {
    setIsLoading(true);
    setTimeout(() => {
      onAgree();
    }, 2000);
  };

  return (
    <div className="create-container overflow-hidden">
      <div className="w-full flex flex-row items-center mb-6 px-2">
        <button onClick={onBack} className="p-2">
          <ChevronLeft size={24} className="text-[#C0C0C0]" />
        </button>
      </div>
      <h1 className="text-[18px] tracking-tight font-bold px-4 mb-4 self-start w-full leading-tight">Agree to ChatF57's terms and policies</h1>
      
      <div className="px-4 text-[12px] text-[#C0C0C0] w-full mb-[10px] self-start leading-snug font-normal">
        People who use our service may have uploaded your contact information to ChatF57.
      </div>
      
      <div className="px-4 text-[12px] text-[#C0C0C0] w-full mb-[10px] self-start leading-snug font-normal">
        By tapping I agree, you agree to create an account and to ChatF57's terms, Privacy and Cookies Policy.
      </div>
      
      <div className="px-4 text-[12px] text-[#C0C0C0] w-full mb-[20px] self-start leading-snug font-normal">
        The Praivacy Policy Describles the ways we can use the information we cann't collect when you create an account.
      </div>

      <button
        type="button"
        className="w-[330px] mx-auto bg-[#333333] text-[#C0C0C0] py-3 h-[40px] rounded-full  transition duration-200 flex items-center justify-center gap-2 mb-[20px]"
        onClick={handleAgree}
      >
        {isLoading ? <Loader2 className="animate-spin" size={20} /> : 'I agree'}
      </button>
    </div>
  );
}
