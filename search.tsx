import React, { useState, useEffect, useRef } from "react";
import { ArrowLeft, Search as SearchIcon, X, Clock } from "lucide-react";
import { ref, get } from "firebase/database";
import { db } from "../lib/firebase";
import ProgressBar from "../components/ProgressBar";
import { hasBeenLoaded, markAsLoaded } from "../lib/Cache";
import "./search.css";

export default function SearchScreen({ onBack, onSelectUser }: { onBack: () => void, onSelectUser?: (userId: string) => void }) {
  const [searchText, setSearchText] = useState("");
  const [users, setUsers] = useState<any[]>([]);
  const [results, setResults] = useState<any[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [searchHistory, setSearchHistory] = useState<string[]>([]);
  const [initialLoading, setInitialLoading] = useState(!hasBeenLoaded("search"));
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    let timer: any;
    if (initialLoading) {
       timer = setTimeout(() => {
          setInitialLoading(false);
          markAsLoaded("search");
       }, 500); // Shorter loading for search
    }
    return () => clearTimeout(timer);
  }, [initialLoading]);

  useEffect(() => {
    // Load history
    const history = localStorage.getItem("searchHistory");
    if (history) {
      try {
        setSearchHistory(JSON.parse(history));
      } catch (e) {}
    }

    // Focus input on mount
    setTimeout(() => {
        inputRef.current?.focus();
    }, 100);
    
    // Fetch all users and extract from posts as fallback
    const fetchUsers = async () => {
      try {
        const usersRef = ref(db, 'users');
        const usersSnap = await get(usersRef);
        let usersMap: Record<string, any> = {};
        
        const localUid = localStorage.getItem("uid");

        if (usersSnap.exists()) {
          const data = usersSnap.val();
          const myBlockedUsers = localUid && data[localUid] ? data[localUid].blockedUsers || {} : {};

          Object.keys(data).forEach(key => {
             // Check if blocked
             const themBlockedByMe = myBlockedUsers[key];
             const meBlockedByThem = data[key]?.blockedUsers?.[localUid || ""];
             if (themBlockedByMe || meBlockedByThem) return;

             usersMap[key] = { id: key, name: data[key].name || "", ...data[key] };
          });
        }

        // Fallback: Check posts to extract authors just in case
        const postsRef = ref(db, 'posts');
        const postsSnap = await get(postsRef);
        if (postsSnap.exists()) {
           const pData = postsSnap.val();
           
           // Fetch full users DB to check blocked statuses properly
           const usersData = usersSnap.exists() ? usersSnap.val() : {};
           const myBlockedUsers = localUid && usersData[localUid] ? usersData[localUid].blockedUsers || {} : {};

           Object.keys(pData).forEach(k => {
              const post = pData[k];
              if (!post.authorId) return;

              const themBlockedByMe = myBlockedUsers[post.authorId];
              const meBlockedByThem = usersData[post.authorId]?.blockedUsers?.[localUid || ""];
              if (themBlockedByMe || meBlockedByThem) return;

              if (!usersMap[post.authorId]) {
                 usersMap[post.authorId] = {
                    id: post.authorId,
                    name: post.accountName || "Unknown",
                    profilePic: post.profilePic
                 };
              } else if (usersMap[post.authorId] && post.profilePic && !usersMap[post.authorId].profilePic) {
                 usersMap[post.authorId].profilePic = post.profilePic;
              }
              if (usersMap[post.authorId] && post.accountName && usersMap[post.authorId].name === "Unknown") {
                 usersMap[post.authorId].name = post.accountName;
              }
           });
        }
        
        // Inject current logged-in user explicitly just in case it's not in DB yet
        const localName = localStorage.getItem("profileName") || localStorage.getItem("accountName");
        if (localUid && localName) {
           if (!usersMap[localUid]) {
             usersMap[localUid] = { id: localUid, name: localName, profilePic: localStorage.getItem("profilePic") };
           } else {
             // Prefer local name if DB has something weird
             usersMap[localUid].name = localName;
             usersMap[localUid].profilePic = localStorage.getItem("profilePic") || usersMap[localUid].profilePic;
           }
        }

        setUsers(Object.values(usersMap));
      } catch (err) {
        console.error(err);
      }
    };
    fetchUsers();
  }, []);

  const handleSearchWithText = (text: string) => {
    if (!text.trim()) {
      setResults([]);
      return;
    }
    
    setIsSearching(true);
    setTimeout(() => {
      const q = text.toLowerCase();
      // Ensure name is treated as a string to avoid errors and support robust search
      const matched = users.filter(u => u.name && String(u.name).toLowerCase().includes(q));
      setResults(matched);
      setIsSearching(false);

      setSearchHistory(prev => {
        const newHistory = [text, ...prev.filter(h => h.toLowerCase() !== q)].slice(0, 10);
        localStorage.setItem("searchHistory", JSON.stringify(newHistory));
        return newHistory;
      });
    }, 600);
  };

  const handleSearch = (e?: React.FormEvent) => {
    e?.preventDefault();
    if (!searchText.trim()) return;
    handleSearchWithText(searchText);
  };

  const removeHistory = (e: React.MouseEvent, textToRemove: string) => {
    e.stopPropagation();
    setSearchHistory(prev => {
      const newHistory = prev.filter(h => h !== textToRemove);
      localStorage.setItem("searchHistory", JSON.stringify(newHistory));
      return newHistory;
    });
  };

  return (
    <div className="bg-white min-h-screen flex flex-col z-[60] fixed inset-0 overflow-hidden search-enter">
      <ProgressBar isVisible={initialLoading} />
      <div className="flex items-center p-3 border-b border-gray-200 sticky top-0 bg-white gap-2 shadow-sm shrink-0">
        <button onClick={onBack} className="p-2 -ml-2 rounded-full   transition-colors">
          <ArrowLeft size={24} className="text-gray-800" />
        </button>
        <form onSubmit={handleSearch} className="flex-1 bg-gray-100 rounded-full flex items-center px-4 py-1.5 border border-transparent focus-within:border-gray-300 transition-colors">
          <input
            ref={inputRef}
            type="text"
            placeholder="Search"
            className="flex-1 bg-transparent py-1 focus:outline-none text-[15px] text-gray-900"
            value={searchText}
            onChange={(e) => {
               setSearchText(e.target.value);
               if(e.target.value === '') setResults([]);
            }}
          />
          {searchText && (
              <button 
                type="button" 
                onClick={() => { setSearchText(''); setResults([]); inputRef.current?.focus(); }}
                className="p-1  rounded-full  transition-colors"
               >
                  <X size={16} className="text-gray-500" />
               </button>
          )}
        </form>
        <button onClick={handleSearch} className="p-2 -mr-2 rounded-full   transition-colors focus:outline-none" disabled={!searchText.trim()}>
          <SearchIcon size={24} className={searchText.trim() ? "text-black" : "text-gray-400"} />
        </button>
      </div>
      
      {/* Content area */}
      <div className="flex-1 overflow-y-auto px-4 py-2 bg-white pb-20 [&::-webkit-scrollbar]:hidden [-ms-overflow-style:none] [scrollbar-width:none]">
        {isSearching ? (
           <div className="animate-pulse flex flex-col gap-4 mt-2">
             {[1,2,3].map(i => (
               <div key={i} className="flex items-center gap-3">
                 <div className="w-12 h-12 rounded-full bg-gray-200 shrink-0"></div>
                 <div className="flex flex-col gap-2 flex-1">
                   <div className="h-4 bg-gray-200 rounded w-1/3"></div>
                   <div className="h-3 bg-gray-200 rounded w-1/4"></div>
                 </div>
               </div>
             ))}
           </div>
        ) : results.length > 0 ? (
           <div className="flex flex-col mt-2 block">
             {results.map(u => (
               <div key={u.id} onClick={() => onSelectUser && onSelectUser(u.id)} className="flex items-center gap-3 p-2 -mx-2  rounded-lg cursor-pointer transition-colors mb-2 ">
                 <div className="w-12 h-12 rounded-full bg-gray-200 overflow-hidden flex items-center justify-center shrink-0 border border-gray-100 shadow-sm relative">
                    {u.profilePic ? (
                       <img src={u.profilePic || undefined} alt={u.name} className="w-full h-full object-cover" />
                    ) : (
                       <div className="text-black font-bold text-lg">
                         {u.name?.charAt(0).toUpperCase()}
                       </div>
                    )}
                 </div>
                 <div className="flex flex-col flex-1 overflow-hidden">
                   <span className="font-semibold text-[16px] text-black truncate">{u.name}</span>
                   <span className="text-sm text-gray-500 flex items-center gap-1">
                      <SearchIcon size={12} className="text-gray-500" /> {u.name}
                   </span>
                 </div>
                 <div className="text-black rotate-45 mr-1">
                    <ArrowLeft size={16} className="rotate-90" />
                 </div>
               </div>
             ))}
           </div>
        ) : searchText.trim() && !isSearching ? (
           <div className="flex flex-col items-center justify-center h-40 text-gray-500 text-center mt-10">
              <SearchIcon size={48} className="text-gray-300 mb-2" />
              <p className="font-semibold text-gray-600">We didn't find any results</p>
              <p className="text-sm mt-1 max-w-[250px]">Make sure everything is spelled correctly or try different keywords.</p>
           </div>
        ) : searchHistory.length > 0 ? (
           <div className="flex flex-col mt-4">
             <div className="flex justify-between items-center mb-4">
                <h3 className="font-bold text-[17px]">Recent searches</h3>
             </div>
             {searchHistory.map((h, i) => (
               <div key={i} onClick={() => { setSearchText(h); handleSearchWithText(h); }} className="flex items-center justify-between py-2 cursor-pointer  rounded-lg -mx-2 px-2">
                   <div className="flex items-center gap-3">
                       <div className="w-10 h-10 rounded-full bg-gray-100 flex items-center justify-center text-gray-600">
                           <Clock size={20} />
                       </div>
                       <span className="text-[16px] font-medium">{h}</span>
                   </div>
                   <button onClick={(e) => removeHistory(e, h)} className="w-8 h-8 flex items-center justify-center  rounded-full text-gray-500 ">
                       <X size={18} />
                   </button>
               </div>
             ))}
           </div>
        ) : null}
      </div>
    </div>
  );
}
