import React, { useState, useEffect } from "react";
import { ArrowLeft } from "lucide-react";
import { ref, get } from "firebase/database";
import { db } from "../lib/firebase";
import ProgressBar from "../components/ProgressBar";
import { hasBeenLoaded, markAsLoaded } from "../lib/Cache";

export default function FriendsList({
  viewUid,
  onBack
}: {
  viewUid: string | null;
  onBack: () => void;
}) {
  const currentUid = localStorage.getItem("uid");
  const targetUid = viewUid || currentUid || "unknown";
  
  const [loading, setLoading] = useState(true);
  const [friendsList, setFriendsList] = useState<any[]>([]);

  useEffect(() => {
    let timer: any;
    if (loading) {
       timer = setTimeout(() => {
          setLoading(false);
       }, 800);
    }
    
    const loadFriends = async () => {
      try {
         const currentUidForBlockCheck = localStorage.getItem("uid") || "";
         const mySnap = await get(ref(db, `users/${currentUidForBlockCheck}`));
         const myBlockedUsers = mySnap.exists() ? (mySnap.val().blockedUsers || {}) : {};

         const snap = await get(ref(db, `friends/${targetUid}`));
         if (snap.exists()) {
            const friendIds = Object.keys(snap.val());
            const resolved = [];
            for (const uid of friendIds) {
               const uSnap = await get(ref(db, `users/${uid}`));
               if (uSnap.exists()) {
                  const data = uSnap.val();
                  
                  const themBlockedByMe = myBlockedUsers[uid];
                  const meBlockedByThem = data?.blockedUsers?.[currentUidForBlockCheck];
                  
                  if (!themBlockedByMe && !meBlockedByThem) {
                     resolved.push({ id: uid, ...data });
                  }
               }
            }
            setFriendsList(resolved);
         }
      } catch (e) {
         console.error(e);
      }
    };
    
    loadFriends();
    
    return () => clearTimeout(timer);
  }, [targetUid, loading]);

  return (
    <div className="bg-white min-h-screen flex flex-col z-[60] fixed inset-0 overflow-hidden animate-[fadeIn_0.3s_ease-in]">
      <ProgressBar isVisible={loading} />
      
      <div className="flex items-center p-3 border-b border-[#D1D5DC] sticky top-0 bg-white gap-3 shadow-[0_1px_2px_rgba(0,0,0,0.05)] shrink-0 z-50">
        <button onClick={onBack} className="p-2 -ml-2 rounded-full  transition-colors focus:outline-none">
          <ArrowLeft size={24} className="text-black" />
        </button>
        <span className="font-bold text-xl text-black ml-1 flex-1 text-center pr-[40px]">Friends</span>
      </div>

      <div className="flex-1 overflow-y-auto px-2 py-2 bg-white pb-20 [&::-webkit-scrollbar]:hidden [-ms-overflow-style:none] [scrollbar-width:none]">
        {loading ? (
          <div className="flex flex-col gap-4 p-2 animate-pulse">
             {[...Array(6)].map((_, i) => (
                <div key={i} className="flex items-center gap-3">
                   <div className="w-[50px] h-[50px] rounded-full bg-gray-200 shrink-0"></div>
                   <div className="h-4 bg-gray-200 rounded w-1/3"></div>
                </div>
             ))}
          </div>
        ) : (
          <div className="flex flex-col">
            {friendsList.length === 0 ? (
               <div className="text-center text-gray-500 mt-10">No friends found.</div>
            ) : (
               friendsList.map(friend => (
                 <div 
                   key={friend.id} 
                   className="flex items-center gap-3 p-2 cursor-pointer  transition-colors"
                   onClick={() => window.dispatchEvent(new CustomEvent("openProfile", { detail: {uid: friend.id, name: friend.name, pic: friend.profilePic} }))}
                 >
                   <div className="w-[50px] h-[50px] rounded-full bg-gray-200 overflow-hidden shrink-0 border border-gray-100 relative shadow-sm">
                      {friend.profilePic && friend.profilePic !== "null" ? (
                         <img 
                            src={friend.profilePic || undefined} 
                            loading="lazy" 
                            className="w-full h-full object-cover transition-opacity duration-300 opacity-0"
                            onLoad={(e) => { (e.currentTarget as HTMLImageElement).classList.remove('opacity-0'); (e.currentTarget as HTMLImageElement).classList.add('opacity-100'); }} 
                         />
                      ) : (
                         <div className="w-full h-full flex items-center justify-center text-xl text-black font-bold">
                            {friend.name?.charAt(0).toUpperCase() || ''}
                         </div>
                      )}
                   </div>
                   <span className="font-semibold text-[16px] text-black">
                      {friend.name || ""}
                   </span>
                 </div>
               ))
            )}
          </div>
        )}
      </div>
    </div>
  );
}
