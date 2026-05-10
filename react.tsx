import React, { useState, useRef, useEffect } from "react";
import { createPortal } from "react-dom";
import { motion, AnimatePresence } from "motion/react";
import { ref, set, remove } from "firebase/database";
import { db } from "../lib/firebase";

const strokeColor = "#FFFFFF";
const fillColor = "#1F1F1F";
const strokeWidth = "1.5";

export const REACTIONS = [
  { id: "like", icon: <svg width="24" height="24" viewBox="0 0 24 24" fill={fillColor} stroke={strokeColor} strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round"><path d="M14 9V5a3 3 0 0 0-3-3l-4 9v11h11.28a2 2 0 0 0 2-1.7l1.38-9a2 2 0 0 0-2-2.3zM7 22H4a2 2 0 0 1-2-2v-7a2 2 0 0 1 2-2h3"/></svg>, label: "Like", color: fillColor, animationClass: "animate-like" },
  { id: "love", icon: <svg width="24" height="24" viewBox="0 0 24 24" fill={fillColor} stroke={strokeColor} strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round"><path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"/></svg>, label: "Love", color: fillColor, animationClass: "animate-love" },
  { id: "haha", icon: <svg width="24" height="24" viewBox="0 0 24 24" fill={fillColor} stroke={strokeColor} strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="10" fill={fillColor}/><path d="M8 9.5a1.5 1.5 0 1 0 0-3 1.5 1.5 0 0 0 0 3z" fill={strokeColor}/><path d="M16 9.5a1.5 1.5 0 1 0 0-3 1.5 1.5 0 0 0 0 3z" fill={strokeColor}/><path d="M8 13.5c0 2 2.5 4 4 4s4-2 4-4H8z" fill={strokeColor}/></svg>, label: "Haha", color: fillColor, animationClass: "animate-haha" },
  { id: "sad", icon: <svg width="24" height="24" viewBox="0 0 24 24" fill={fillColor} stroke={strokeColor} strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="10" fill={fillColor}/><circle cx="8.5" cy="9.5" r="1.5" fill={strokeColor} stroke="none"/><circle cx="15.5" cy="9.5" r="1.5" fill={strokeColor} stroke="none"/><path d="M8 16s1.5-2 4-2 4 2 4 2" stroke={strokeColor}/><path d="M8.5 12v2" stroke={strokeColor}/></svg>, label: "Sad", color: fillColor, animationClass: "animate-sad" },
  { id: "angry", icon: <svg width="24" height="24" viewBox="0 0 24 24" fill={fillColor} stroke={strokeColor} strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="10" fill={fillColor}/><path d="M8 15s1.5-2 4-2 4 2 4 2" stroke={strokeColor}/><path d="M7 9l3 1.5" stroke={strokeColor}/><path d="M17 9l-3 1.5" stroke={strokeColor}/><circle cx="9" cy="12" r="1.5" fill={strokeColor} stroke="none"/><circle cx="15" cy="12" r="1.5" fill={strokeColor} stroke="none"/></svg>, label: "Angry", color: fillColor, animationClass: "animate-angry" }
];

export default function PostActions({ post, onCommentClick }: { post: any; onCommentClick?: () => void }) {
  const [showReactions, setShowReactions] = useState(false);
  const [showReactList, setShowReactList] = useState(false);
  const [activeReactTab, setActiveReactTab] = useState("All");
  const [optimisticReaction, setOptimisticReaction] = useState<any>(undefined);

  const reactionTimeoutRef = useRef<any>(null);
  const hoverRef = useRef<any>(null);
  const isLongPress = useRef(false);
  const longPressTimer = useRef<any>(null);
  
  const currentUserId = localStorage.getItem("uid") || "unknown";
  const reactionsMap = post.reactions || {};
  const reactionValues = Object.entries(reactionsMap).map(([userId, data]) => ({ userId, ...(data as any) }));
  const reactionCount = reactionValues.length;
  
  const myReactionData = reactionsMap[currentUserId];
  const activeReaction = optimisticReaction !== undefined ? optimisticReaction : (myReactionData ? REACTIONS.find(r => r.id === myReactionData.type) : null);
  
  const commentsMap = post.comments || {};
  const commentCount = Object.keys(commentsMap).length;

  useEffect(() => {
    setOptimisticReaction(undefined);
  }, [post.reactions]);

  useEffect(() => {
    const handleClickOutside = () => {
      if (showReactions) setShowReactions(false);
    };
    document.addEventListener("click", handleClickOutside);
    document.addEventListener("scroll", handleClickOutside);
    return () => {
      document.removeEventListener("click", handleClickOutside);
      document.removeEventListener("scroll", handleClickOutside);
    };
  }, [showReactions]);

  const handlePointerDown = () => {
    isLongPress.current = false;
    longPressTimer.current = setTimeout(() => {
      isLongPress.current = true;
      setShowReactions(true);
    }, 400); 
  };

  const handlePointerUp = () => {
    if (longPressTimer.current) {
      clearTimeout(longPressTimer.current);
    }
  };

  const handlePointerEnter = () => {
    hoverRef.current = setTimeout(() => {
      setShowReactions(true);
    }, 100);
  };

  const handlePointerLeave = () => {
    clearTimeout(hoverRef.current);
    // User requested not to auto-close until background/reaction is clicked
  };

  const handleMenuEnter = () => {
    clearTimeout(reactionTimeoutRef.current);
    setShowReactions(true);
  };

  const toggleReaction = async (e: React.MouseEvent) => {
    e.stopPropagation();
    if (longPressTimer.current) clearTimeout(longPressTimer.current);
    if (hoverRef.current) clearTimeout(hoverRef.current);

    if (isLongPress.current) {
      isLongPress.current = false;
      return;
    }
    
    setShowReactions(prev => !prev);
  };

  const selectReaction = async (
    e: React.MouseEvent,
    reaction: (typeof REACTIONS)[0],
  ) => {
    e.stopPropagation();
    setShowReactions(false);
    
    setOptimisticReaction(reaction);
    try {
        const reactionRef = ref(db, `posts/${post.id}/reactions/${currentUserId}`);
        await set(reactionRef, {
          type: reaction.id,
          userName: localStorage.getItem("profileName") || "",
          profilePic: localStorage.getItem("profilePic") || null,
          timestamp: Date.now()
        });
    } catch (error) {
        setOptimisticReaction(undefined);
    }
  };

  const containerVariants: any = {
    hidden: { opacity: 0, scale: 0.9, y: 10 },
    visible: {
      opacity: 1,
      scale: 1,
      y: 0,
      transition: {
        when: "beforeChildren",
        staggerChildren: 0.02,
        duration: 0.1,
        ease: "easeOut"
      }
    },
    exit: {
      opacity: 0,
      scale: 0.9,
      y: 10,
      transition: {
        duration: 0.1
      }
    }
  };

  const childVariants: any = {
    hidden: { opacity: 0, scale: 0, y: 5 },
    visible: { 
      opacity: 1, 
      scale: 1,
      y: 0,
      transition: { type: "spring", stiffness: 2000, damping: 15 }
    },
    exit: { opacity: 0, y: 5, scale: 0 }
  };

  return (
    <div className="flex flex-col border-t border-[#C0C0C0] mt-2">
      {/* Reaction Count Display */}
      {(reactionCount > 0 || commentCount > 0) && (
        <div className="px-4 py-2 flex items-center justify-between text-[#C0C0C0] opacity-80 text-[13px] border-b border-[#C0C0C0]">
          {reactionCount > 0 ? (
            <div className="flex items-center gap-1.5 cursor-pointer hover:underline" onClick={() => setShowReactList(true)}>
              <div className="flex -space-x-1">
                {Array.from(new Set(reactionValues.map(r => r.type))).slice(0, 3).map((rt, i) => {
                   const rData = REACTIONS.find(x => x.id === rt);
                   if(!rData) return null;
                   return (
                     <div key={i} className="w-4 h-4 bg-[#1F1F1F] rounded-full flex items-center justify-center shadow-[0_0_0_1px_#1F1F1F] z-10 relative" style={{ zIndex: 10 - i }}>
                        <span className="text-[10px] leading-none scale-[0.6]">{rData.icon}</span>
                     </div>
                   );
                })}
              </div>
              <span className="ml-1 text-[14px]">{reactionCount}</span>
            </div>
          ) : <div></div>}
          
          {commentCount > 0 && (
             <div className="hover:underline cursor-pointer" onClick={onCommentClick}>
                {commentCount} {commentCount === 1 ? 'comment' : 'comments'}
             </div>
          )}
        </div>
      )}

      {/* Action Buttons */}
      <div className="p-1 px-4 flex items-center justify-between relative [-webkit-tap-highlight-color:transparent]">
        <AnimatePresence>
          {showReactions && (
            <motion.div
              variants={containerVariants}
              initial="hidden"
              animate="visible"
              exit="exit"
              className="absolute bottom-[46px] left-2 bg-[#1F1F1F] rounded-full shadow-lg border border-[#C0C0C0] p-1 flex items-center gap-1 reaction-flyout-container z-50 origin-bottom-left"
              onMouseEnter={handleMenuEnter}
              onMouseLeave={handlePointerLeave}
            >
              {REACTIONS.map((r) => (
                <motion.div key={r.id} variants={childVariants} className="reaction-icon-wrapper cursor-pointer hover:scale-[1.3] hover:-translate-y-2 transition-all duration-200 origin-bottom group relative" onClick={(e) => selectReaction(e, r)} title={r.label}>
                  <div className="absolute -top-8 left-1/2 -translate-x-1/2 bg-[#333333] text-white text-[11px] font-semibold px-2.5 py-1 rounded-full opacity-0 pointer-events-none group-hover:opacity-100 transition-opacity whitespace-nowrap shadow-md">
                     {r.label}
                  </div>
                  <div
                    className={`w-10 h-10 flex items-center justify-center text-3xl reaction-icon focus:outline-none ${r.animationClass}`}
                  >
                    {r.icon}
                  </div>
                </motion.div>
              ))}
            </motion.div>
          )}
        </AnimatePresence>

        <button
          className="flex-1 flex items-center justify-center gap-2 py-2 rounded-md transition-colors text-[#C0C0C0] font-semibold text-[14px] focus:outline-none select-none hover:bg-[#333333]/20"
          onClick={toggleReaction}
          onPointerDown={handlePointerDown}
          onPointerUp={handlePointerUp}
          onPointerLeave={() => { handlePointerUp(); handlePointerLeave(); }}
          onPointerEnter={handlePointerEnter}
          style={{ color: activeReaction ? activeReaction.color : undefined }}
        >
          {activeReaction ? (
            <span className="text-[20px] leading-none block">{activeReaction.icon}</span>
          ) : (
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
              <path d="M14 9V5a3 3 0 0 0-3-3l-4 9v11h11.28a2 2 0 0 0 2-1.7l1.38-9a2 2 0 0 0-2-2.3zM7 22H4a2 2 0 0 1-2-2v-7a2 2 0 0 1 2-2h3"/>
            </svg>
          )}
          <span>{activeReaction ? activeReaction.label : "Like"}</span>
        </button>

        <button 
          onClick={onCommentClick}
          className="flex-1 flex items-center justify-center gap-2 py-2 rounded-md text-[#C0C0C0] font-semibold text-[14px] focus:outline-none select-none"
        >
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
            <path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z" />
          </svg>
          <span>Comment</span>
        </button>

        <button className="flex-1 flex items-center justify-center gap-2 py-2 rounded-md text-[#C0C0C0] font-semibold text-[14px] focus:outline-none select-none">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
            <path d="M3 21c2.5-4 6-5.5 11-5.5v4l7-7-7-7v4c-5 0-8.5 1.5-11 5.5v6Z" />
          </svg>
          <span>Share</span>
        </button>
      </div>

      {showReactList && (() => {
         const reactCounts: Record<string, number> = {};
         reactionValues.forEach((rv: any) => {
           reactCounts[rv.type] = (reactCounts[rv.type] || 0) + 1;
         });
         
         const displayTabs = [{ id: "All", label: "All", count: reactionValues.length }];
         REACTIONS.forEach(r => {
           if (reactCounts[r.id]) {
             displayTabs.push({ id: r.id, label: r.icon as any, count: reactCounts[r.id] });
           }
         });

         const filteredReactions = activeReactTab === "All" ? reactionValues : reactionValues.filter((rv: any) => rv.type === activeReactTab);

         return createPortal(
         <div className="fixed inset-0 z-[200] bg-[#1F1F1F] flex flex-col animate-in slide-in-from-right duration-200">
           <div className="p-3 border-b border-[#333333] flex items-center gap-3 sticky top-0 bg-[#1F1F1F] z-10 w-full shadow-[0_1px_2px_rgba(0,0,0,0.1)]">
             <button onClick={() => setShowReactList(false)} className="p-2 -ml-2 text-[#C0C0C0] opacity-80 hover:bg-[#333333] active:bg-[#444444] rounded-full transition-colors flex items-center justify-center">
               <svg key="back-icon" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="m15 18-6-6 6-6"/></svg>
             </button>
             <h2 className="font-semibold text-[17px] text-[#C0C0C0]">People who reacted</h2>
           </div>
           
           <div className="flex justify-start overflow-x-auto [&::-webkit-scrollbar]:hidden bg-[#1F1F1F] px-2 border-b border-[#333333]">
              {displayTabs.map(tab => (
                 <div 
                   key={tab.id}
                   onClick={() => setActiveReactTab(tab.id)}
                   className={`px-4 py-3 whitespace-nowrap cursor-pointer transition-colors relative flex items-center gap-1.5 ${activeReactTab === tab.id ? 'text-[#C0C0C0]' : 'text-[#C0C0C0] opacity-60'}`}
                 >
                   {tab.id !== "All" && <span className="scale-[0.8]">{tab.label as any}</span>}
                   {tab.id === "All" && <span className="font-semibold text-[15px]">All {tab.count}</span>}
                   {tab.id !== "All" && <span className="font-semibold text-[15px]">{tab.count}</span>}
                   {activeReactTab === tab.id && <div className="absolute bottom-0 left-0 w-full h-[3px] bg-[#C0C0C0]" />}
                 </div>
              ))}
           </div>
           
           <div className="overflow-y-auto flex-1 p-0 [&::-webkit-scrollbar]:hidden relative">
             <div className="absolute inset-0 pointer-events-none opacity-50 bg-[linear-gradient(90deg,transparent,rgba(192,192,192,0.05),transparent)] animate-[pulse_1.5s_ease-in-out_infinite] blur-xl" />
             {filteredReactions.map((rv: any, idx) => {
               const rData = REACTIONS.find(x => x.id === rv.type);
               const profileName = rv.userName || "Facebook User";
               return (
                 <div key={idx} onClick={() => { setShowReactList(false); window.dispatchEvent(new CustomEvent('openProfile', { detail: { uid: rv.userId } })); }} className="flex items-center gap-3 p-4 border-b border-[#333333]/50 cursor-pointer transition-colors hover:bg-[#333333]/20 relative z-10">
                   <div className="w-10 h-10 rounded-full border border-[#C0C0C0] bg-[#333333] relative shrink-0 overflow-hidden">
                     {rv.profilePic && rv.profilePic !== "null" ? (
                        <img src={rv.profilePic} alt="pic" className="w-full h-full object-cover rounded-full" />
                     ) : <div className="w-full h-full flex items-center justify-center font-bold text-[#C0C0C0] rounded-full">{profileName.charAt(0)}</div>}
                   </div>
                   <span className="font-semibold text-[#C0C0C0] text-sm flex-1">{profileName}</span>
                   {rData && <div className="w-6 h-6 flex items-center justify-center shrink-0">{rData.icon}</div>}
                 </div>
               )
             })}
           </div>
         </div>,
         document.body
      )})()}
    </div>
  );
}
