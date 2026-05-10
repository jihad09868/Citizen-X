import React, { useState, useEffect, useRef } from "react";
import {
  ArrowLeft,
  Camera,
  Edit2,
  MoreHorizontal,
  Search,
  Plus,
  UserPlus,
  MessageCircle,
  X,
  UserCheck,
  UserMinus,
  UserX
} from "lucide-react";
import Posts from "./posts";
import Photos from "./photos";
import { compressImageAndGetBase64 } from "../lib/imageUtils";
import { ref, get, onValue } from "firebase/database";
import { db } from "../lib/firebase";
import { acceptFriendRequest, rejectFriendRequest, sendFriendRequest, cancelFriendRequest, removeFriend } from "../lib/friends";
import ProgressBar from "../components/ProgressBar";
import { hasBeenLoaded, markAsLoaded } from "../lib/Cache";

export default function Profile({
  onBack,
  onNavigateToSearch,
  onNavigateToEdit,
  onNavigateToCreatePost,
  onMessage,
  animate = true,
  viewUid,
  initialData
}: {
  onBack: () => void;
  onNavigateToSearch?: () => void;
  animate?: boolean;
  onNavigateToEdit?: () => void;
  onNavigateToCreatePost?: () => void;
  onMessage?: (uid: string) => void;
  viewUid?: string | null;
  initialData?: any | null;
}) {
  const [activeTab, setActiveTab] = useState("Posts");
  const [profileName, setProfileName] = useState(initialData?.name || "");
  const [profilePic, setProfilePic] = useState<string | null>(initialData?.pic || null);
  const [coverPic, setCoverPic] = useState<string | null>(null);
  const [bio, setBio] = useState<string | null>(null);
  const [works, setWorks] = useState<any[]>([]);
  const [schools, setSchools] = useState<any[]>([]);
  const [colleges, setColleges] = useState<any[]>([]);
  const [cities, setCities] = useState<any[]>([]);
  const [hometowns, setHometowns] = useState<any[]>([]);

  const [friendStatus, setFriendStatus] = useState<'none' | 'sent' | 'received' | 'friends'>('none');
  const [actionLoading, setActionLoading] = useState(false);
  const [showConfirmAction, setShowConfirmAction] = useState(false);
  const [showUnfriendPopup, setShowUnfriendPopup] = useState(false);
  const [friendsCount, setFriendsCount] = useState(0);

  const profilePicInputRef = useRef<HTMLInputElement>(null);
  const coverPicInputRef = useRef<HTMLInputElement>(null);

  const currentUid = localStorage.getItem("uid");
  const isCurrentUser = !viewUid || viewUid === currentUid;
  
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    // Reset to initialData or defaults immediately so prev user's data doesn't flash
    setProfileName(initialData?.name || "");
    setProfilePic(initialData?.pic || null);
    setCoverPic(null);
    setBio(null);
    setWorks([]);
    setSchools([]);
    setColleges([]);
    setCities([]);
    setHometowns([]);
  }, [viewUid, initialData]);

  const loadData = async () => {
    if (isCurrentUser) {
      setProfileName(localStorage.getItem("profileName") || "");
      const pic = localStorage.getItem("profilePic");
      const cover = localStorage.getItem("coverPic");
      setProfilePic(pic === "null" ? null : pic);
      setCoverPic(cover === "null" ? null : cover);
      const bioStr = localStorage.getItem("profileBio");
      setBio(bioStr === "null" ? null : bioStr);
      setWorks(JSON.parse(localStorage.getItem("profileWorks") || "[]"));
      setSchools(JSON.parse(localStorage.getItem("profileSchools") || "[]"));
      setColleges(JSON.parse(localStorage.getItem("profileColleges") || "[]"));
      setCities(JSON.parse(localStorage.getItem("profileCities") || "[]"));
      setHometowns(JSON.parse(localStorage.getItem("profileHometowns") || "[]"));
    } else if (viewUid) {
      try {
        const userRef = ref(db, `users/${viewUid}`);
        const snap = await get(userRef);
        if (snap.exists()) {
           const data = snap.val();
           setProfileName(data.name || initialData?.name || "");
           setProfilePic(data.profilePic && data.profilePic !== "null" ? data.profilePic : initialData?.pic || null);
           setCoverPic(data.coverPic && data.coverPic !== "null" ? data.coverPic : null);
           setBio(data.bio && data.bio !== "null" ? data.bio : null);
           setWorks(data.works || []);
           setSchools(data.schools || []);
           setColleges(data.colleges || []);
           setCities(data.cities || []);
           setHometowns(data.hometowns || []);
        } else {
           // Maybe they created a post before their auth data synced to DB? Fallback handle
           setProfileName(initialData?.name || "");
           setProfilePic(initialData?.pic || null);
        }
      } catch (err) {
         console.error(err);
      }
    }
  };

  useEffect(() => {
    let timer: any;
    if (loading) {
      timer = setTimeout(() => {
         setLoading(false);
      }, 1000);
    }
    loadData();
    if (isCurrentUser) {
      window.addEventListener("profileUpdated", loadData);
    }
    return () => {
      if (timer) clearTimeout(timer);
      if (isCurrentUser) {
        window.removeEventListener("profileUpdated", loadData);
      }
    };
  }, [viewUid, isCurrentUser, loading]);

  useEffect(() => {
     const targetUid = viewUid || currentUid;
     if (targetUid) {
        const unsub = onValue(ref(db, `friends/${targetUid}`), snap => {
           setFriendsCount(snap.exists() ? Object.keys(snap.val()).length : 0);
        });
        return () => unsub();
     }
  }, [viewUid, currentUid]);

  useEffect(() => {
     if (!currentUid || isCurrentUser || !viewUid) return;

     let isReceived = false;
     let isSent = false;
     let isFriend = false;

     const updateStatus = () => {
        if (isFriend) setFriendStatus('friends');
        else if (isReceived) setFriendStatus('received');
        else if (isSent) setFriendStatus('sent');
        else setFriendStatus('none');
     };

     const unsubs = [
        onValue(ref(db, `friendRequests/${currentUid}/${viewUid}`), snap => {
           isReceived = snap.exists();
           updateStatus();
        }),
        onValue(ref(db, `sentRequests/${currentUid}/${viewUid}`), snap => {
           isSent = snap.exists();
           updateStatus();
        }),
        onValue(ref(db, `friends/${currentUid}/${viewUid}`), snap => {
           isFriend = snap.exists();
           updateStatus();
        })
     ];

     return () => unsubs.forEach(u => u());
  }, [currentUid, isCurrentUser, viewUid]);

  const handleAddFriend = () => {
     setActionLoading(true);
     setTimeout(async () => {
         await sendFriendRequest(currentUid!, viewUid!);
         setActionLoading(false);
     }, 1000);
  };
  const handleCancelRequest = () => {
     setActionLoading(true);
     setTimeout(async () => {
         await cancelFriendRequest(currentUid!, viewUid!);
         setActionLoading(false);
     }, 1000);
  };
  const handleAcceptRequest = () => {
     setActionLoading(true);
     setTimeout(async () => {
         await acceptFriendRequest(currentUid!, viewUid!);
         setActionLoading(false);
     }, 1000);
  };
  const handleRemoveFriend = () => {
     setActionLoading(true);
     setTimeout(async () => {
         await removeFriend(currentUid!, viewUid!);
         setActionLoading(false);
     }, 1000);
  };

  const handleProfilePicChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      compressImageAndGetBase64(e.target.files[0], async (base64) => {
        setProfilePic(base64);
        localStorage.setItem("profilePic", base64);
        try {
          const { update } = await import("firebase/database");
          await update(ref(db, `users/${currentUid}`), { profilePic: base64 });
        } catch (e) {
          console.error("Failed to update profile pic in DB:", e);
        }
        window.dispatchEvent(new Event("profileUpdated"));
      });
    }
  };

  const handleCoverPicChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      compressImageAndGetBase64(e.target.files[0], async (base64) => {
        setCoverPic(base64);
        localStorage.setItem("coverPic", base64);
        try {
          const { update } = await import("firebase/database");
          await update(ref(db, `users/${currentUid}`), { coverPic: base64 });
        } catch (e) {
          console.error("Failed to update cover pic in DB:", e);
        }
        window.dispatchEvent(new Event("profileUpdated"));
      });
    }
  };

  return (
    <div className="bg-white h-screen overflow-y-auto overflow-x-hidden [&::-webkit-scrollbar]:hidden">
      <ProgressBar isVisible={actionLoading || loading} />
      {showConfirmAction && (
         <div className="fixed inset-0 bg-black/50 z-[100] flex flex-col justify-end" onClick={() => setShowConfirmAction(false)}>
            <div className="bg-white w-full rounded-t-2xl px-4 py-5 flex flex-col gap-1 pb-8 animate-[slideUp_0.3s_ease-out]" onClick={e => e.stopPropagation()}>
               <div className="w-12 h-1.5 bg-gray-300 rounded-full mx-auto mb-5"></div>
               
               {friendStatus === 'received' ? (
                 <>
                   <button onClick={() => { setShowConfirmAction(false); handleAcceptRequest(); }} className="flex items-center gap-3 w-full text-left py-2.5 px-2 rounded-xl  transition-colors">
                     <div className="bg-gray-200 p-2.5 rounded-full flex items-center justify-center">
                       <UserCheck size={24} className="text-black" />
                     </div>
                     <span className="text-black font-semibold text-[17px]">Confirm Request</span>
                   </button>
                   <button onClick={() => { setShowConfirmAction(false); }} className="flex items-center gap-3 w-full text-left py-2.5 px-2 rounded-xl  transition-colors">
                     <div className="bg-gray-200 p-2.5 rounded-full flex items-center justify-center">
                       <X size={24} className="text-black" />
                     </div>
                     <span className="text-black font-semibold text-[17px]">Cancel Request</span>
                   </button>
                 </>
               ) : friendStatus === 'friends' ? (
                 <>
                   <button onClick={() => { setShowConfirmAction(false); }} className="flex items-center gap-3 w-full text-left py-2.5 px-2 rounded-xl  transition-colors">
                     <div className="bg-gray-200/80 p-2.5 rounded-full flex items-center justify-center">
                       <UserX size={24} className="text-black" />
                     </div>
                     <div className="flex flex-col">
                       <span className="text-black font-semibold text-[17px]">Unfollow</span>
                       <span className="text-gray-500 text-sm">Stop seeing posts but stay friends</span>
                     </div>
                   </button>
                   <button onClick={() => { setShowConfirmAction(false); setShowUnfriendPopup(true); }} className="flex items-center gap-3 w-full text-left py-2.5 px-2 rounded-xl  transition-colors">
                     <div className="bg-gray-200/80 p-2.5 rounded-full flex items-center justify-center">
                       <UserMinus size={24} className="text-black" />
                     </div>
                     <div className="flex flex-col">
                       <span className="text-black font-semibold text-[17px]">Unfriend</span>
                       <span className="text-gray-500 text-sm">Remove {profileName} as a friend</span>
                     </div>
                   </button>
                 </>
               ) : null}
            </div>
         </div>
      )}

      {showUnfriendPopup && (
        <div className="fixed inset-0 bg-black/50 z-[110] flex items-center justify-center p-5" onClick={() => setShowUnfriendPopup(false)}>
           <div className="bg-white max-w-sm w-full rounded-2xl p-6 shadow-xl animate-[scaleIn_0.2s_ease-out]" onClick={e => e.stopPropagation()}>
             <h3 className="font-bold text-xl mb-1 text-black">{profileName}</h3>
             <p className="text-gray-600 mb-6 font-medium text-[15px]">Are you sure unfriend this person?</p>
             <div className="flex justify-end gap-3 font-semibold">
               <button onClick={() => setShowUnfriendPopup(false)} className="px-5 py-2.5 text-black  rounded-xl transition-colors active:scale-95">
                 No
               </button>
               <button onClick={() => { setShowUnfriendPopup(false); handleRemoveFriend(); }} className="px-5 py-2.5 bg-black text-white rounded-xl active:scale-95 transition-transform">
                 Yes
               </button>
             </div>
           </div>
        </div>
      )}
      {/* Top Bar */}
      <div className="sticky top-0 bg-white p-3 flex items-center justify-between z-40 border-b border-gray-200">
        <button
          onClick={onBack}
          className="active:scale-95 transition-transform"
        >
          <ArrowLeft size={24} />
        </button>
        <h1 className="font-bold text-lg">{profileName}</h1>
        <button onClick={onNavigateToSearch} className="active:scale-95 py-1 px-2 -mr-2">
          <Search size={22} className="text-black" />
        </button>
      </div>

      {loading ? (
        <div className="animate-pulse flex flex-col">
          {/* Skeleton Cover */}
          <div className="h-40 bg-gray-200 w-full"></div>
          
          <div className="px-4">
             {/* Skeleton Profile pic */}
             <div className="relative -mt-10 mb-2 w-max">
                <div className="w-28 h-28 rounded-full border-4 border-white bg-gray-300"></div>
             </div>
             
             {/* Skeleton Profile text */}
             <div className="h-6 bg-gray-200 w-1/2 rounded mb-2"></div>
             <div className="h-4 bg-gray-200 w-1/4 rounded mb-4"></div>
             
             {/* Skeleton Buttons */}
             <div className="flex gap-2 mb-6">
                <div className="h-10 bg-gray-200 rounded-lg flex-1"></div>
                <div className="h-10 bg-gray-200 rounded-lg flex-1"></div>
                <div className="h-10 bg-gray-200 rounded-lg w-12"></div>
             </div>
             
             {/* Skeleton details */}
             <div className="flex flex-col gap-3">
                <div className="h-4 bg-gray-200 w-3/4 rounded"></div>
                <div className="h-4 bg-gray-200 w-2/3 rounded"></div>
                <div className="h-4 bg-gray-200 w-1/2 rounded"></div>
             </div>
          </div>
        </div>
      ) : (
        <>
          {/* Cover Photo */}
          <div 
            className="h-40 bg-gray-300 relative flex justify-center items-center overflow-hidden cursor-pointer"
            onClick={() => {
              if (coverPic) {
                 window.dispatchEvent(new CustomEvent("openPreview", {
                    detail: { type: "image", url: coverPic, authorName: profileName, authorPic: profilePic }
                 }));
              }
            }}
          >
            {coverPic && (
              <img
                src={coverPic || undefined}
                alt="Cover"
                className="w-full h-full object-cover"
              />
            )}
            {isCurrentUser && (
              <button
                className="absolute bottom-2 right-2 bg-white rounded-lg p-1.5 flex items-center gap-1 text-sm font-semibold shadow-sm text-black active:scale-95 transition-transform"
                onClick={(e) => {
                  e.stopPropagation();
                  coverPicInputRef.current?.click();
                }}
              >
                <Camera size={16} /> Edit
              </button>
            )}
          </div>

          {/* Profile Info */}
          <div className="px-4">
            <div className="relative -mt-10 mb-2 w-max">
              <div 
                className="w-28 h-28 rounded-full border-4 border-white bg-gray-200 overflow-hidden relative cursor-pointer"
                onClick={() => {
                  if (profilePic) {
                     window.dispatchEvent(new CustomEvent("openPreview", {
                        detail: { type: "image", url: profilePic, authorName: profileName, authorPic: profilePic }
                     }));
                  }
                }}
              >
                {profilePic && (
                  <img
                    src={profilePic || undefined}
                    alt="Profile"
                    className="w-full h-full object-cover"
                  />
                )}
              </div>
              {isCurrentUser && (
                <div 
                  className="absolute bottom-1 right-1 bg-gray-200 rounded-full p-1.5 border border-white shadow-sm flex items-center justify-center text-black cursor-pointer active:scale-95 transition-transform"
                  onClick={(e) => {
                    e.stopPropagation();
                    profilePicInputRef.current?.click();
                  }}
                >
                  <Camera size={18} />
                </div>
              )}
            </div>
            <h1 className="text-2xl font-bold">{profileName}</h1>
            <p className="text-sm text-gray-600 font-semibold">{friendsCount} {friendsCount === 1 ? 'friend' : 'friends'}</p>
            {bio && <p className="text-sm mt-2 text-gray-800 text-center">{bio}</p>}

            <div className="flex gap-2 mt-4">
              {isCurrentUser ? (
                <>
                  <button className="bg-black text-white flex-1 py-1.5 rounded-lg font-semibold flex items-center justify-center gap-1.5 text-sm active:scale-95 transition-transform">
                    <Plus size={16} /> Add to story
                  </button>
                  <button
                    className="bg-gray-100 border border-black text-black flex-1 py-1.5 rounded-lg font-semibold flex items-center justify-center gap-1.5 text-sm active:scale-95 transition-transform"
                    onClick={onNavigateToEdit}
                  >
                    <Edit2 size={16} /> Edit profile
                  </button>
                </>
              ) : (
                <>
                  {friendStatus === 'none' && (
                     <button onClick={handleAddFriend} className="bg-black text-white flex-1 py-1.5 rounded-lg font-semibold flex items-center justify-center gap-1.5 text-sm active:scale-95 transition-transform transition-colors">
                       <UserPlus size={16} className="fill-white" /> Add Friend
                     </button>
                  )}
                  {friendStatus === 'sent' && (
                     <button onClick={handleCancelRequest} className="bg-gray-100 text-black flex-1 py-1.5 rounded-lg font-semibold flex items-center justify-center gap-1.5 text-sm active:scale-95 transition-transform border border-black">
                       <X size={16} /> Cancel Request
                     </button>
                  )}
                  {friendStatus === 'received' && (
                     <button onClick={() => setShowConfirmAction(true)} className="bg-black text-white flex-1 py-1.5 rounded-lg font-semibold flex items-center justify-center gap-1.5 text-sm active:scale-95 transition-transform">
                       <UserPlus size={16} className="fill-white" /> Accept
                     </button>
                  )}
                  {friendStatus === 'friends' && (
                     <button onClick={() => setShowConfirmAction(true)} className="bg-gray-100 text-black flex-1 py-1.5 rounded-lg font-semibold flex items-center justify-center gap-1.5 text-sm active:scale-95 transition-transform border border-black">
                       <UserCheck size={16} /> Friends
                     </button>
                  )}
                  <button
                    onClick={() => {
                        if (onMessage && viewUid) {
                            onMessage(viewUid);
                        }
                    }}
                    className="bg-gray-100 border border-black text-black flex-1 py-1.5 rounded-lg font-semibold flex items-center justify-center gap-1.5 text-sm active:scale-95 transition-transform"
                  >
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" opacity="0.8">
                       <path d="M12 2C6.477 2 2 6.03 2 11c0 2.82 1.488 5.341 3.824 6.964a9.92 9.92 0 01-1.34 3.32.33.33 0 00.383.473c2.25-.79 4.093-2.07 5.253-2.923A10.743 10.743 0 0012 20c5.523 0 10-4.03 10-9s-4.477-9-10-9z"/>
                    </svg> Message
                  </button>
                </>
              )}
              <button className="bg-gray-200 px-3 py-1.5 rounded-lg active:scale-95 transition-transform">
                <MoreHorizontal size={20} />
              </button>
            </div>
          </div>

          {/* Border */}
          <div className="border-b border-[#D1D5DC] mt-4"></div>

          {/* Tabs */}
          <div className="flex justify-around bg-white border-b border-[#D1D5DC]">
            {["Posts", "Photos", "Reels"].map((tab) => (
              <button
                key={tab}
                onClick={() => setActiveTab(tab)}
                className={`flex-1 py-4 px-2 text-[15px] transition-colors ${activeTab === tab ? "font-bold text-black bg-gray-100" : "text-gray-500 "}`}
              >
                {tab}
              </button>
            ))}
          </div>
          {activeTab === "Posts" && (
            <Posts onNavigateToCreatePost={onNavigateToCreatePost} viewUid={viewUid} />
          )}
          {activeTab === "Photos" && (
            <Photos viewUid={viewUid} />
          )}
        </>
      )}

      <input
        type="file"
        accept="image/*"
        ref={profilePicInputRef}
        onChange={handleProfilePicChange}
        className="hidden"
      />
      <input
        type="file"
        accept="image/*"
        ref={coverPicInputRef}
        onChange={handleCoverPicChange}
        className="hidden"
      />
    </div>
  );
}
