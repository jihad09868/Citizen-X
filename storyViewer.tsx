import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { X } from 'lucide-react';
import { ref, get, set, remove, push } from 'firebase/database';
import { db } from '../lib/firebase';
import { REACTIONS } from './react';
import './story.css';

export default function StoryViewer({ stories, initialIndex, onClose }: { stories: any[], initialIndex: number, onClose: () => void }) {
  const [currentIndex, setCurrentIndex] = useState(initialIndex);
  const [sequence] = useState<string[]>(() => stories.map(s => s.id));
  const [progress, setProgress] = useState(0);
  const [showViewers, setShowViewers] = useState(false);
  const [viewers, setViewers] = useState<any[]>([]);

  const currentStoryId = sequence[currentIndex];
  const currentStory = stories.find(s => s.id === currentStoryId) || stories[currentIndex];
  const currentUserId = localStorage.getItem("uid") || "anonymous";
  const isOwner = currentStory?.userId === currentUserId;

  useEffect(() => {
    if (!currentStory) return;

    // Record view
    if (!isOwner) {
      const viewRef = ref(db, `stories/${currentStory.id}/views/${currentUserId}`);
      set(viewRef, {
        userId: currentUserId,
        userName: localStorage.getItem("profileName") || "User",
        userPic: localStorage.getItem("profilePic") || null,
        timestamp: Date.now()
      });
    }

    setProgress(0);
    let interval: any;
    
    if (currentStory.mediaType === 'image') {
       interval = setInterval(() => {
          setProgress(p => {
             if (p >= 100) return 100;
             return p + 0.5; // 200 steps * 50ms = 10000ms = 10s
          });
       }, 50);
    }
    
    return () => {
       if (interval) clearInterval(interval);
    };
  }, [currentIndex, currentStory?.id, isOwner]);

  useEffect(() => {
    if (progress >= 100) {
       if (currentIndex < sequence.length - 1) {
           setCurrentIndex(c => c + 1);
       } else {
           onClose();
       }
    }
  }, [progress, currentIndex, sequence.length, onClose]);

  const [floatingReactions, setFloatingReactions] = useState<{ id: string; icon: any; x: number }[]>([]);
  const [reactionsList, setReactionsList] = useState<any[]>([]);

  useEffect(() => {
      if (isOwner && currentStory) {
          get(ref(db, `stories/${currentStory.id}/views`)).then(snap => {
              if (snap.exists()) {
                  const data = snap.val();
                  setViewers(Object.values(data));
              } else {
                  setViewers([]);
              }
          });
          get(ref(db, `stories/${currentStory.id}/reactions`)).then(snap => {
              if (snap.exists()) {
                  const data = snap.val();
                  setReactionsList(Object.values(data));
              } else {
                  setReactionsList([]);
              }
          });
      }
  }, [currentStory?.id, isOwner]);

  const handleVideoTimeUpdate = (e: any) => {
     if (currentStory?.mediaType !== 'video') return;
     const video = e.target;
     if (video.currentTime >= 300) {
         setProgress(100);
         video.pause();
         return;
     }
     const duration = Math.min(video.duration, 300) || 1;
     const percent = (video.currentTime / duration) * 100;
     setProgress(percent);
  };
  
  const handleVideoEnded = () => {
      if (currentIndex < stories.length - 1) {
         setCurrentIndex(c => c + 1);
      } else {
         onClose();
      }
  };

  const nextStory = () => {
    if (currentIndex < stories.length - 1) {
      setCurrentIndex(c => c + 1);
      setProgress(0);
    } else {
      onClose();
    }
  };

  const prevStory = () => {
    if (currentIndex > 0) {
      setCurrentIndex(c => c - 1);
      setProgress(0);
    } else {
      setProgress(0);
    }
  };

  const handleReaction = (reactionId: string, icon: React.ReactNode) => {
     if (isOwner) return;

     // Add floating animation
     const newId = Math.random().toString(36);
     setFloatingReactions(prev => [...prev, { id: newId, icon, x: Math.random() * 60 + 20 }]);
     setTimeout(() => {
        setFloatingReactions(prev => prev.filter(r => r.id !== newId));
     }, 2000);

     // Send reaction
     const reactionRef = ref(db, `stories/${currentStory.id}/reactions/${currentUserId}`);
     get(reactionRef).then(snap => {
         const existing = snap.exists() ? snap.val() : {};
         const counts = existing.counts || {};
         counts[reactionId] = (counts[reactionId] || 0) + 1;
         
         set(reactionRef, {
             userId: currentUserId,
             userName: localStorage.getItem("profileName") || "User",
             userPic: localStorage.getItem("profilePic") || null,
             counts,
             lastInteraction: Date.now()
         });
     });
  };

  if (!currentStory) return null;

  const hoursLeft = Math.floor(24 - (Date.now() - currentStory.timestamp) / (1000 * 60 * 60));

  return (
    <motion.div 
      initial={{ opacity: 0, scale: 0.95 }}
      animate={{ opacity: 1, scale: 1 }}
      exit={{ opacity: 0, scale: 0.95 }}
      transition={{ duration: 0.2 }}
      className="fixed inset-0 z-[200] bg-black flex flex-col"
    >
       {/* Progress Bars */}
       <div className="absolute top-0 left-0 w-full pt-2 px-2 flex gap-1 z-50">
          {stories.map((s, i) => (
             <div key={s.id} className="h-1 flex-1 bg-white/30 rounded-full overflow-hidden">
                <div 
                   className="h-full bg-white transition-all duration-75" 
                   style={{ width: i < currentIndex ? '100%' : i === currentIndex ? `${progress}%` : '0%' }}
                />
             </div>
          ))}
       </div>

       {/* Header */}
       <div className="absolute top-4 left-0 w-full px-4 flex items-center justify-between z-50">
          <div 
             className="flex items-center gap-2 cursor-pointer active:scale-95 transition-transform" 
             onClick={() => {
                window.dispatchEvent(new CustomEvent('openProfile', { detail: { uid: currentStory.userId } }));
                onClose();
             }}
          >
             <div className="w-10 h-10 rounded-full border border-white/50 bg-[#333333] overflow-hidden">
                {currentStory.userPic && currentStory.userPic !== 'null' && (
                   <img src={currentStory.userPic} className="w-full h-full object-cover" />
                )}
             </div>
             <div className="flex flex-col">
                <span className="text-white font-semibold drop-shadow-md">{currentStory.userName}</span>
                <span className="text-[#C0C0C0] text-[10px] font-medium drop-shadow-md">{hoursLeft}h</span>
             </div>
          </div>
          <button onClick={onClose} className="p-2 bg-black/40 rounded-full text-white backdrop-blur-md">
             <X size={20} />
          </button>
       </div>

       {/* Click areas for navigation */}
       <div className="absolute inset-0 z-40 flex">
          <div className="w-1/3 h-full" onClick={prevStory} />
          <div className="w-2/3 h-full" onClick={nextStory} />
       </div>

       {/* Media */}
       <div className="flex-1 w-full h-full flex justify-center items-center relative overflow-hidden bg-black pb-[80px]">
          {currentStory.mediaType === 'video' ? (
             <video key={currentStory.id} src={currentStory.mediaUrl} className="w-full h-full object-contain" autoPlay playsInline onTimeUpdate={handleVideoTimeUpdate} onEnded={handleVideoEnded} />
          ) : (
             <img src={currentStory.mediaUrl} className="w-full h-full object-contain" />
          )}
       </div>

       {/* Floating Reactions */}
       <AnimatePresence>
          {floatingReactions.map((r) => (
             <motion.div
                key={r.id}
                initial={{ opacity: 1, y: 0, scale: 0.5 }}
                animate={{ opacity: 0, y: -200, scale: 1.5 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 1.5, ease: "easeOut" }}
                className="absolute pointer-events-none z-[75] w-12 h-12 flex items-center justify-center [&>svg]:w-full [&>svg]:h-full"
                style={{ left: `${r.x}%`, bottom: '80px' }}
             >
                {r.icon}
             </motion.div>
          ))}
       </AnimatePresence>

       {/* Footer */}
       <div className="absolute bottom-0 w-full p-4 pb-6 z-50 bg-gradient-to-t from-black/80 to-transparent flex items-center justify-between pointer-events-auto">
          {isOwner ? (
             <button onClick={(e) => { e.stopPropagation(); setShowViewers(true); }} className="text-white flex items-center gap-2" style={{ zIndex: 60 }}>
                <div className="flex -space-x-2">
                   {viewers.slice(0, 3).map((v, i) => (
                      <div key={i} className="w-6 h-6 rounded-full border border-black bg-gray-500 overflow-hidden">
                         {v.userPic && v.userPic !== 'null' && <img src={v.userPic} className="w-full h-full object-cover" />}
                      </div>
                   ))}
                </div>
                <span className="font-semibold text-sm">{viewers.length} Views</span>
             </button>
          ) : (
             <div className="flex items-center justify-between w-full gap-2 px-0" style={{ zIndex: 60 }}>
                <input 
                   type="text" 
                   placeholder="Write a message..." 
                   className="flex-1 min-w-[80px] bg-transparent border border-[#DFDFDF] rounded-full px-4 py-2 text-white text-[11px] sm:text-xs outline-none placeholder:text-[#DFDFDF]/70"
                   onKeyDown={(e) => {
                      if (e.key === 'Enter' && e.currentTarget.value.trim()) {
                         const msg = e.currentTarget.value.trim();
                         const receiverId = currentStory.userId;
                         const chatId = [currentUserId, receiverId].sort().join('_');
                         const newMsgRef = push(ref(db, `messages/${chatId}`));
                         set(newMsgRef, {
                            senderId: currentUserId,
                            text: `Reply to story: ${msg}`,
                            timestamp: Date.now(),
                            storyReply: currentStory.mediaUrl
                         });
                         set(ref(db, `recentChats/${currentUserId}/${receiverId}`), {
                            lastMessage: `Reply to story: ${msg}`,
                            timestamp: Date.now(),
                            unread: 0
                         });
                         set(ref(db, `recentChats/${receiverId}/${currentUserId}`), {
                            lastMessage: `Reply to story: ${msg}`,
                            timestamp: Date.now(),
                            unread: 1
                         });
                         e.currentTarget.value = '';
                         handleReaction('like', REACTIONS.find(r => r.id === 'like')?.icon);
                      }
                   }}
                />
                <div className="flex items-center gap-1.5 overflow-visible shrink-0 pointer-events-auto" onPointerDown={(e) => e.stopPropagation()}>
                   {REACTIONS.map(r => (
                      <button key={r.id} onClick={(e) => { e.stopPropagation(); handleReaction(r.id, r.icon); }} className="w-[32px] h-[38px] sm:w-[36px] sm:h-[42px] shrink-0 bg-black/40 hover:bg-black/60 backdrop-blur-md rounded-xl flex items-center justify-center transition-transform active:scale-90 [&>svg]:w-[18px] [&>svg]:h-[18px] sm:[&>svg]:w-6 sm:[&>svg]:h-6">
                         {r.icon}
                      </button>
                   ))}
                </div>
             </div>
          )}
       </div>

       {/* Viewers Sheet (Owner only) */}
       {isOwner && showViewers && (
          <div className="absolute bottom-0 left-0 w-full min-h-[50vh] max-h-[80vh] bg-[#1F1F1F] z-[100] rounded-t-2xl flex flex-col pointer-events-auto shadow-[0_-4px_20px_rgba(0,0,0,0.5)]">
             <div className="w-full flex justify-center p-3">
                <div className="w-12 h-1.5 bg-[#333333] rounded-full" />
             </div>
             <div className="px-4 pb-2 border-b border-[#333333] flex justify-between items-center">
                <h3 className="text-white font-bold text-lg">Viewers ({viewers.length})</h3>
                <button onClick={() => setShowViewers(false)} className="p-2"><X size={20} color="#C0C0C0" /></button>
             </div>
             <div className="flex-1 overflow-y-auto [&::-webkit-scrollbar]:hidden p-4">
                {viewers.map((v, i) => (
                   <div 
                     key={i} 
                     className="flex items-center gap-3 mb-4 cursor-pointer hover:bg-[#333333]/30 p-2 rounded-lg transition-colors"
                     onClick={() => {
                        window.dispatchEvent(new CustomEvent('openProfile', { detail: { uid: v.userId } }));
                        onClose();
                     }}
                   >
                      <div className="w-12 h-12 rounded-full border border-[#C0C0C0] bg-[#333333] overflow-hidden shrink-0">
                         {v.userPic && v.userPic !== 'null' && <img src={v.userPic} className="w-full h-full object-cover" />}
                      </div>
                      <span className="text-[#C0C0C0] font-semibold flex-1">{v.userName}</span>
                      <div className="flex shrink-0 max-w-[80px] flex-wrap justify-end gap-0.5">
                         {reactionsList.filter(r => r.userId === v.userId).map((r, rIndex) => (
                            <React.Fragment key={rIndex}>
                               {Object.keys(r.counts || { [r.type]: 1 }).map((type) => {
                                  const R = REACTIONS.find(x => x.id === type);
                                  if (!R) return null;
                                  return (
                                     <div key={type} className="w-4 h-4 flex items-center justify-center shrink-0 rounded-full bg-black/40 border border-[#111111] shadow-sm [&>svg]:w-2.5 [&>svg]:h-2.5">
                                        {R.icon}
                                     </div>
                                  );
                               })}
                            </React.Fragment>
                         ))}
                      </div>
                   </div>
                ))}
                {viewers.length === 0 && (
                   <div className="text-[#C0C0C0]/50 text-center py-8">No views yet</div>
                )}
             </div>
          </div>
       )}
    </motion.div>
  );
}
