import React, { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { X, Send, ImageIcon, Loader2 } from 'lucide-react';
import { ref, push, set } from 'firebase/database';
import { db } from '../lib/firebase';
import { uploadToTelegram } from '../lib/telegram';
import './story.css';

export default function StoryCreate({ onBack }: { onBack: () => void }) {
  const [selectedMedia, setSelectedMedia] = useState<string | null>(null);
  const [fileToUpload, setFileToUpload] = useState<File | null>(null);
  const [mediaType, setMediaType] = useState<'image' | 'video' | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  
  const fileInputRef = useRef<HTMLInputElement>(null);
  
  const handleMediaSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      const url = URL.createObjectURL(file);
      setSelectedMedia(url);
      setFileToUpload(file);
      setMediaType(file.type.startsWith('video') ? 'video' : 'image');
    }
  };

  const handleCreate = async () => {
    if (!fileToUpload) return;
    setIsUploading(true);
    setUploadProgress(10);
    
    try {
      const reader = new FileReader();
      reader.readAsDataURL(fileToUpload);
      reader.onload = async () => {
        setUploadProgress(40);
        const base64 = reader.result as string;
        const telegramFileId = await uploadToTelegram(base64, fileToUpload.name);
        
        setUploadProgress(80);
        if (telegramFileId) {
          const currentUserId = localStorage.getItem("uid") || "anonymous";
          const newStoryRef = push(ref(db, 'stories'));
          await set(newStoryRef, {
            id: newStoryRef.key,
            userId: currentUserId,
            userName: localStorage.getItem("profileName") || "User",
            userPic: localStorage.getItem("profilePic") || null,
            mediaFileId: telegramFileId,
            mediaType: mediaType,
            timestamp: Date.now()
          });
          setUploadProgress(100);
          setTimeout(() => {
            onBack();
          }, 300);
        } else {
          setIsUploading(false);
          alert("Failed to upload story");
        }
      };
    } catch (e) {
      console.error(e);
      setIsUploading(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-[#1F1F1F] z-[200] flex flex-col font-sans">
      {!selectedMedia ? (
        <div className="flex flex-col h-full h-screen h-[100dvh]">
          <div className="flex justify-between items-center p-4 border-b border-[#333333]">
            <button onClick={onBack} className="p-2 -ml-2 rounded-full hover:bg-[#333333] transition-colors"><X size={24} color="#C0C0C0" /></button>
            <h2 className="text-[#C0C0C0] font-bold text-lg">Add to Story</h2>
            <div className="w-8"></div>
          </div>
          
          <div className="flex-1 p-4 flex flex-col items-center justify-center">
             <div 
               className="w-full h-64 bg-[#333333] rounded-2xl p-6 flex flex-col items-center justify-center border-2 border-dashed border-[#C0C0C0]/30 cursor-pointer hover:bg-[#444444] transition-colors"
               onClick={() => fileInputRef.current?.click()}
             >
                <ImageIcon size={48} color="#C0C0C0" className="mb-2 opacity-50" />
                <span className="text-[#C0C0C0] font-semibold text-lg">Select from Gallery</span>
                <span className="text-[#C0C0C0]/50 mt-1">Photos & Videos only</span>
                <input 
                  type="file" 
                  ref={fileInputRef} 
                  accept="image/*,video/*" 
                  className="hidden" 
                  onChange={handleMediaSelect}
                />
             </div>
          </div>
        </div>
      ) : (
        <div className="flex flex-col h-full h-[100dvh] relative bg-black">
          {/* Top Progress Bar */}
          {isUploading && (
            <div className="absolute top-0 left-0 w-full h-1 bg-[#333333] z-[60]">
               <div className="h-full bg-[#C0C0C0] transition-all duration-300 ease-out" style={{ width: `${uploadProgress}%` }}></div>
            </div>
          )}
          
          {/* Top Controls */}
          <div className="absolute top-0 left-0 w-full p-4 pt-6 flex justify-between items-start z-50 bg-gradient-to-b from-black/60 to-transparent">
             <button onClick={() => !isUploading && setSelectedMedia(null)} className="p-2 bg-black/40 backdrop-blur-md rounded-full shadow-lg" disabled={isUploading}>
                <X size={24} color="#C0C0C0" />
             </button>
          </div>
          
          {/* Main Media Area */}
          <div className="flex-1 w-full h-full flex items-center justify-center overflow-hidden relative">
             {mediaType === 'video' ? (
                <video src={selectedMedia} className={`w-full h-full object-contain transition-opacity duration-300 ${isUploading ? 'opacity-30' : 'opacity-100'}`} autoPlay loop muted playsInline />
             ) : (
                <img src={selectedMedia} className={`w-full h-full object-contain transition-opacity duration-300 ${isUploading ? 'opacity-30' : 'opacity-100'}`} alt="Story" />
             )}
             
             {isUploading && (
               <div className="absolute inset-0 z-40 flex items-center justify-center">
                 <div className="w-full h-full p-4 flex flex-col justify-between animate-pulse">
                    <div className="flex justify-between items-start mt-16">
                       <div className="w-12 h-12 rounded-full bg-[#C0C0C0]/20"></div>
                       <div className="w-32 h-8 rounded-full bg-[#C0C0C0]/20"></div>
                    </div>
                    <div className="w-full h-64 bg-[#C0C0C0]/10 rounded-2xl mx-auto my-auto"></div>
                    <div className="w-2/3 h-6 bg-[#C0C0C0]/20 rounded mb-8 self-center"></div>
                 </div>
               </div>
             )}
          </div>
          
          {/* Bottom Controls */}
          <div className="absolute bottom-0 left-0 w-full p-4 flex justify-between items-center z-50 bg-gradient-to-t from-black/80 to-transparent">
             <div className="flex bg-[#1F1F1F] p-1 rounded-full items-center gap-2 overflow-hidden w-auto border border-[#333333] pr-3">
                <div className="w-8 h-8 rounded-full bg-[#333333] ml-1 overflow-hidden shrink-0">
                  {localStorage.getItem('profilePic') !== 'null' && <img src={localStorage.getItem('profilePic') || undefined} className="w-full h-full object-cover" />}
                </div>
                <span className="text-[#C0C0C0] text-sm font-semibold truncate max-w-[100px]">Your Story</span>
             </div>
             
             <button onClick={handleCreate} disabled={isUploading} className="bg-[#1F1F1F] text-[#C0C0C0] hover:bg-[#333333] px-5 py-2.5 rounded-full font-semibold shadow-lg flex items-center justify-center min-w-[120px] gap-2 transition-transform active:scale-95 border border-[#C0C0C0]/20">
                {isUploading ? <Loader2 size={18} className="animate-spin text-[#C0C0C0]" /> : <>Share <Send size={16} /></>}
             </button>
          </div>

          {isUploading && <div className="absolute inset-0 z-[100]" />}
        </div>
      )}
    </div>
  );
}
