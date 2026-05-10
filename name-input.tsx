import React, { useState, useRef, useEffect } from 'react';
import { ChevronLeft, X, Loader2 } from 'lucide-react';
import './create.css';

interface NameInputProps {
  onBack: () => void;
  onNext: () => void;
  firstName: string;
  setFirstName: (name: string) => void;
  surname: string;
  setSurname: (surname: string) => void;
}

export default function NameInput({ onBack, onNext, firstName, setFirstName, surname, setSurname }: NameInputProps) {
  const [isLoading, setIsLoading] = useState(false);
  const [errors, setErrors] = useState({ firstName: false, surname: false });
  const [isFirstNameFocused, setIsFirstNameFocused] = useState(false);
  const [isSurnameFocused, setIsSurnameFocused] = useState(false);
  const firstNameRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    firstNameRef.current?.focus();
  }, []);

  const handleNext = () => {
    const authenticNameRegex = /^[A-Za-z]+((\s)?([A-Za-z])+)*$/;
    const fakeNames = ["admin", "test", "null", "undefined", "user", "anonymous", "fake", "name"];
    
    const isFirstNameInvalid = !firstName || firstName.trim().length < 2 || !authenticNameRegex.test(firstName.trim()) || fakeNames.includes(firstName.trim().toLowerCase());
    const isSurnameInvalid = !surname || surname.trim().length < 2 || !authenticNameRegex.test(surname.trim()) || fakeNames.includes(surname.trim().toLowerCase());

    const newErrors = {
      firstName: isFirstNameInvalid,
      surname: isSurnameInvalid,
    };
    setErrors(newErrors);

    if (newErrors.firstName || newErrors.surname) {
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
      <h1 className="text-2xl font-bold px-4 mb-2 self-start w-full">What's your name?</h1>
      <p className="px-4 text-sm text-[#C0C0C0] mb-6 self-start">Enter the name you use in real life.</p>

      <div className="flex gap-2 w-full px-4 mb-6">
        <div className="relative w-full">
          <label htmlFor="firstName" className={`absolute left-4 transition-all duration-200 pointer-events-none ${firstName || isFirstNameFocused ? 'top-1 text-[10px] text-[#C0C0C0]' : 'top-3.5 text-[#C0C0C0]'}`}>First name</label>
          <input
            ref={firstNameRef}
            id="firstName"
            type="text"
            className={`w-full px-4 pt-5 pb-2 bg-[#1F1F1F] border rounded-lg text-[#C0C0C0] focus:outline-none focus:border-[#C0C0C0] ${errors.firstName ? 'border-red-500' : 'border-[#555555]'}`}
            value={firstName}
            onFocus={() => setIsFirstNameFocused(true)}
            onBlur={() => setIsFirstNameFocused(false)}
            onChange={(e) => { setFirstName(e.target.value); if(errors.firstName) setErrors(p => ({...p, firstName: false})); }}
          />
          {errors.firstName && (
            <div className="absolute right-3 top-3.5 w-6 h-6 rounded-full border-2 border-red-500 flex items-center justify-center text-red-500 font-bold">!</div>
          )}
          {firstName && (
            <button
              className="absolute right-3 top-3.5 text-[#C0C0C0] ]"
              onClick={() => setFirstName('')}
            >
              <X size={16} />
            </button>
          )}
          {errors.firstName && <p className="text-red-500 text-[10px] mt-1 px-4">Enter an authentic first name.</p>}
        </div>
        <div className="relative w-full">
          <label htmlFor="surname" className={`absolute left-4 transition-all duration-200 pointer-events-none ${surname || isSurnameFocused ? 'top-1 text-[10px] text-[#C0C0C0]' : 'top-3.5 text-[#C0C0C0]'}`}>Surname</label>
          <input
            id="surname"
            type="text"
            className={`w-full px-4 pt-5 pb-2 bg-[#1F1F1F] border rounded-lg text-[#C0C0C0] focus:outline-none focus:border-[#C0C0C0] ${errors.surname ? 'border-red-500' : 'border-[#555555]'}`}
            value={surname}
            onFocus={() => setIsSurnameFocused(true)}
            onBlur={() => setIsSurnameFocused(false)}
            onChange={(e) => { setSurname(e.target.value); if(errors.surname) setErrors(p => ({...p, surname: false})); }}
          />
          {errors.surname && (
            <div className="absolute right-3 top-3.5 w-6 h-6 rounded-full border-2 border-red-500 flex items-center justify-center text-red-500 font-bold">!</div>
          )}
          {surname && (
            <button
              className="absolute right-3 top-3.5 text-[#C0C0C0] ]"
              onClick={() => setSurname('')}
            >
              <X size={16} />
            </button>
          )}
          {errors.surname && <p className="text-red-500 text-[10px] mt-1 px-4">Enter an authentic surname.</p>}
        </div>
      </div>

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
