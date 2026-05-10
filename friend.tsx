import React, { useState, useEffect } from "react";
import { ArrowLeft, UserPlus, MoreHorizontal } from "lucide-react";
import { ref, onValue } from "firebase/database";
import { db } from "../lib/firebase";
import { acceptFriendRequest, rejectFriendRequest, sendFriendRequest, cancelFriendRequest } from "../lib/friends";
import ProgressBar from "../components/ProgressBar";
import { hasBeenLoaded, markAsLoaded } from "../lib/Cache";
import "./friend.css";

export default function FriendScreen({ onBack, embedded }: { onBack?: () => void, embedded?: boolean }) {
  const currentUid = localStorage.getItem("uid");
  const [allUsers, setAllUsers] = useState<any[]>([]);
  const [incomingReqs, setIncomingReqs] = useState<any>({});
  const [sentReqs, setSentReqs] = useState<any>({});
  const [friends, setFriends] = useState<any>({});
  const [isActionLoading, setIsActionLoading] = useState(false);
  const [initialLoading, setInitialLoading] = useState(!hasBeenLoaded("friends"));

  useEffect(() => {
    let timer: any;
    if (initialLoading) {
       timer = setTimeout(() => {
          setInitialLoading(false);
          markAsLoaded("friends");
       }, 500); 
    }
    return () => clearTimeout(timer);
  }, [initialLoading]);

  useEffect(() => {
    if (!currentUid) return;

    const uUnsub = onValue(ref(db, 'users'), snap => {
       const data = snap.val() || {};
       const myBlockedUsers = currentUid && data[currentUid] ? data[currentUid].blockedUsers || {} : {};
       
       const list = Object.keys(data).filter(k => {
           const themBlockedByMe = myBlockedUsers[k];
           const meBlockedByThem = data[k]?.blockedUsers?.[currentUid || ""];
           return !themBlockedByMe && !meBlockedByThem;
       }).map(k => ({id:k, name: data[k].name || "", ...data[k]}));
       setAllUsers(list);
    });

    const inUnsub = onValue(ref(db, `friendRequests/${currentUid}`), snap => {
       setIncomingReqs(snap.val() || {});
    });

    const sentUnsub = onValue(ref(db, `sentRequests/${currentUid}`), snap => {
       setSentReqs(snap.val() || {});
    });

    const fUnsub = onValue(ref(db, `friends/${currentUid}`), snap => {
       setFriends(snap.val() || {});
    });

    return () => { uUnsub(); inUnsub(); sentUnsub(); fUnsub(); };
  }, [currentUid]);

  const handleAccept = (uid: string) => {
     setIsActionLoading(true);
     setTimeout(async () => {
        await acceptFriendRequest(currentUid!, uid);
        setIsActionLoading(false);
     }, 800);
  };
  
  const handleReject = (uid: string) => {
     setIsActionLoading(true);
     setTimeout(async () => {
        await rejectFriendRequest(currentUid!, uid);
        setIsActionLoading(false);
     }, 800);
  };

  const handleAdd = (uid: string) => {
     setIsActionLoading(true);
     setTimeout(async () => {
        await sendFriendRequest(currentUid!, uid);
        setIsActionLoading(false);
     }, 800);
  };

  const handleCancel = (uid: string) => {
     setIsActionLoading(true);
     setTimeout(async () => {
        await cancelFriendRequest(currentUid!, uid);
        setIsActionLoading(false);
     }, 800);
  };

  const friendReqUsers = allUsers.filter(u => u.id !== currentUid && incomingReqs[u.id]);
  const suggestionUsers = allUsers.filter(u => u.id !== currentUid && !incomingReqs[u.id] && !friends[u.id]);

  const renderUserList = (list: any[], type: 'request' | 'suggestion') => {
    if (list.length === 0) {
       return <div className="text-gray-500 py-4">No accounts found.</div>;
    }
    return (
      <div className="flex flex-col gap-4">
        {list.map((u) => (
          <div key={u.id} className="flex gap-3">
            <div 
              className="w-20 h-20 rounded-full bg-gray-200 overflow-hidden flex items-center justify-center shrink-0 border border-gray-100 shadow-sm relative cursor-pointer"
              onClick={() => window.dispatchEvent(new CustomEvent("openProfile", { detail: {uid: u.id, name: u.name, pic: u.profilePic} }))}
            >
              {u.profilePic ? (
                <img src={u.profilePic || undefined} alt={u.name} className="w-full h-full object-cover" />
              ) : (
                <div className="text-black font-bold text-3xl">
                  {u.name?.charAt(0).toUpperCase()}
                </div>
              )}
            </div>
            <div className="flex flex-col flex-1 justify-center relative">
              <div className="flex justify-between items-start w-full">
                  <span 
                    className="font-semibold text-lg text-black truncate mb-1 cursor-pointer hover:underline capitalize" 
                    onClick={() => window.dispatchEvent(new CustomEvent("openProfile", { detail: {uid: u.id, name: u.name, pic: u.profilePic} }))}
                  >
                    {u.name}
                  </span>
                  <MoreHorizontal className="text-gray-500" size={20} />
              </div>
              
              {type === 'request' ? (
                <div className="flex gap-2 w-full mt-1">
                  <button onClick={() => handleAccept(u.id)} className="flex-1 bg-black  text-white font-semibold py-2 rounded-lg text-[15px] transition-colors">
                    Confirm
                  </button>
                  <button onClick={() => handleReject(u.id)} className="flex-1 bg-white border border-black  text-black font-semibold py-2 rounded-lg text-[15px] transition-colors">
                    Remove
                  </button>
                </div>
              ) : (
                <div className="flex gap-2 w-full mt-1">
                  {sentReqs[u.id] ? (
                    <button onClick={() => handleCancel(u.id)} className="w-full bg-white border border-black  text-black font-semibold py-2 rounded-lg text-[15px] transition-colors">
                      Cancel request
                    </button>
                  ) : (
                    <button onClick={() => handleAdd(u.id)} className="w-full bg-black  text-white font-semibold py-2 rounded-lg text-[15px] transition-colors">
                      Add friend
                    </button>
                  )}
                </div>
              )}
            </div>
          </div>
        ))}
      </div>
    );
  };

  const content = (
    <div className="flex-1 overflow-y-auto w-full p-4 block pb-20 [&::-webkit-scrollbar]:hidden [-ms-overflow-style:none] [scrollbar-width:none]">
      {friendReqUsers.length > 0 && (
        <div className="mb-6">
           <h2 className="font-bold text-xl mb-4 text-black flex items-center justify-between">
              Friend Requests
              <span className="text-red-500 font-bold text-lg">{friendReqUsers.length}</span>
           </h2>
           {renderUserList(friendReqUsers, 'request')}
           <div className="border-b-[4px] border-[#D1D5DC] my-6 -mx-4"></div>
        </div>
      )}
      
      <h2 className="font-bold text-xl mb-4 text-black">People you may know</h2>
      {renderUserList(suggestionUsers, 'suggestion')}
    </div>
  );

  return (
    <>
      <ProgressBar isVisible={isActionLoading || initialLoading} />
      
      {embedded ? (
         <div className="flex-1 overflow-y-auto w-full p-0 block animate-[fadeIn_0.3s_ease-in] [&::-webkit-scrollbar]:hidden [-ms-overflow-style:none] [scrollbar-width:none]">
           {content}
         </div>
      ) : (
        <div className="bg-white min-h-screen flex flex-col z-[60] fixed inset-0 overflow-hidden friend-enter">
          <div className="flex items-center p-3 border-b border-gray-200 sticky top-0 bg-white gap-3 shadow-sm shrink-0">
            <button onClick={onBack} className="p-2 -ml-2 rounded-full   transition-colors focus:outline-none">
              <ArrowLeft size={24} className="text-black" />
            </button>
            <span className="font-bold text-xl text-black">Friends</span>
          </div>
          {content}
        </div>
      )}
    </>
  );
}
