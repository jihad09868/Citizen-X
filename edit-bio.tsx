import React, { useState, useEffect } from 'react';
import { ArrowLeft } from 'lucide-react';

export default function EditBio({ onBack, animate = true }: { onBack: () => void, animate?: boolean }) {
  const [bio, setBio] = useState('');
  const [loading, setLoading] = useState(animate);

  useEffect(() => {
    const savedBio = localStorage.getItem('profileBio');
    if (savedBio) setBio(savedBio);
    let timer: any;
    if (animate) {
        timer = setTimeout(() => setLoading(false), 1500);
    }
    return () => {
        if (timer) clearTimeout(timer);
    };
  }, [animate]);

  const handleSave = async () => {
    if (!bio.trim()) return;
    localStorage.setItem('profileBio', bio);
    try {
        const { update, ref } = await import("firebase/database");
        const { db } = await import("../lib/firebase");
        const uid = localStorage.getItem('uid');
        if (uid) {
           await update(ref(db, `users/${uid}`), { bio });
        }
    } catch(e) {
        console.error("Failed to update bio in DB", e);
    }
    window.dispatchEvent(new Event('profileUpdated'));
    onBack();
  };

  if (loading) {
    return (
      <div className="bg-white min-h-screen">
        <style>{`
          @keyframes progress-bar {
            0% { width: 0%; }
            20% { width: 15%; }
            40% { width: 35%; }
            60% { width: 75%; }
            80% { width: 85%; }
            100% { width: 100%; }
          }
          .animate-progress-bar {
            animation: progress-bar 1.5s ease-out forwards;
          }
        `}</style>
        <div className="fixed top-0 left-0 w-full h-1 bg-gray-200 z-50">
          <div className="h-full bg-black animate-progress-bar"></div>
        </div>
        <div className="animate-pulse p-4">
          <div className="h-10 w-full bg-gray-200 rounded mb-4"></div>
          <div className="h-32 w-full bg-gray-200 rounded mb-4"></div>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-gray-100 min-h-screen flex flex-col overflow-x-hidden [&::-webkit-scrollbar]:hidden">
      {/* Top Bar */}
      <div className="sticky top-0 bg-white p-3 flex items-center z-40 border-b border-gray-200">
        <button onClick={onBack} className="flex-shrink-0 active:scale-95 transition-transform">
          <ArrowLeft size={24} />
        </button>
        <h1 className="font-bold text-lg flex-1 text-center pr-6">Edit bio</h1>
      </div>

      <div className="p-4 flex-1 bg-white">
        <h2 className="font-bold text-lg mb-2">Bio</h2>
        <div className="relative">
          <textarea 
            className="w-full bg-gray-100 rounded-lg p-3 pb-8 text-left resize-none outline-none focus:ring-1 focus:ring-gray-300 [&::-webkit-scrollbar]:hidden"
            rows={4}
            maxLength={250}
            placeholder="Describe who you are"
            value={bio}
            onChange={(e) => setBio(e.target.value)}
          ></textarea>
          <div className="absolute bottom-2 right-3 text-xs text-gray-500 font-semibold">{250 - bio.length}</div>
        </div>
        <p className="text-gray-500 text-sm mt-3 px-0 w-full text-left leading-tight">
          Try adding a short bio tell people more about yourself. Your bio is public and limited to 250 characters.
        </p>
      </div>

      <div className="p-4 bg-white mt-auto">
        <button 
          className="w-full h-[40px] bg-black text-white rounded-lg font-normal text-lg active:scale-95 transition-transform"
          onClick={handleSave}
        >
          Save
        </button>
        <p className="text-center text-gray-500 text-sm mt-2 font-normal">Your bio is Public</p>
      </div>
    </div>
  );
}
