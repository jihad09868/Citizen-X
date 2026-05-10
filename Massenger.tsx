import React, { useState, useEffect, useRef } from "react";
import { Chat } from "./Chat";
import { ArrowLeft, Send, Image as ImageIcon, Smile, Mic, PlusCircle, CheckCircle2, Settings, Check, MoreVertical } from "lucide-react";
import { ref, push, set, onValue } from "firebase/database";
import { db } from "../lib/firebase";
import "./Massenger.css";

const formatLastSeenShort = (timestamp: number) => {
    if (!timestamp) return "";
    const diff = Math.floor((Date.now() - timestamp) / 1000); // seconds
    if (diff < 60) return `${diff}s`;
    const min = Math.floor(diff / 60);
    if (min < 60) return `${min}m`;
    const hours = Math.floor(min / 60);
    if (hours < 24) return `${hours}h`;
    const days = Math.floor(hours / 24);
    if (days < 7) return `${days}d`;
    return "";
};

const isTrulyOnline = (status: any) => {
    if (!status) return false;
    if (status.state !== 'online') return false;
    if (!status.last_changed) return false;
    // If we haven't updated the DB in 5 minutes, consider them offline
    // since goActive updates the DB every 1 minute.
    return (Date.now() - status.last_changed) < 5 * 60 * 1000;
};

function ErrorBoundary({ children }: { children: React.ReactNode }) {
  const [hasError, setHasError] = useState(false);
  
  useEffect(() => {
    const handleError = () => {
        setHasError(true);
    };
    window.addEventListener('error', handleError);
    return () => window.removeEventListener('error', handleError);
  }, []);

  if (hasError) return <div className="p-4 text-red-500">Something went wrong.</div>;
  return <>{children}</>;
}

export default function Massenger({ 
  onBack, 
  initialChatUid,
  embedded = false,
  onChatSelected
}: { 
  onBack: () => void, 
  initialChatUid?: string | null,
  embedded?: boolean,
  onChatSelected?: (uid: string) => void
}) {
  return (
    <ErrorBoundary>
        <MassengerContent onBack={onBack} initialChatUid={initialChatUid} embedded={embedded} onChatSelected={onChatSelected} />
    </ErrorBoundary>
  );
}

