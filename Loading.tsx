import React from 'react';
import { Menu } from 'lucide-react';

export default function Loading() {
  return (
    <div className="flex flex-col items-center justify-center h-screen bg-[#1F1F1F] relative">
      <div className="mb-4">
        <img 
          src="https://st.depositphotos.com/1067091/2440/v/450/depositphotos_24403569-stock-illustration-biohazard-symbol.jpg" 
          alt="Logo" 
          className="w-20 h-20 rounded-full object-cover invert grayscale opacity-80 mix-blend-screen" 
          referrerPolicy="no-referrer"
        />
      </div>
      <div className="fixed bottom-10 flex flex-col items-center gap-1">
        <div className="text-gray-400 text-sm">From</div>
        <div className="text-[#C0C0C0] font-bold">Citizen - X</div>
      </div>
    </div>
  );
}
