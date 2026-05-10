import React, { useState } from 'react';
import { ChevronLeft, Loader2, X } from 'lucide-react';
import { motion } from 'motion/react';
import './create.css';

interface MobileInputProps {
  onBack: () => void;
  onNext: () => void;
  mobile: string;
  setMobile: (mobile: string) => void;
  onSwitchToEmail: () => void;
  authError?: string | null;
}

export default function MobileInput({ onBack, onNext, mobile, setMobile, onSwitchToEmail, authError }: MobileInputProps) {
  const [error, setError] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [isSwitching, setIsSwitching] = useState(false);
  const [isFocused, setIsFocused] = useState(false);

  const handleNext = () => {
    if (!mobile || mobile.length < 5) {
      setError(true);
      return;
    }
    setIsLoading(true);
    setTimeout(() => {
      onNext();
    }, 1500);
  };

  const handleSwitch = () => {
    setIsSwitching(true);
    setTimeout(() => {
      onSwitchToEmail();
    }, 3000);
  };

  return (
    <div className="create-container">
      {isSwitching && (
        <motion.div
          initial={{ width: "0%" }}
          animate={{ width: ["0%", "70%", "100%"] }}
          transition={{ duration: 3, times: [0, 0.66, 1], ease: ["easeOut", "easeIn"] }}
          className="fixed top-0 left-0 h-[5px] bg-[#333333] z-50 pointer-events-none"
        />
      )}
      
      <div className="w-full flex flex-row items-center mb-6 px-2">
        <button onClick={onBack} className="p-2">
          <ChevronLeft size={24} className="text-[#C0C0C0]" />
        </button>
      </div>
      <h1 className="text-[22px] tracking-tight whitespace-nowrap font-bold px-4 mb-2 self-start w-full">What's your mobile number?</h1>
      <p className="px-4 text-[13px] text-[#C0C0C0] mb-6 self-start">
        Enter the mobile number at which you can be contacted. No one will see this on your profile.
      </p>

      <div className="w-[330px] mx-auto mb-1 relative">
        <label htmlFor="mobile" className={`absolute left-4 transition-all duration-200 pointer-events-none ${mobile || isFocused ? 'top-1 text-[10px] text-[#C0C0C0]' : 'top-3.5 text-[#C0C0C0]'}`}>Mobile number</label>
        <input
          id="mobile"
          type="tel"
          value={mobile}
          onFocus={() => setIsFocused(true)}
          onBlur={() => setIsFocused(false)}
          onChange={(e) => {
            const onlyNums = e.target.value.replace(/\D/g, '');
            setMobile(onlyNums);
            if (error) setError(false);
          }}
          className={`w-full px-4 pt-5 pb-2 bg-[#1F1F1F] border rounded-lg text-[#C0C0C0] focus:outline-none focus:border-[#C0C0C0] ${error ? 'border-red-500' : 'border-[#555555]'}`}
        />
        {error && (
          <div className="absolute right-3 top-3.5 w-6 h-6 rounded-full border-2 border-red-500 flex items-center justify-center text-red-500 font-bold">!</div>
        )}
        {mobile && !error && (
          <button
            className="absolute right-3 top-3.5 text-[#C0C0C0] ]"
            onClick={() => setMobile('')}
          >
             <X size={16} />
          </button>
        )}
      </div>

      {authError && (
        <p className="w-[330px] mx-auto text-red-500 text-[11px] mb-4 font-semibold">
          {authError}
        </p>
      )}

      {error && !authError ? (
        <p className="w-[330px] mx-auto text-red-500 text-[11px] mb-4 font-semibold">
          Mobile number required.
        </p>
      ) : (
        !authError && <div className="mb-4" />
      )}

      <p className="w-[330px] mx-auto text-[11px] text-[#C0C0C0] mb-6 font-normal leading-snug">
        You'll also receive SMS from us and can otp out at any time.
      </p>

      <button
        type="button"
        className="w-[330px] mx-auto bg-[#333333] text-[#C0C0C0] py-3 h-[40px] rounded-full  transition duration-200 flex items-center justify-center gap-2 mb-4"
        onClick={handleNext}
      >
        {isLoading ? <Loader2 className="animate-spin" size={20} /> : 'Next'}
      </button>

      <button
        type="button"
        className="w-[330px] mx-auto bg-transparent border border-[#C0C0C0] text-[#C0C0C0] py-2 h-[40px] px-4 rounded-full ] transition duration-200 flex items-center justify-center font-semibold text-[13px]"
        onClick={handleSwitch}
      >
        Sign up with email adress
      </button>
    </div>
  );
}
