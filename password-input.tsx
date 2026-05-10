import React, { useState } from 'react';
import { ChevronLeft, Loader2, Eye, EyeOff, Check } from 'lucide-react';
import './create.css';

interface PasswordInputProps {
  onBack: () => void;
  onNext: () => void;
  password: string;
  setPassword: (password: string) => void;
}

export default function PasswordInput({ onBack, onNext, password, setPassword }: PasswordInputProps) {
  const [showPassword, setShowPassword] = useState(false);
  const [rememberInfo, setRememberInfo] = useState(true);
  const [error, setError] = useState(false);
  const [isLoading, setIsLoading] = useState(false);

  const handleNext = () => {
    if (password.length < 6) {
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
      <h1 className="text-2xl font-bold px-4 mb-2 self-start w-full">Create a password</h1>
      <p className="px-4 text-xs text-[#C0C0C0] mb-4 self-start">
        Create a password with at least six letters or numbers.
      </p>

      <div className="w-[330px] mx-auto mb-6 relative">
        <input
          type={showPassword ? 'text' : 'password'}
          value={password}
          onChange={(e) => {
            setPassword(e.target.value);
            setError(false);
          }}
          className={`w-full h-[50px] p-4 border rounded-lg ${error ? 'border-red-500' : 'border-[#555555]'}`}
          placeholder="Password"
        />
        <button
          type="button"
          className="absolute right-4 top-4 text-[#C0C0C0]"
          onClick={() => setShowPassword(!showPassword)}
        >
          {showPassword ? <EyeOff size={20} /> : <Eye size={20} />}
        </button>
        {error && (
          <p className="text-red-500 text-xs mt-2">
            This password is too short. Create a longer password with at least six letters and numbers.
          </p>
        )}
      </div>

      <div className="w-[330px] mx-auto mb-8 flex items-center gap-2 cursor-pointer" onClick={() => setRememberInfo(!rememberInfo)}>
        <div className={`w-4 h-4 flex items-center justify-center rounded border ${rememberInfo ? 'bg-[#333333] border-[#C0C0C0]' : 'bg-[#1F1F1F] border-[#555555]'}`}>
            {rememberInfo && <Check size={12} className="text-[#C0C0C0]" />}
        </div>
        <span className="text-xs text-[#C0C0C0] font-normal">Remember login info.</span>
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
