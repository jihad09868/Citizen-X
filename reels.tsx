import React, { useState, useEffect, useRef } from "react";
import { ArrowLeft, MoreHorizontal, MessageCircle, Heart, Share2 } from "lucide-react";
import { ref, onValue, get, set, remove } from "firebase/database";
import { db } from "../lib/firebase";
import { resolveMediaUrls } from "../lib/telegram";
import "./reels.css";

export default function Reels({
  onBack,
  onNavigateToProfile
}: {
  onBack: () => void;
  onNavigateToProfile: () => void;
}) {
  const [reels, setReels] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchReels = async () => {
      try {
        const snapshot = await get(ref(db, 'posts'));
        const data = snapshot.val();
        if (data) {
          let postsList = Object.keys(data).map(key => ({
            ...data[key],
            id: key
          })).sort((a, b) => b.timestamp - a.timestamp);
          
          let reelsList = postsList.filter(post => 
            post.mediaFiles && post.mediaFiles.some((m: any) => m.type && m.type.startsWith('video'))
          );

          for (let post of reelsList) {
             if (post.mediaFiles) {
                post.mediaFiles = await resolveMediaUrls(post.mediaFiles);
             }
          }
          setReels(reelsList);
        }
        setLoading(false);
      } catch (e) {
        console.error(e);
        setLoading(false);
      }
    };
    fetchReels();
  }, []);

  return (
    <div className="fixed inset-0 bg-black z-[100] flex flex-col animate-[fade-in_0.2s_ease-out]">
      <div className="absolute top-0 left-0 right-0 z-10 flex items-center p-4 bg-gradient-to-b from-black/60 to-transparent">
        <ArrowLeft size={28} className="text-white cursor-pointer" onClick={onBack} />
        <h1 className="text-white text-lg font-semibold ml-4">Reels</h1>
      </div>

      <div className="flex-1 overflow-y-auto snap-y snap-mandatory [&::-webkit-scrollbar]:hidden w-full h-full relative">
        {loading ? (
          <div className="w-full h-full flex items-center justify-center">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-white"></div>
          </div>
        ) : reels.length === 0 ? (
          <div className="w-full h-full flex items-center justify-center flex-col gap-3">
             <div className="text-white/50 text-lg">No reels found.</div>
             <p className="text-white/40 text-sm">Upload a video to see it here.</p>
          </div>
        ) : (
          reels.map((reel) => (
            <ReelItem key={reel.id} reel={reel} onNavigateToProfile={onNavigateToProfile} />
          ))
        )}
      </div>
    </div>
  );
}

function ReelItem({ reel, onNavigateToProfile }: { reel: any, onNavigateToProfile: () => void }) {
  const videoUrl = reel.mediaFiles?.find((m: any) => m.type && m.type.startsWith('video'))?.url;
  const [isPlaying, setIsPlaying] = useState(true);
  const [showMenu, setShowMenu] = useState(false);
  const videoRef = useRef<HTMLVideoElement>(null);

  const currentUserId = localStorage.getItem("uid") || "unknown";
  const likesMap = reel.reactions || {};
  const isLiked = !!likesMap[currentUserId];
  const likesCount = Object.keys(likesMap).length;
  const commentsCount = reel.comments ? Object.keys(reel.comments).length : 0;

  const toggleLike = async () => {
    if (isLiked) {
      await remove(ref(db, `posts/${reel.id}/reactions/${currentUserId}`));
    } else {
      await set(ref(db, `posts/${reel.id}/reactions/${currentUserId}`), { type: "like", timestamp: Date.now() });
    }
  };

  const togglePlay = () => {
    if (videoRef.current) {
      if (isPlaying) {
        videoRef.current.pause();
      } else {
        videoRef.current.play();
      }
      setIsPlaying(!isPlaying);
    }
  };

  return (
    <div className="w-full h-full snap-start snap-always relative bg-black flex items-center justify-center max-w-full overflow-hidden">
      {videoUrl ? (
        <video
          ref={videoRef}
          src={videoUrl}
          className="w-full h-full object-cover cursor-pointer"
          loop
          autoPlay
          muted={false}
          playsInline
          onClick={togglePlay}
        />
      ) : (
        <div className="text-white">Video parsing error</div>
      )}

      {/* Play/Pause indicator */}
      {!isPlaying && (
        <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
          <div className="w-16 h-16 bg-black/40 rounded-full flex items-center justify-center backdrop-blur-sm">
            <div className="w-0 h-0 border-t-[12px] border-t-transparent border-l-[20px] border-l-white border-b-[12px] border-b-transparent ml-2"></div>
          </div>
        </div>
      )}

      <div className="absolute bottom-0 left-0 right-0 p-4 bg-gradient-to-t from-black/80 via-black/40 to-transparent flex items-end justify-between z-10 pointers-none-children">
        <div className="flex flex-col gap-2 flex-1 pr-12">
          <div className="flex items-center gap-2" onClick={onNavigateToProfile}>
            <img 
              src={reel.profilePic || "https://upload.wikimedia.org/wikipedia/commons/8/89/Portrait_Placeholder.png"} 
              className="w-10 h-10 rounded-full object-cover border border-white/20"
            />
            <span className="text-white font-semibold shadow-sm">{reel.accountName || "Unknown"}</span>
            <button className="ml-2 text-white border border-white rounded-md px-3 py-1 font-medium text-xs   transition-colors">
              Follow
            </button>
          </div>
          {reel.text && (
            <p className="text-white line-clamp-2 text-sm drop-shadow-md">
              {reel.text}
            </p>
          )}
        </div>

        <div className="flex flex-col items-center gap-5 pb-4 pointer-events-auto">
          <button className="flex flex-col items-center gap-1 active:scale-90 transition-transform" onClick={toggleLike}>
            <div className={`p-2 rounded-full bg-black/20 backdrop-blur-sm ${isLiked ? 'text-red-500' : 'text-white'}`}>
               <Heart size={26} className={isLiked ? "fill-red-500" : ""} />
            </div>
            <span className="text-white text-xs drop-shadow-md">
                {likesCount}
            </span>
          </button>
          <button className="flex flex-col items-center gap-1 active:scale-90 transition-transform">
            <div className="p-2 rounded-full bg-black/20 backdrop-blur-sm text-white">
               <MessageCircle size={26} className="fill-white/20" />
            </div>
            <span className="text-white text-xs drop-shadow-md">{commentsCount}</span>
          </button>
          <button className="flex flex-col items-center gap-1 active:scale-90 transition-transform">
            <div className="p-2 rounded-full bg-black/20 backdrop-blur-sm text-white">
               <Share2 size={26} />
            </div>
            <span className="text-white text-xs drop-shadow-md">Share</span>
          </button>
          <button className="flex flex-col items-center gap-1 active:scale-90 transition-transform">
             <MoreHorizontal size={24} className="text-white drop-shadow-md" />
          </button>
        </div>
      </div>
    </div>
  );
}