function MassengerContent({ 
  onBack, 
  initialChatUid,
  embedded = false,
  onChatSelected
}: { 
  onBack: () => void, 
  initialChatUid?: string | null,
  embedded?: boolean,
  onChatSelected?: (uid: string) => void
}) {
  const [activeChat, setActiveChat] = useState<string | null>(initialChatUid || null);
  
  const [inboxList, setInboxList] = useState<any[]>([]);
  const [activeUsers, setActiveUsers] = useState<any[]>([]);
  const [blockedUsers, setBlockedUsers] = useState<Record<string, boolean>>({});
  const [blockedByUsers, setBlockedByUsers] = useState<Record<string, boolean>>({});
  const [isLoading, setIsLoading] = useState(true);
  const [userStatuses, setUserStatuses] = useState<Record<string, any>>({});
  const [, setTick] = useState(0);
  const [openingSettingsUid, setOpeningSettingsUid] = useState<string | null>(null);
  const [chatStartsInSettings, setChatStartsInSettings] = useState(false);
  
  const currentUserId = localStorage.getItem("uid") || "unknown";
  const currentUserProfilePic = localStorage.getItem("profilePic");

  useEffect(() => {
     const interval = setInterval(() => setTick(t => t + 1), 60000);
     return () => clearInterval(interval);
  }, []);

  useEffect(() => {
     if (initialChatUid) {
        setChatStartsInSettings(false);
        setActiveChat(initialChatUid);
     }
  }, [initialChatUid]);

  useEffect(() => {
     const unsub = onValue(ref(db, 'status'), snap => {
         setUserStatuses(snap.val() || {});
     });
     return () => unsub();
  }, []);

  // Load All Active Users & Block info
  useEffect(() => {
     const unsubUsers = onValue(ref(db, 'users'), (snapshot) => {
        const data = snapshot.val();
        if (data) {
           const myBlocks = data[currentUserId]?.blockedUsers || {};
           setBlockedUsers(myBlocks);
           
           const blocksMe: Record<string, boolean> = {};
           Object.keys(data).forEach(k => {
               if (data[k]?.blockedUsers?.[currentUserId]) {
                   blocksMe[k] = true;
               }
           });
           setBlockedByUsers(blocksMe);

           const usersOnly = Object.keys(data).filter(k => k !== currentUserId && !myBlocks[k] && !blocksMe[k]).map(key => ({
              uid: key,
              name: data[key]?.name || data[key]?.profileName || "Unknown",
              profilePic: data[key]?.profilePic || null,
           }));
           setActiveUsers(usersOnly);
        }
     });
     return () => unsubUsers();
  }, [currentUserId]);

  // Load Inbox List
  useEffect(() => {
    const unsub = onValue(ref(db, `chats/${currentUserId}`), async (snapshot) => {
       const data = snapshot.val();
       if (data) {
          const uids = Object.keys(data);
          const { get } = await import("firebase/database");
          const usersRef = ref(db, 'users');
          const usersSnap = await get(usersRef);
          const allUsers = usersSnap.val() || {};
          
          const list = uids.map(uid => ({
             uid,
             profilePic: allUsers[uid]?.profilePic || null,
             profileName: allUsers[uid]?.name || allUsers[uid]?.profileName || "Unknown",
             lastMessageAt: data[uid]?.lastMessageAt || 0,
             lastMessage: data[uid]?.lastMessage || "Tap to chat",
             lastMessageSenderId: data[uid]?.lastMessageSenderId || "",
             isRead: data[uid]?.isRead !== false
          })).sort((a, b) => b.lastMessageAt - a.lastMessageAt);
          
          setInboxList(list);
       } else {
          setInboxList([]);
       }
       setIsLoading(false);
    });
    
    // Fallback if network is slow
    const fallbackTimer = setTimeout(() => setIsLoading(false), 3000);
    
    return () => {
        unsub();
        clearTimeout(fallbackTimer);
    };
  }, [currentUserId]);

  const handleInboxClick = (uid: string) => {
      setChatStartsInSettings(false);
      setActiveChat(uid);
      const chatData = inboxList.find(u => u.uid === uid);
      if (chatData && !chatData.isRead && chatData.lastMessageSenderId !== currentUserId) {
          import("firebase/database").then(({ ref, update }) => {
              try { update(ref(db, `chats/${currentUserId}/${uid}`), { isRead: true }); } catch(e){}
          });
      }
  };

  const handleSettingsClick = (uid: string, e: React.MouseEvent) => {
      e.stopPropagation();
      setOpeningSettingsUid(uid);
      setTimeout(() => {
          setChatStartsInSettings(true);
          setActiveChat(uid);
          setOpeningSettingsUid(null);
      }, 1000);
  };

  if (activeChat) {
      return (
        <Chat 
           key={activeChat}
           chatUid={activeChat} 
           onBack={() => { setActiveChat(null); setChatStartsInSettings(false); }} 
           currentUserId={currentUserId}
           startWithSettings={chatStartsInSettings}
        />
      );
  }

  return (
    <div className={`bg-white flex flex-col overflow-hidden w-full ${embedded ? 'h-full relative animate-[fadeIn_0.3s_ease-in]' : 'absolute inset-0 z-[150] slide-left-animation'}`}>
      {openingSettingsUid && (
         <div className="absolute top-0 left-0 right-0 h-1 z-[300] bg-gray-200 overflow-hidden">
            <div className="h-full bg-black rounded-r-full" style={{ animation: 'progressBar 1s ease-in-out forwards' }}></div>
         </div>
      )}
      <nav className="flex items-center justify-between bg-white p-3 border-b border-[#e5e5e5] shadow-sm relative z-10 shrink-0">
        <div className="flex items-center gap-3">
           {!embedded && <ArrowLeft size={24} className="cursor-pointer text-black" onClick={onBack} />}
           <h1 className="text-[20px] font-bold tracking-tight text-black">Messages</h1>
        </div>
      </nav>

      <div className="flex-1 overflow-y-auto [&::-webkit-scrollbar]:hidden">
        {isLoading ? (
            <>
                <div className="flex overflow-x-auto gap-3 p-3 pt-4 border-b border-gray-200 [&::-webkit-scrollbar]:hidden">
                   {[1, 2, 3, 4, 5, 6].map((i) => (
                      <div key={i} className="flex flex-col items-center gap-1.5 flex-shrink-0 w-[60px] animate-pulse">
                         <div className="w-[52px] h-[52px] rounded-full bg-gray-200" />
                         <div className="h-3 bg-gray-200 rounded w-10 mt-1" />
                      </div>
                   ))}
                </div>
                <div className="flex flex-col p-2">
                   {[1, 2, 3, 4, 5].map((i) => (
                      <div key={i} className="flex items-center gap-3 p-2 animate-pulse">
                         <div className="w-[56px] h-[56px] rounded-full bg-gray-200 flex-shrink-0" />
                         <div className="flex-1 min-w-0 pr-2">
                            <div className="h-4 bg-gray-200 rounded w-1/3 mb-2" />
                            <div className="h-3 bg-gray-200 rounded w-2/3" />
                         </div>
                      </div>
                   ))}
                </div>
            </>
        ) : (
            <>
                <div className="flex overflow-x-auto gap-3 p-3 pt-4 border-b border-gray-200 [&::-webkit-scrollbar]:hidden">
                   <div className="flex flex-col items-center gap-1.5 flex-shrink-0 w-[60px]">
                      <div className="w-[52px] h-[52px] rounded-full bg-gray-100 relative">
                         <div className="w-full h-full rounded-full overflow-hidden">
                            {currentUserProfilePic ? (
                               <img src={currentUserProfilePic} className="w-full h-full object-cover" />
                            ) : (
                               <div className="w-full h-full flex items-center justify-center text-gray-500 font-bold text-lg">Y</div>
                            )}
                         </div>
                      </div>
                      <span className="text-[12px] text-gray-500 font-medium truncate w-full text-center">You</span>
                   </div>
                   
                   {activeUsers.map(user => (
                      <div 
                         key={user.uid} 
                         className="flex flex-col items-center gap-1.5 flex-shrink-0 w-[60px] cursor-pointer active:opacity-70"
                         onClick={() => {
                             if (embedded && onChatSelected) {
                                 onChatSelected(user.uid);
                             } else {
                                 handleInboxClick(user.uid);
                             }
                         }}
                      >
                         <div className="w-[52px] h-[52px] rounded-full bg-gray-100 relative">
                            <div className="w-full h-full rounded-full overflow-hidden">
                               {user.profilePic ? (
                                  <img src={user.profilePic} className="w-full h-full object-cover" />
                               ) : (
                                  <div className="w-full h-full flex items-center justify-center text-gray-500 font-bold text-lg">{user.name ? user.name.charAt(0).toUpperCase() : "U"}</div>
                               )}
                            </div>
                            {isTrulyOnline(userStatuses[user.uid]) ? (
                               <div className="absolute bottom-0 right-0 w-3.5 h-3.5 bg-black rounded-full border-2 border-white translate-x-[15%] translate-y-[15%] z-10"></div>
                            ) : userStatuses[user.uid]?.last_changed ? (
                               <div className="absolute bottom-0 right-0 bg-gray-200 text-black text-[9px] font-bold px-[3px] py-[1px] rounded-full border-2 border-white translate-x-[15%] translate-y-[15%] z-10 whitespace-nowrap">{formatLastSeenShort(userStatuses[user.uid].last_changed)}</div>
                            ) : null}
                         </div>
                         <span className="text-[11px] leading-tight text-black font-medium text-center whitespace-normal line-clamp-2 w-full break-words">{user.name || 'User'}</span>
                      </div>
                   ))}
                </div>

                {inboxList.length === 0 ? (
                   <div className="text-center text-[#65676B] font-medium mt-10">No messages</div>
                ) : (
                   <div className="flex flex-col p-2">
                      {inboxList.map((user) => {
                         const isUnread = !user.isRead && user.lastMessageSenderId !== currentUserId;
                         return (
                         <div 
                            key={user.uid} 
                            className="flex items-center gap-3 p-2  rounded-xl cursor-pointer transition-colors relative"
                            onClick={() => {
                                if (embedded && onChatSelected) {
                                    onChatSelected(user.uid);
                                } else {
                                    handleInboxClick(user.uid);
                                }
                            }}
                         >
                            <div className="w-[56px] h-[56px] rounded-full bg-gray-200 flex-shrink-0 relative">
                               <div className="w-full h-full rounded-full overflow-hidden">
                                  {user.profilePic ? (
                                     <img src={user.profilePic} alt="pic" className="w-full h-full object-cover" />
                                  ) : (
                                     <div className="w-full h-full flex items-center justify-center text-black font-bold text-xl bg-gray-200">
                                        {user.profileName ? user.profileName.charAt(0).toUpperCase() : "U"}
                                     </div>
                                  )}
                               </div>
                               {(!blockedUsers[user.uid] && !blockedByUsers[user.uid]) ? (
                                   isTrulyOnline(userStatuses[user.uid]) ? (
                                      <div className="absolute bottom-0 right-0 w-3.5 h-3.5 bg-black rounded-full border-2 border-white translate-x-[15%] translate-y-[15%] z-10"></div>
                                   ) : userStatuses[user.uid]?.last_changed ? (
                                      <div className="absolute bottom-0 right-0 bg-gray-200 text-black text-[10px] font-bold px-1 rounded-full border-2 border-white translate-x-[15%] translate-y-[15%] z-10">{formatLastSeenShort(userStatuses[user.uid].last_changed)}</div>
                                   ) : null
                               ) : null}
                            </div>
                             <div className="flex-1 min-w-0 pr-1 flex flex-col justify-center">
                               <div className="flex items-center justify-between w-full">
                                   <h2 className="text-[16px] font-semibold leading-[1.2] pb-0.5 line-clamp-1 text-black">
                                      {user.profileName || "Unknown"}
                                   </h2>
                               </div>
                               <div className="flex items-center gap-1.5 pr-2">
                                  <span className={`truncate flex-1 min-w-0 ${isUnread ? 'font-bold text-black' : 'font-medium text-[#65676B]'} text-[14px]`}>
                                     {user.lastMessageSenderId === currentUserId ? `You: ${user.lastMessage}` : user.lastMessage}
                                  </span>
                               </div>
                            </div>
                            <div className="flex flex-col items-end justify-center gap-1 shrink-0 ml-1 pl-2">
                                <div className="flex items-center gap-2">
                                    {isUnread && (
                                       <div className="w-2.5 h-2.5 bg-black rounded-full"></div>
                                    )}
                                    {openingSettingsUid === user.uid ? (
                                       <div className="w-5 h-5 border-2 border-gray-300 border-t-black rounded-full animate-spin"></div>
                                    ) : (
                                       <div className="text-gray-500 rounded-full p-0.5 " onClick={(e) => handleSettingsClick(user.uid, e)}>
                                          <MoreVertical size={18} />
                                       </div>
                                    )}
                                </div>
                                <span className={`${isUnread ? 'font-bold text-black' : 'text-gray-500'} text-[11px] whitespace-nowrap opacity-80`}>
                                   {new Date(user.lastMessageAt).toLocaleTimeString('en-US', { hour: 'numeric', minute: 'numeric', hour12: true })}
                                </span>
                            </div>
                         </div>
                      )})}
                   </div>
                )}
            </>
        )}
      </div>
    </div>
  );
}

