import React, { useState, useEffect, useRef } from "react";
import { createPortal } from "react-dom";
import { ArrowLeft, Send } from "lucide-react";
import { motion, AnimatePresence } from "motion/react";
import { ref, push, set, onValue, remove } from "firebase/database";
import { db } from "../lib/firebase";
import { REACTIONS } from "./react";

function CommentItem({ 
  c, 
  postId, 
  allUsersInfo, 
  handleReplyClick 
}: { 
  c: any, 
  postId: string, 
  allUsersInfo: Record<string, any>, 
  handleReplyClick: (uid: string, name: string) => void 
}) {
  const currentUserId = localStorage.getItem("uid") || "unknown";
  const authorPic = allUsersInfo?.[c.authorId]?.profilePic || c.profilePic;
  const authorName = allUsersInfo?.[c.authorId]?.profileName || c.accountName;

  const [showReacts, setShowReacts] = useState(false);
  const pressTimer = useRef<any>(null);

  const handlePointerDown = () => {
    pressTimer.current = setTimeout(() => {
      setShowReacts(true);
    }, 400); 
  };

  const handlePointerUp = () => {
    if (pressTimer.current) clearTimeout(pressTimer.current);
  };

  const toggleLike = async () => {
    if (pressTimer.current) clearTimeout(pressTimer.current);
    const reactionRef = ref(db, `posts/${postId}/comments/${c.id}/reactions/${currentUserId}`);
    if (c.reactions && c.reactions[currentUserId]) {
       await remove(reactionRef);
    } else {
       await set(reactionRef, { type: 'like', timestamp: Date.now() });
    }
  };

  const selectReaction = async (r: any) => {
    setShowReacts(false);
    const reactionRef = ref(db, `posts/${postId}/comments/${c.id}/reactions/${currentUserId}`);
    await set(reactionRef, { type: r.id, timestamp: Date.now() });
  };

  const myReact = c.reactions?.[currentUserId];
  const reactionList = Object.values(c.reactions || {}) as any[];
  const reactionCount = reactionList.length;

  const handleProfileClick = () => {
     window.dispatchEvent(new CustomEvent('openProfile', { detail: { uid: c.authorId, name: authorName, pic: authorPic } }));
  };

  // Bold rendering logic
  let renderedText = c.text;
  let replyUserElement = null;
  
  if (c.replyToName && c.text.startsWith(`@${c.replyToName}`)) {
     renderedText = c.text.substring(c.replyToName.length + 1);
     replyUserElement = <span className="font-bold text-[#C0C0C0]">@{c.replyToName}</span>;
  } else if (c.text.startsWith('@')) {
     const firstSpace = c.text.indexOf(' ');
     if (firstSpace !== -1) {
        replyUserElement = <span className="font-bold text-[#C0C0C0]">{c.text.substring(0, firstSpace)}</span>;
        renderedText = c.text.substring(firstSpace);
     } else {
        replyUserElement = <span className="font-bold text-[#C0C0C0]">{c.text}</span>;
        renderedText = "";
     }
  }

  return (
    <div className="flex gap-2 relative">
      <div 
        className="w-8 h-8 rounded-full bg-[#333333] overflow-hidden shrink-0 mt-1 shadow-sm cursor-pointer"
        onClick={handleProfileClick}
      >
        {authorPic && authorPic !== "null" ? (
          <img src={authorPic} alt="Profile" className="w-full h-full object-cover" />
        ) : (
          <div className="w-full h-full flex items-center justify-center font-bold text-[#C0C0C0] bg-[#333333]">
            {authorName ? authorName.charAt(0) : "P"}
          </div>
        )}
      </div>
      
      <div className="max-w-[85%] relative flex flex-col">
        <div 
          className="bg-[#333333] px-3 py-2 rounded-2xl inline-block shadow-md w-auto break-words relative"
          onPointerDown={handlePointerDown}
          onPointerUp={handlePointerUp}
          onPointerLeave={handlePointerUp}
        >
          <div 
            className="font-bold text-[13px] leading-tight mb-0.5 text-[#DFDFDF] cursor-pointer hover:underline"
            onClick={handleProfileClick}
          >
            {authorName || ""}
          </div>
          <div className="text-[14px] text-white leading-snug whitespace-pre-wrap">
             {replyUserElement}{renderedText}
          </div>

          {reactionCount > 0 && (
             <div className="absolute -bottom-2 -right-3 bg-[#1F1F1F] rounded-full px-1.5 py-0.5 flex items-center shadow-sm border border-[#333333] z-10 scale-[0.85] origin-bottom-right">
                <div className="flex -space-x-1">
                   {Array.from(new Set(reactionList.map(r => r.type))).slice(0, 3).map((rt, i) => {
                      const rData = REACTIONS.find(x => x.id === rt);
                      if(!rData) return null;
                      return (
                        <div key={i} className="w-4 h-4 bg-[#1F1F1F] rounded-full flex items-center justify-center shadow-[0_0_0_1px_#1F1F1F] z-10">
                           <span className="text-[10px] leading-none scale-[0.6]">{rData.icon}</span>
                        </div>
                      );
                   })}
                </div>
                <span className="ml-1 text-[12px] font-bold text-[#C0C0C0]">{reactionCount}</span>
             </div>
          )}
        </div>

        <div className="flex items-center gap-4 text-[11px] font-bold text-[#808080] mt-1 ml-2">
          <span>{new Date(c.createdAt || c.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
          <button 
             className={`transition-colors ${myReact ? 'text-blue-500' : 'hover:text-[#C0C0C0]'}`}
             onClick={toggleLike}
          >
            Like
          </button>
          <button className="hover:text-[#C0C0C0] transition-colors" onClick={() => handleReplyClick(c.authorId, authorName)}>Reply</button>
        </div>

        <AnimatePresence>
          {showReacts && (
            <>
              <div className="fixed inset-0 z-40" onClick={() => setShowReacts(false)} />
              <motion.div
                initial={{ opacity: 0, scale: 0.8, y: 10 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.8, y: 10 }}
                transition={{ duration: 0.1, ease: "easeOut" }}
                className="absolute -top-12 left-0 bg-[#1F1F1F] rounded-full shadow-xl border border-[#444444] p-1 flex items-center gap-1 z-50 pointer-events-auto"
              >
                {REACTIONS.map((r, i) => (
                  <motion.div
                    key={r.id}
                    initial={{ scale: 0 }}
                    animate={{ scale: 1 }}
                    transition={{ type: "spring", stiffness: 1000, damping: 15, delay: i * 0.02 }}
                    whileHover={{ scale: 1.3, y: -4 }}
                    className={`w-8 h-8 flex items-center justify-center cursor-pointer hover:bg-[#333333] rounded-full transition-all duration-75 ${r.animationClass}`}
                    onClick={(e) => { e.stopPropagation(); selectReaction(r); }}
                  >
                    <div className="scale-[0.8]">{r.icon}</div>
                  </motion.div>
                ))}
              </motion.div>
            </>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}

export default function Comments({ post, onClose, profilePic, allUsersInfo }: { post: any; onClose: () => void; profilePic: string | null; allUsersInfo?: Record<string, any> }) {
  const [newComment, setNewComment] = useState("");
  const [comments, setComments] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [replyTo, setReplyTo] = useState<{ id: string, name: string } | null>(null);
  
  const currentUserId = localStorage.getItem("uid") || "unknown";

  useEffect(() => {
    const unsubscribe = onValue(ref(db, `posts/${post.id}/comments`), (snapshot) => {
      const data = snapshot.val();
      if(data) {
         let rawList = Object.keys(data).map(k => ({...data[k], id: k})).sort((a,b) => a.timestamp - b.timestamp);
         setComments(rawList);
      } else {
         setComments([]);
      }
      setTimeout(() => setLoading(false), 200);
    });
    return () => unsubscribe();
  }, [post.id]);

  const handlePostComment = async () => {
    const commentText = newComment.trim();
    if (!commentText) return;
    
    setNewComment("");
    const curReplyTo = replyTo;
    setReplyTo(null);

    const commentRef = push(ref(db, `posts/${post.id}/comments`));
    await set(commentRef, {
      text: commentText,
      replyToName: curReplyTo?.name || null,
      accountName: localStorage.getItem("profileName") || "",
      profilePic: profilePic,
      authorId: currentUserId,
      createdAt: new Date().toISOString(),
      timestamp: Date.now()
    });
  };

  const handleReplyClick = (uid: string, userName: string) => {
    setReplyTo({ id: uid, name: userName });
    setNewComment(`@${userName} `);
  };

  const portalRoot = document.getElementById("root");

  return portalRoot ? createPortal(
    <motion.div 
      initial={{ y: "100%" }}
      animate={{ y: 0 }}
      exit={{ y: "100%" }}
      transition={{ duration: 0.15, ease: "easeOut" }}
      className="fixed inset-0 bg-[#1F1F1F] z-[100] flex flex-col"
    >
      {/* Header */}
      <div className="flex items-center p-2 border-b border-[#333333] sticky top-0 bg-[#1F1F1F] text-[#C0C0C0] z-10 shadow-md">
        <button onClick={onClose} className="p-2 rounded-full transition-colors active:bg-[#333333]">
          <ArrowLeft size={24} />
        </button>
        <span className="ml-2 font-bold text-[17px]">Comments</span>
      </div>

      {/* Comments List */}
      <div className="flex-1 overflow-y-auto p-3 flex flex-col gap-4 bg-[#1F1F1F] pb-20 [&::-webkit-scrollbar]:hidden [-ms-overflow-style:none] [scrollbar-width:none]">
        {loading ? (
          <div className="animate-pulse flex flex-col gap-4">
             {[1,2,3].map(idx => (
               <div key={idx} className="flex gap-2">
                 <div className="w-8 h-8 rounded-full bg-[#333333] shrink-0"></div>
                 <div className="flex flex-col gap-1 w-full max-w-[70%]">
                   <div className="h-[50px] bg-[#333333] rounded-2xl w-full"></div>
                 </div>
               </div>
             ))}
          </div>
        ) : comments.length === 0 ? (
          <div className="text-center text-[#C0C0C0] mt-10">
            No comments yet. Be the first to comment!
          </div>
        ) : (
          comments.map((c) => (
            <CommentItem 
               key={c.id} 
               c={c} 
               postId={post.id} 
               allUsersInfo={allUsersInfo || {}} 
               handleReplyClick={handleReplyClick} 
            />
          ))
        )}
      </div>

      {/* Comment Input */}
      <div className="p-2 bg-[#1F1F1F] border-t border-[#333333] flex items-center gap-2 sticky bottom-0 z-20 shadow-[0_-4px_10px_rgba(0,0,0,0.2)]">
        <div className="w-7 h-7 rounded-full bg-[#333333] overflow-hidden shrink-0 border border-[#444444] cursor-pointer" onClick={() => window.dispatchEvent(new CustomEvent('openProfile', { detail: { uid: currentUserId } }))}>
          {profilePic && profilePic !== "null" ? (
            <img src={profilePic} alt="Profile" className="w-full h-full object-cover" />
          ) : (
            <div className="w-full h-full bg-[#333333]" />
          )}
        </div>
        <div className="flex-1 bg-[#333333] rounded-full flex flex-col justify-center px-3 py-1 border border-transparent focus-within:border-[#C0C0C0] transition-colors min-h-[32px]">
          <input 
            type="text" 
            placeholder={replyTo ? `Replying to ${replyTo.name}...` : "Write a comment..."} 
            className="flex-1 w-full bg-transparent py-0 focus:outline-none text-[14px] text-white placeholder:text-[#808080]"
            value={newComment}
            onChange={(e) => {
               setNewComment(e.target.value);
               if (replyTo && !e.target.value.startsWith(`@${replyTo.name}`)) {
                   setReplyTo(null);
               }
            }}
            onKeyDown={(e) => e.key === 'Enter' && handlePostComment()}
          />
        </div>
        <button 
          className={`p-1.5 rounded-full transition-colors ${newComment.trim() ? 'bg-blue-600 text-white active:scale-95 shadow-lg' : 'text-[#808080] bg-[#333333]'}`}
          onClick={handlePostComment}
          disabled={!newComment.trim()}
        >
          <Send size={16} className="translate-x-[1px] translate-y-[1px]" />
        </button>
      </div>
    </motion.div>, portalRoot
  ) : null;
}
