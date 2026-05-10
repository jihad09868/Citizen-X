import React, { useState, useEffect, useRef } from "react";
import {
  Users,
  MessageCircle,
  PlaySquare,
  Bell,
  Search,
  Menu,
  Plus,
  Loader2
} from "lucide-react";
import Bubble from "./bubble";
import { AnimatePresence } from "motion/react";
import Comments from "./comments";
import { ref, onValue, get } from "firebase/database";
import { db } from "../lib/firebase";

import { hasBeenLoaded, markAsLoaded } from "../lib/Cache";
import FriendScreen from "../friend/friend";
import ProgressBar from "../components/ProgressBar";
import Massenger from "../Massenger/Massenger";
import Reels from "../reels/reels";
import { resolveMediaUrls, getTelegramFileUrl } from "../lib/telegram";

import StoryCreate from "./story";
import StoryViewer from "./storyViewer";

const FBHomeIcon = ({ size = 24, active = false, className = "" }) => (
  <svg 
    width={size} 
    height={size} 
    viewBox="0 0 24 24" 
    fill="none" 
    stroke="#C0C0C0" 
    strokeWidth="1.5" 
    strokeLinecap="round" 
    strokeLinejoin="round" 
    className={className}
  >
    <path d="M3 10.5L12 3l9 7.5M5 10.5V21h4v-7h6v7h4V10.5M9 21v-7h6v7" />
  </svg>
);

const FBFriendsIcon = ({ size = 24, active = false, className = "" }) => (
  <svg 
    width={size} 
    height={size} 
    viewBox="0 0 24 24" 
    fill="none" 
    stroke="#C0C0C0" 
    strokeWidth="1.5" 
    strokeLinecap="round" 
    strokeLinejoin="round" 
    className={className}
  >
    <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"></path>
    <circle cx="9" cy="7" r="4"></circle>
    <path d="M23 21v-2a4 4 0 0 0-3-3.87"></path>
    <path d="M16 3.13a4 4 0 0 1 0 7.75"></path>
  </svg>
);

const PostSkeleton = () => (
  <div className="bg-[#1F1F1F] p-4 mb-4 animate-[pulse_1.5s_ease-in-out_infinite] w-[calc(100%-1rem)] border-b border-x border-[#C0C0C0] rounded-b-xl rounded-t-none mx-2 overflow-hidden shadow-sm">
    <div className="flex items-center gap-3 mb-4">
      <div className="w-10 h-10 bg-[#333333] rounded-full"></div>
      <div className="flex-1">
        <div className="h-4 bg-[#333333] rounded w-1/3 mb-2"></div>
        <div className="h-3 bg-[#333333] rounded w-1/4"></div>
      </div>
    </div>
    <div className="space-y-2 mb-4">
      <div className="h-4 bg-[#333333] rounded w-full"></div>
      <div className="h-4 bg-[#333333] rounded w-5/6"></div>
      <div className="h-4 bg-[#333333] rounded w-4/6"></div>
    </div>
    <div className="h-48 bg-[#333333] rounded-lg w-full mb-4"></div>
  </div>
);

let cachedAllUsers: any = null;
let lastUsersFetch = 0;
async function fetchAllUsersCached(db: any) {
    if (cachedAllUsers && Date.now() - lastUsersFetch < 60000) return cachedAllUsers;
    try {
        const { get, ref } = await import("firebase/database");
        const snap = await get(ref(db, 'users'));
        if (snap.exists()) {
            cachedAllUsers = snap.val();
            lastUsersFetch = Date.now();
        }
    } catch (e) {}
    return cachedAllUsers || {};
}

let cachedPosts: any[] = [];
let cachedStories: any[] = [];

export default function Home({
  onNavigateToProfile,
  onNavigateToCreatePost,
  onNavigateToChat,
  onNavigateToSearch,
  onNavigateToFriends,
}: {
  onNavigateToProfile: () => void;
  onNavigateToCreatePost: () => void;
  onNavigateToChat: () => void;
  onNavigateToSearch: () => void;
  onNavigateToFriends?: () => void;
}) {
  const [profilePic, setProfilePic] = useState<string | null>(null);
  const [profileName, setProfileName] = useState("");
  const [posts, setPosts] = useState<any[]>(cachedPosts);
  const [stories, setStories] = useState<any[]>(cachedStories);
  const [isLoading, setIsLoading] = useState(cachedPosts.length === 0 && !hasBeenLoaded("home"));
  const [showSkeletons, setShowSkeletons] = useState(cachedPosts.length === 0 && !hasBeenLoaded("home"));
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [activeTab, setActiveTab] = useState<"home" | "friends" | "massenger" | "reels">("home");
  const [massengerRefreshKey, setMassengerRefreshKey] = useState(0);
  const [showStoryCreator, setShowStoryCreator] = useState(false);
  const [activeStoryIndex, setActiveStoryIndex] = useState<number | null>(null);

  const [showStoryLeftArrow, setShowStoryLeftArrow] = useState(false);
  const [showStoryRightArrow, setShowStoryRightArrow] = useState(false);

  const handleStoryScroll = (e: React.UIEvent<HTMLDivElement>) => {
     const target = e.currentTarget;
     setShowStoryLeftArrow(target.scrollLeft > 0);
     setShowStoryRightArrow(target.scrollLeft < target.scrollWidth - target.clientWidth - 5);
  };

  const [unreadPostsCount, setUnreadPostsCount] = useState(0);
  const [unreadStoriesCount, setUnreadStoriesCount] = useState(0);
  const [unreadReqsCount, setUnreadReqsCount] = useState(0);
  const [lastRefreshedTime, setLastRefreshedTime] = useState<number>(Date.now());
  const [lastViewedReqsTime, setLastViewedReqsTime] = useState<number>(Date.now());

  useEffect(() => {
     const el = document.getElementById('stories-container');
     if (el) {
        setShowStoryLeftArrow(el.scrollLeft > 0);
        setShowStoryRightArrow(el.scrollLeft < el.scrollWidth - el.clientWidth - 5);
     }
  }, [stories]);

  const [activeCommentPost, setActiveCommentPost] = useState<any>(null);
  const [allUsersInfo, setAllUsersInfo] = useState<Record<string, any>>({});
  
  const mainRef = useRef<HTMLDivElement>(null);
  const [pullProgress, setPullProgress] = useState(0);
  const touchStartY = useRef(0);
  const touchStartHoldTimer = useRef<any>(null);
  const [canPullToRefresh, setCanPullToRefresh] = useState(false);
  const [isScrolled, setIsScrolled] = useState(false);

  const onScrollMain = (e: React.UIEvent<HTMLElement>) => {
    const scrollTop = e.currentTarget.scrollTop;
    if (scrollTop <= 50) {
      setLastRefreshedTime(Date.now());
    }
    if (scrollTop > 10) {
      if (!isScrolled) setIsScrolled(true);
    } else {
      if (isScrolled) setIsScrolled(false);
    }
  };

  const loadProfilePic = () => {
    const pic = localStorage.getItem("profilePic");
    setProfilePic(pic === "null" ? null : pic);
    setProfileName(localStorage.getItem("profileName") || "");
  };

  useEffect(() => {
    if (isLoading || isRefreshing) {
      if (posts.length === 0) {
         setShowSkeletons(true);
      }
    } else {
      setShowSkeletons(false);
    }
  }, [isLoading, isRefreshing, posts.length]);

  const fetchPosts = async () => {
     try {
       const snapshot = await get(ref(db, 'posts'));
       const data = snapshot.val();
       if (data) {
          let postsList = Object.keys(data).map(key => ({
            ...data[key],
            id: key
          })).sort((a, b) => b.timestamp - a.timestamp);
          
          try {
              const currentUid = localStorage.getItem('uid');
              if (currentUid) {
                  const allUsers = await fetchAllUsersCached(db);
                  const myBlocked = allUsers[currentUid]?.blockedUsers || {};
                  postsList = postsList.filter(p => {
                      const themBlockedByMe = myBlocked[p.authorId];
                      const meBlockedByThem = allUsers[p.authorId]?.blockedUsers?.[currentUid];
                      return !themBlockedByMe && !meBlockedByThem;
                  });
              }
          } catch(e) {}

          cachedPosts = postsList;
          setPosts([...postsList]);
          setPendingPosts(prev => prev.filter(pp => !postsList.some((p: any) => p.id === pp.id)));

          Promise.all(postsList.map(async (post) => {
             if (post.mediaFiles) {
                const res = await resolveMediaUrls(post.mediaFiles);
                if (JSON.stringify(post.mediaFiles) !== JSON.stringify(res)) {
                   post.mediaFiles = res;
                   return true;
                }
             }
             return false;
          })).then((results) => {
             if (results.some(r => r)) {
                setPosts([...postsList]);
             }
          }).catch(() => {});
       } else {
          cachedPosts = [];
          setPosts([]);
       }
     } catch (e) {
        console.error(e);
     }
  };

  const [pendingPosts, setPendingPosts] = useState<any[]>([]);

  useEffect(() => {
    const handleNewPendingPost = (e: any) => {
       // Only add if not already in posts to prevent duplicates
       setPosts(prevPosts => {
         if (prevPosts.some(p => p.id === e.detail.id)) return prevPosts;
         return prevPosts;
       });
       setPendingPosts(prev => [e.detail, ...prev]);
    };
    
    const handlePendingPostComplete = (e: any) => {
       const postId = e.detail;
       setPendingPosts(prev => prev.map(p => p.id === postId ? { ...p, isUploading: false } : p));
    };

    window.addEventListener("newPendingPost", handleNewPendingPost);
    window.addEventListener("pendingPostComplete", handlePendingPostComplete);

    loadProfilePic();
    window.addEventListener("profileUpdated", loadProfilePic);
    
    const handleOpenReels = (e: any) => {
       setActiveTab("reels");
    };
    window.addEventListener("openReels", handleOpenReels);
    
    // Real-time listener for users
    const usersUnsub = onValue(ref(db, 'users'), (snapshot) => {
       if (snapshot.exists()) {
           setAllUsersInfo(snapshot.val());
       } else {
           setAllUsersInfo({});
       }
    });

    // Real-time listener for posts
    const unsubscribe = onValue(ref(db, 'posts'), async (snapshot) => {
      const data = snapshot.val();
      if (data) {
        let postsList = Object.keys(data).map(key => ({
          ...data[key],
          id: key
        })).sort((a, b) => b.timestamp - a.timestamp);
        
        try {
            const currentUid = localStorage.getItem('uid');
            if (currentUid) {
                const allUsers = await fetchAllUsersCached(db);
                const myBlocked = allUsers[currentUid]?.blockedUsers || {};
                postsList = postsList.filter(p => {
                    const themBlockedByMe = myBlocked[p.authorId];
                    const meBlockedByThem = allUsers[p.authorId]?.blockedUsers?.[currentUid];
                    return !themBlockedByMe && !meBlockedByThem;
                });
            }
        } catch (e) { console.error(e); }

        cachedPosts = postsList;
        setPosts([...postsList]);
        setPendingPosts(prev => prev.filter(pp => !postsList.some((p: any) => p.id === pp.id)));

        Promise.all(postsList.map(async (post) => {
           if (post.mediaFiles) {
              const res = await resolveMediaUrls(post.mediaFiles);
              if (JSON.stringify(post.mediaFiles) !== JSON.stringify(res)) {
                 post.mediaFiles = res;
                 return true;
              }
           }
           return false;
        })).then((results) => {
           if (results.some(r => r)) {
              setPosts([...postsList]);
           }
        }).catch(() => {});
        
        // Calculate unread posts
        const currentUid = localStorage.getItem('uid');
        const count = postsList.filter(p => p.timestamp > lastRefreshedTime).length;
        if (activeTab !== "home" || (mainRef.current && mainRef.current.scrollTop > 50)) {
           setUnreadPostsCount(count);
        } else {
           setLastRefreshedTime(Date.now());
           setUnreadPostsCount(0);
           setUnreadStoriesCount(0);
        }
      } else {
        cachedPosts = [];
        setPosts([]);
      }
      setIsLoading(false);
      markAsLoaded("home");
    });

    const currentUid = localStorage.getItem('uid');
    const friendReqsUnsub = onValue(ref(db, `friendRequests/${currentUid}`), (snapshot) => {
       const data = snapshot.val();
       if (data) {
         const reqs = Object.values(data) as number[];
         const count = reqs.filter(timestamp => timestamp > lastViewedReqsTime).length;
         setUnreadReqsCount(count);
       } else {
         setUnreadReqsCount(0);
       }
    });

    const storiesUnsub = onValue(ref(db, 'stories'), async (snapshot) => {
       const sData = snapshot.val();
       if(!sData) {
          cachedStories = [];
          setStories([]);
          return;
       }
       if(!currentUid) return;
       try {
          const myFriendsSnap = await get(ref(db, `friends/${currentUid}`));
          const myFriends = myFriendsSnap.exists() ? myFriendsSnap.val() : {};
          
          let sList = Object.keys(sData).map(k => sData[k]).filter(s => {
            const isRecent = (Date.now() - s.timestamp) < 24 * 60 * 60 * 1000;
            const isMe = s.userId === currentUid;
            const isFriend = !!myFriends[s.userId];
            return isRecent && (isMe || isFriend);
          });
          
          const grouped = new Map<string, any[]>();
          sList.forEach(s => {
             if (!grouped.has(s.userId)) grouped.set(s.userId, []);
             grouped.get(s.userId)!.push(s);
          });
          
          const storyBubbles = Array.from(grouped.entries()).map(([userId, userStories]) => {
             userStories.sort((a,b) => a.timestamp - b.timestamp); // oldest first for viewing
             const latest = userStories[userStories.length - 1]; // latest uploaded
             const isMe = userId === currentUid;
             const allViewed = isMe ? true : userStories.every(s => !!s.views?.[currentUid || '']);
             // New upload should push user to front among unread
             return { userId, isMe, allViewed, latestTimestamp: latest.timestamp, thumbnailStory: latest, userStories };
          });
          
          storyBubbles.sort((a, b) => {
             if (a.isMe && !b.isMe) return -1;
             if (!a.isMe && b.isMe) return 1;
             if (!a.allViewed && b.allViewed) return -1;
             if (a.allViewed && !b.allViewed) return 1;
             return b.latestTimestamp - a.latestTimestamp;
          });
          
          let flattenedStories: any[] = [];
          storyBubbles.forEach(b => {
             flattenedStories.push(...b.userStories);
          });
          
          const uStoriesCount = flattenedStories.filter(s => s.userId !== currentUid && !s.views?.[currentUid]).length;
          if (activeTab !== "home" || (mainRef.current && mainRef.current.scrollTop > 50)) {
             setUnreadStoriesCount(uStoriesCount);
          } else {
             setUnreadStoriesCount(0);
          }
          
          // Show initial loading skeletons for unresolved stories
          let initialStories = flattenedStories.map(s => ({ ...s, isLoadingMedia: !s.mediaUrl }));
          
          cachedStories = initialStories;
          setStories(initialStories);
          
          // Resolve URLs async
          const resolvedStories = await Promise.all(initialStories.map(async (s) => {
             if (s.mediaFileId && !s.mediaUrl) {
                 const resolvedUrl = await getTelegramFileUrl(s.mediaFileId);
                 if (resolvedUrl) s.mediaUrl = resolvedUrl;
             }
             s.isLoadingMedia = false;
             return s;
          }));
          
          cachedStories = resolvedStories;
          setStories([...resolvedStories]);
       } catch(e) { console.error(e); }
    });

    return () => {
      window.removeEventListener("newPendingPost", handleNewPendingPost);
      window.removeEventListener("pendingPostComplete", handlePendingPostComplete);
      window.removeEventListener("profileUpdated", loadProfilePic);
      window.removeEventListener("openReels", handleOpenReels);
      unsubscribe();
      usersUnsub();
      friendReqsUnsub();
      storiesUnsub();
    };
  }, [lastRefreshedTime, activeTab, lastViewedReqsTime]);

  const handleLogout = async () => {
    localStorage.removeItem("isLoggedIn");
    localStorage.removeItem("uid");
    const keysToClear = ["profileName", "profilePic", "coverPic", "profileBio", "profileWorks", "profileSchools", "profileColleges", "profileCities", "profileHometowns", "profileRelationship"];
    keysToClear.forEach(k => localStorage.removeItem(k));
    document.cookie = "session=; expires=Thu, 01 Jan 1970 00:00:00 UTC; path=/;";
    try {
      const { auth } = await import("../lib/firebase");
      const { signOut } = await import("firebase/auth");
      await signOut(auth);
    } catch(e) {}
    window.dispatchEvent(new Event("logout"));
  };
  
  const handleHomeClick = () => {
      if (activeTab === 'home') {
          if (mainRef.current) {
              mainRef.current.scrollTo({ top: 0, behavior: 'smooth' });
          }
          triggerRefresh();
      } else {
          switchTab('home');
      }
      setLastRefreshedTime(Date.now());
      setUnreadPostsCount(0);
      setUnreadStoriesCount(0);
  };

  const switchTab = (tab: "home" | "friends" | "massenger" | "reels") => {
      if (activeTab === tab) {
         if (tab === "friends") {
            setLastViewedReqsTime(Date.now());
            setUnreadReqsCount(0);
         }
         if (tab === "massenger") {
            setMassengerRefreshKey(prev => prev + 1);
         }
         return;
      }
      setActiveTab(tab);
      if (tab === "friends") {
         setLastViewedReqsTime(Date.now());
         setUnreadReqsCount(0);
      }
  };
  
  const triggerRefresh = () => {
      setIsRefreshing(true);
      setLastRefreshedTime(Date.now());
      setUnreadPostsCount(0);
      setUnreadStoriesCount(0);
      setTimeout(async () => {
         await fetchPosts();
         setIsRefreshing(false);
         setPullProgress(0);
      }, 100);
  };

  const holdTimerRef = useRef<any>(null);
  const onTouchStartMain = (e: React.TouchEvent) => {
      if (activeTab === "home" && mainRef.current?.scrollTop === 0) {
          touchStartY.current = e.touches[0].clientY;
          setCanPullToRefresh(true);
      } else {
          setCanPullToRefresh(false);
      }
  };
  
  const onTouchMoveMain = (e: React.TouchEvent) => {
      if (canPullToRefresh && mainRef.current?.scrollTop === 0) {
          const currentY = e.touches[0].clientY;
          const diff = currentY - touchStartY.current;
          if (diff > 0 && diff < 150) {
              setPullProgress(diff);
              if (e.cancelable) e.preventDefault(); // Prevent overscroll
          }
      }
  };
  
  const onTouchEndMain = () => {
      if (pullProgress > 60 && !isRefreshing) {
          triggerRefresh();
      }
      setPullProgress(0);
      setCanPullToRefresh(false);
  };

  let totalUnreadHome = 0;
  {
      const currentUid = localStorage.getItem('uid');
      if (activeTab === "home" && mainRef.current && mainRef.current.scrollTop <= 50) {
          totalUnreadHome = 0;
      } else if (currentUid) {
          const uPosts = posts.filter(p => p.timestamp > lastRefreshedTime && p.authorId !== currentUid).length;
          const uStories = stories.filter(s => s.userId !== currentUid && (!s.views || !s.views[currentUid]) && s.timestamp > lastRefreshedTime).length;
          let newActivity = 0;
          posts.forEach(p => {
              if (p.authorId === currentUid) {
                  if (p.reactions) {
                      Object.values(p.reactions).forEach((r: any) => {
                          if (r.userId !== currentUid && r.timestamp && r.timestamp > lastRefreshedTime) newActivity++;
                      });
                  }
                  if (p.comments) {
                      Object.values(p.comments).forEach((c: any) => {
                          if (c.userId !== currentUid && c.timestamp && c.timestamp > lastRefreshedTime) newActivity++;
                      });
                  }
              }
          });
          stories.forEach(s => {
              if (s.userId === currentUid && s.reactions) {
                  Object.values(s.reactions).forEach((r: any) => {
                      if (r.userId !== currentUid && r.lastInteraction && r.lastInteraction > lastRefreshedTime) newActivity++;
                  });
              }
          });
          totalUnreadHome = uPosts + uStories + newActivity;
      }
  }

  return (
    <div className="bg-[#1F1F1F] h-screen flex flex-col overflow-hidden relative">
      <style>{`
          @keyframes progress-bar {
            0% { width: 0%; }
            100% { width: 100%; }
          }
          @keyframes spin-slow {
            100% { transform: rotate(360deg); }
          }
      `}</style>
      <ProgressBar isVisible={isRefreshing} />
      <nav className={`flex flex-col bg-[#1F1F1F] shadow-sm relative z-[100] mx-2 mt-2 border-[#C0C0C0] transition-all duration-200 overflow-hidden ${isScrolled ? 'border rounded-xl' : 'border-t border-x rounded-t-xl border-b-0'}`}>
        <div className="flex items-center justify-between p-3">
          <div className="text-2xl font-bold text-[#C0C0C0] cursor-pointer" onClick={triggerRefresh}>ChatF57</div>
          <div className="flex items-center gap-2">
            <div className="bg-[#1F1F1F] rounded-full p-2 cursor-pointer transition-colors" onClick={onNavigateToSearch}>
              <Search size={20} className="text-[#C0C0C0]" />
            </div>
            <div
              className="bg-[#1F1F1F] rounded-full p-2 cursor-pointer"
              onClick={handleLogout}
            >
              <Menu size={20} className="text-[#C0C0C0]" />
            </div>
          </div>
        </div>
        <div className="flex justify-around py-2 relative bg-[#1F1F1F]">
          <div className="cursor-pointer relative flex flex-col items-center pb-2 flex-1" onClick={handleHomeClick}>
             <FBHomeIcon size={24} active={activeTab === 'home'} className={`transition-colors text-[#C0C0C0]`} />
             {totalUnreadHome > 0 && (
               <div className="absolute -top-1 -right-1.5 bg-[#C0C0C0] text-[#1F1F1F] text-[10px] font-bold px-1.5 py-0.5 rounded-full min-w-[18px] text-center border-[2px] border-[#1F1F1F] z-10">
                 {totalUnreadHome > 9 ? '9+' : totalUnreadHome}
               </div>
             )}
             {activeTab === 'home' && <div className="absolute bottom-0 w-[40px] h-[1px] bg-[#C0C0C0] transition-all" />}
          </div>
          <div className="cursor-pointer relative flex flex-col items-center pb-2 flex-1" onClick={() => switchTab("friends")}>
            <FBFriendsIcon size={24} active={activeTab === 'friends'} className={`transition-colors text-[#C0C0C0]`} />
             {unreadReqsCount > 0 && (
               <div className="absolute -top-1 -right-1.5 bg-[#C0C0C0] text-[#1F1F1F] text-[10px] font-bold px-1.5 py-0.5 rounded-full min-w-[18px] text-center border-[2px] border-[#1F1F1F] z-10">
                 {unreadReqsCount > 9 ? '9+' : unreadReqsCount}
               </div>
             )}
             {activeTab === 'friends' && <div className="absolute bottom-0 w-[40px] h-[1px] bg-[#C0C0C0] transition-all" />}
          </div>
          <div className="cursor-pointer relative flex flex-col items-center pb-2 flex-1" onClick={() => switchTab("massenger")}>
             <MessageCircle size={24} strokeWidth={1.5} className={`transition-colors text-[#C0C0C0]`} fill="none" color="#C0C0C0" />
             {activeTab === 'massenger' && <div className="absolute bottom-0 w-[40px] h-[1px] bg-[#C0C0C0] transition-all" />}
          </div>
          <div className="cursor-pointer relative flex flex-col items-center pb-2 flex-1" onClick={() => switchTab("reels")}>
             <PlaySquare size={24} strokeWidth={1.5} className={`transition-colors text-[#C0C0C0]`} fill="none" color="#C0C0C0" />
             {activeTab === 'reels' && <div className="absolute bottom-0 w-[40px] h-[1px] bg-[#C0C0C0] transition-all" />}
          </div>
          <div className="cursor-pointer relative flex flex-col items-center pb-2 flex-1">
             <Bell size={24} strokeWidth={1.5} color="#C0C0C0" fill="none" />
          </div>
        </div>
      </nav>

      {activeTab === "home" && (isRefreshing || pullProgress > 0) && (
        <div className="w-full relative z-10 flex justify-center items-center transition-[height] duration-200 ease-out bg-[#1F1F1F]" style={{ height: isRefreshing ? '40px' : `${Math.min(pullProgress, 40)}px` }}>
           <Loader2 className={`text-[#C0C0C0] ${isRefreshing ? 'animate-spin' : ''}`} style={{ transform: !isRefreshing ? `rotate(${pullProgress * 3}deg)` : undefined }} size={20} />
        </div>
      )}

      <main 
          ref={mainRef}
          onScroll={onScrollMain}
          onTouchStart={onTouchStartMain}
          onTouchMove={onTouchMoveMain}
          onTouchEnd={onTouchEndMain}
          className="w-full flex-1 overflow-y-auto [&::-webkit-scrollbar]:hidden pb-4 relative z-20 bg-[#1F1F1F]"
      >
        {activeTab === "home" ? (
          <div className="animate-[fadeIn_0.3s_ease-in]" style={{ transform: `translateY(${!isRefreshing && pullProgress > 0 ? Math.min(pullProgress, 30) : 0}px)`, transition: pullProgress === 0 ? 'transform 0.2s ease-out' : 'none' }}>
            {/* Story & Create Post Area */}
            <div 
              className={`bg-[#1F1F1F] w-[calc(100%-1rem)] border-x border-b border-[#C0C0C0] relative mb-4 mx-2 overflow-hidden transition-all duration-200 ${isScrolled ? 'rounded-xl border-t mt-2' : 'rounded-b-xl border-t-0 mt-0'}`}
            >
              {/* Pull-to-refresh spinner is removed as requested */}
              <div className="flex items-center gap-3 p-3">
                <div
                  className="w-8 h-8 rounded-full border border-[#C0C0C0] bg-[#1F1F1F] cursor-pointer overflow-hidden flex items-center justify-center shrink-0"
                  onClick={onNavigateToProfile}
                >
                  {profilePic && (
                    <img
                      src={profilePic || undefined}
                      alt="Profile"
                      className="w-full h-full object-cover"
                    />
                  )}
                </div>
                <button
                  onClick={onNavigateToCreatePost}
                  className="flex-1 bg-[#1F1F1F] border border-[#C0C0C0] rounded-full p-2.5 text-sm text-[#C0C0C0] text-left transition-transform focus:outline-none pl-4"
                >
                  What's on your mind?
                </button>
              </div>
              <div className="relative group">
                <button onClick={() => {
                  const el = document.getElementById('stories-container');
                  if (el) el.scrollBy({ left: -200, behavior: 'smooth' });
                }} className={`absolute left-2 top-1/2 -translate-y-1/2 z-10 w-8 h-8 bg-black/50 rounded-full flex items-center justify-center text-white opacity-0 group-hover:opacity-100 transition-opacity ${!showStoryLeftArrow ? 'hidden' : ''}`}>
                   ←
                </button>
                <div id="stories-container" onScroll={handleStoryScroll} className="p-3 flex gap-2 overflow-x-auto [&::-webkit-scrollbar]:hidden snap-x scroll-smooth">
                  <div 
                    className="shrink-0 w-[100px] h-[150px] bg-[#1F1F1F] rounded-lg relative overflow-hidden flex flex-col border border-[#C0C0C0] cursor-pointer snap-start"
                    onClick={() => setShowStoryCreator(true)}
                  >
                    <div className="h-[60%] w-full bg-[#1F1F1F] overflow-hidden flex items-center justify-center">
                      {profilePic && (
                        <img
                          src={profilePic || undefined}
                          alt="Profile"
                          className="w-full h-full object-cover"
                        />
                      )}
                    </div>
                    <div className="h-[40%] w-full bg-[#1F1F1F] border-t border-[#C0C0C0] flex items-end justify-center pb-2 text-xs font-semibold text-[#C0C0C0]">
                      Create Story
                    </div>
                    <div className="absolute top-[60%] left-1/2 transform -translate-x-1/2 -translate-y-1/2 bg-[#1F1F1F] rounded-full p-[2px] border border-[#C0C0C0]">
                      <Plus size={20} className="text-[#C0C0C0]" />
                    </div>
                  </div>

                  {(() => {
                      const currentUid = localStorage.getItem('uid');
                      const seen = new Set();
                      const bubbles = [];
                      stories.forEach((story, index) => {
                         if (!seen.has(story.userId)) {
                             seen.add(story.userId);
                             const uStories = stories.filter(s => s.userId === story.userId);
                             bubbles.push({
                                firstIndex: index,
                                latestStory: uStories[uStories.length - 1], // it's sorted oldest to newest per user
                                allViewed: uStories.every(s => s.userId === currentUid || !!s.views?.[currentUid || '']),
                                userStories: uStories
                             });
                         }
                      });
                      
                      return bubbles.map(({ userStories, allViewed }) => {
                         const targetStory = allViewed ? userStories[0] : userStories[userStories.length - 1];
                         const targetIndex = stories.findIndex(s => s.id === targetStory.id);
                         const borderColor = allViewed ? 'border-[#1F1F1F]' : 'border-[#C0C0C0]';

                         return (
                         <div key={targetStory.id} onClick={() => setActiveStoryIndex(targetIndex)} className="shrink-0 w-[100px] h-[150px] bg-[#1F1F1F] rounded-lg relative overflow-hidden border border-[#C0C0C0] cursor-pointer snap-start">
                            {targetStory.isLoadingMedia ? (
                               <div className="w-full h-full bg-[#333333] animate-pulse"></div>
                            ) : targetStory.mediaType === 'video' ? (
                               <video src={targetStory.mediaUrl + "#t=0.1"} className="w-full h-full object-cover" preload="metadata" muted playsInline />
                            ) : (
                               <img src={targetStory.mediaUrl} className="w-full h-full object-cover" />
                            )}
                            <div className={`absolute top-2 left-2 w-8 h-8 rounded-full border-2 ${borderColor} overflow-hidden bg-[#333333]`}>
                               {((allUsersInfo[targetStory.userId]?.profilePic) || targetStory.userPic) && ((allUsersInfo[targetStory.userId]?.profilePic) || targetStory.userPic) !== "null" && <img src={allUsersInfo[targetStory.userId]?.profilePic || targetStory.userPic} className="w-full h-full object-cover" />}
                            </div>
                            <div className="absolute bottom-2 left-2 right-2 text-xs font-semibold text-white truncate drop-shadow-md" style={{ textShadow: '0 1px 3px rgba(0,0,0,0.8)' }}>
                               {allUsersInfo[targetStory.userId]?.profileName || targetStory.userName}
                            </div>
                         </div>
                       )
                     });
                  })()}
                </div>
                <button onClick={() => {
                  const el = document.getElementById('stories-container');
                  if (el) el.scrollBy({ left: 200, behavior: 'smooth' });
                }} className={`absolute right-2 top-1/2 -translate-y-1/2 z-10 w-8 h-8 bg-black/50 rounded-full flex items-center justify-center text-white opacity-0 group-hover:opacity-100 transition-opacity ${!showStoryRightArrow ? 'hidden' : ''}`}>
                   →
                </button>
              </div>
            </div>

            {/* Loading / Posts */}
            {showSkeletons ? (
               <div className="w-full">
                  <PostSkeleton />
                  <PostSkeleton />
               </div>
            ) : (
               <>
                  <div>
                    {[...pendingPosts, ...posts.filter(p => !pendingPosts.find((pp: any) => pp.id === p.id))].filter(p => {
                       const currentUid = localStorage.getItem('uid');
                       if (!currentUid) return true;
                       const themBlockedByMe = allUsersInfo[currentUid]?.blockedUsers?.[p.authorId];
                       const meBlockedByThem = allUsersInfo[p.authorId]?.blockedUsers?.[currentUid];
                       return !themBlockedByMe && !meBlockedByThem;
                    }).map((post) => {
                       const enrichedPost = {
                          ...post,
                          authorName: allUsersInfo[post.authorId]?.profileName || post.authorName,
                          authorPic: allUsersInfo[post.authorId]?.profilePic || post.authorPic
                       };
                       return (
                         <Bubble key={post.id} post={enrichedPost} onCommentClick={() => setActiveCommentPost(enrichedPost)} />
                       );
                    })}
                  </div>

                  {posts.length === 0 && !isLoading && (
                    <div className="bg-[#1F1F1F] w-full mt-2">
                      <div className="flex flex-col gap-4 p-4">
                         {[1,2,3].map(i => <PostSkeleton key={i} />)}
                      </div>
                    </div>
                  )}
               </>
            )}
          </div>
        ) : activeTab === "friends" ? (
          <FriendScreen embedded={true} />
        ) : activeTab === "reels" ? (
          <Reels onBack={() => setActiveTab("home")} onNavigateToProfile={onNavigateToProfile} />
        ) : activeTab === "massenger" ? (
          <Massenger 
            key={massengerRefreshKey}
            embedded={true}
            onBack={() => setActiveTab("home")} 
          />
        ) : null}
      </main>
      
      <AnimatePresence>
        {activeCommentPost && (
          <Comments
            post={activeCommentPost}
            onClose={() => setActiveCommentPost(null)}
            profilePic={profilePic}
            allUsersInfo={allUsersInfo}
          />
        )}
      </AnimatePresence>
      
      <AnimatePresence>
        {showStoryCreator && (
           <StoryCreate onBack={() => setShowStoryCreator(false)} />
        )}
        {activeStoryIndex !== null && (
           <StoryViewer stories={stories.map(s => ({ ...s, userPic: allUsersInfo[s.userId]?.profilePic || s.userPic, userName: allUsersInfo[s.userId]?.profileName || s.userName }))} initialIndex={activeStoryIndex} onClose={() => setActiveStoryIndex(null)} />
        )}
      </AnimatePresence>
    </div>
  );
}
