import React, { useEffect, useState, useRef } from "react";
import { MoreHorizontal, Trash, EyeOff, Play, Pause, Volume2, VolumeX, RotateCcw } from "lucide-react";
import PostActions from "./react";
import { ref, remove } from "firebase/database";
import { db } from "../lib/firebase";
import ProfessionalVideoPlayer from "../components/ProfessionalVideoPlayer";

export default function Bubble({ post, onCommentClick }: { post: any, onCommentClick?: () => void }) {

  const [preview, setPreview] = useState<any>(null);
  const [loadingPreview, setLoadingPreview] = useState(false);
  const [isExpanded, setIsExpanded] = useState(false);
  const [showSeeMore, setShowSeeMore] = useState(false);
  const textRef = useRef<HTMLDivElement>(null);
  
  const [showMenu, setShowMenu] = useState(false);
  const [isHidden, setIsHidden] = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const currentUserId = localStorage.getItem("uid") || "unknown";

  const deletePost = () => {
    setIsDeleting(true);
    setShowDeleteConfirm(false);
    import("firebase/database").then(({ ref, remove }) => {
      const dbRef = ref(db, `posts/${post.id}`);
      remove(dbRef).catch(console.error);
    });
  };

  const cancelDelete = (e: React.MouseEvent) => {
    e.stopPropagation();
    setShowDeleteConfirm(false);
  };

  useEffect(() => {
    const hidden = JSON.parse(localStorage.getItem('hiddenPosts') || '[]');
    if (hidden.includes(post.id)) {
      setIsHidden(true);
    }
  }, [post.id]);

  const [authorName, setAuthorName] = useState(post.accountName);
  const [authorPic, setAuthorPic] = useState(post.profilePic);

  useEffect(() => {
    import("firebase/database").then(({ ref, get }) => {
      get(ref(db, `users/${post.authorId}`)).then((snap) => {
        if (snap.exists()) {
          const u = snap.val();
          if (u.name) setAuthorName(u.name);
          if (u.profilePic && u.profilePic !== "null") setAuthorPic(u.profilePic);
          else if (u.profilePic === "null") setAuthorPic(null);
        }
      }).catch(() => {});
    });
  }, [post.authorId]);

  useEffect(() => {
    if (textRef.current) {
      if (textRef.current.scrollHeight > textRef.current.clientHeight + 2) {
        setShowSeeMore(true);
      }
    }
  }, [post.text]);

  useEffect(() => {
    if (post.linkUrl) {
      setLoadingPreview(true);
      fetch(`https://api.microlink.io?url=${encodeURIComponent(post.linkUrl)}`)
        .then((res) => res.json())
        .then((data) => {
          if (data.status === "success") {
            setPreview(data.data);
          }
          setLoadingPreview(false);
        })
        .catch((err) => {
          console.error("Failed to fetch preview", err);
          setLoadingPreview(false);
        });
    }
  }, [post.linkUrl]);

  if (isHidden) return null;

  const hidePost = () => {
    const hidden = JSON.parse(localStorage.getItem('hiddenPosts') || '[]');
    hidden.push(post.id);
    localStorage.setItem('hiddenPosts', JSON.stringify(hidden));
    setIsHidden(true);
    setShowMenu(false);
  };

  const handleMediaClick = (
    e: React.MouseEvent,
    type: "image" | "embed",
    url: string,
  ) => {
    e.preventDefault();
    e.stopPropagation();
    window.dispatchEvent(
      new CustomEvent("openPreview", {
        detail: { type, url, caption: post.text || preview?.title, authorName: authorName, authorPic: authorPic },
      }),
    );
  };

  const handlePostMediaClick = (e: React.MouseEvent, url: string) => {
    e.preventDefault();
    e.stopPropagation();
    window.dispatchEvent(
      new CustomEvent("openPreview", {
        detail: {
          type: "image",
          url,
          caption: post.text,
          authorName: authorName,
          authorPic: authorPic,
          mediaArray: post.mediaFiles?.filter((m: any) => m.type && (m.type.startsWith('image') || m.type.startsWith('photo'))).map((m: any) => ({ ...m, url: m.url || "" })),
          initialIndex: post.mediaFiles?.filter((m: any) => m.type && (m.type.startsWith('image') || m.type.startsWith('photo'))).findIndex((m: any) => m.url === url) || 0
        }
      })
    );
  };

  if (post.isUploading || isDeleting) {
    return (
      <div className="bg-[#1F1F1F] p-4 mb-4 animate-[pulse_1.5s_ease-in-out_infinite] w-[calc(100%-1rem)] border border-[#C0C0C0] rounded-xl mx-2 overflow-hidden shadow-sm relative pointer-events-none">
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
        </div>
        <div className="w-full h-48 bg-[#333333] rounded-lg mb-4"></div>
        <div className="flex justify-between items-center px-2">
          <div className="w-16 h-6 bg-[#333333] rounded"></div>
          <div className="w-16 h-6 bg-[#333333] rounded"></div>
          <div className="w-8 h-8 bg-[#333333] rounded-full"></div>
        </div>
        {post.isUploading && (
          <div className="absolute inset-0 z-50 bg-[#1F1F1F]/60 flex flex-col items-center justify-center backdrop-blur-sm rounded-xl">
            <div className="w-10 h-10 border-4 border-[#333333] border-t-[#C0C0C0] rounded-full animate-spin"></div>
            <div className="text-[#C0C0C0] text-xs mt-3 font-semibold tracking-wider">UPLOADING...</div>
          </div>
        )}
      </div>
    );
  }

  return (
    <div className={`bg-[#1F1F1F] mb-4 border border-[#C0C0C0] shadow-sm bubble-enter overflow-hidden w-[calc(100%-1rem)] mx-2 rounded-xl relative`}>
      {/* User Info */}
      <div className="p-3 flex items-center justify-between relative">
        <div className="flex items-center gap-2 cursor-pointer group" onClick={() => !post.isUploading && window.dispatchEvent(new CustomEvent("openProfile", { detail: { uid: post.authorId, name: authorName, pic: authorPic } }))}>
          <div className="w-7 h-7 rounded-full bg-[#1F1F1F] border border-[#C0C0C0] overflow-hidden relative shadow-sm">
            {authorPic ? (
              <img
                src={authorPic || undefined}
                alt="Profile"
                className="w-full h-full object-cover"
              />
            ) : (
              <div className="w-full h-full flex items-center justify-center text-[#C0C0C0] text-xs font-bold border border-[#C0C0C0] rounded-full">
                {authorName
                  ? authorName.charAt(0).toUpperCase()
                  : ""}
              </div>
            )}
          </div>
          <div>
            <div className="font-semibold text-[14px] leading-tight text-[#E0E0E0] group-hover:underline">
              {authorName || ""}
            </div>
            <div className="text-[11px] text-[#A0A0A0] text-left mt-0.5">
              {new Date(post.createdAt || post.timestamp).toLocaleString([], {
                hour12: true,
                dateStyle: "short",
                timeStyle: "short",
              })}
            </div>
          </div>
        </div>
        <button 
          className="text-[#C0C0C0]  p-2 rounded-full transition-colors relative z-10 hover:bg-[#333333]"
          onClick={() => setShowMenu(!showMenu)}
          disabled={post.isUploading}
        >
          <MoreHorizontal size={18} />
        </button>

        {showMenu && (
          <>
            <div className="fixed inset-0 z-40" onClick={() => setShowMenu(false)}></div>
            <div className="absolute right-3 top-12 bg-[#1F1F1F] shadow-none rounded-lg border border-[#333333] py-2 z-50 w-48">
              <button onClick={hidePost} className="w-full flex items-center gap-3 px-4 py-3  text-left transition-colors cursor-pointer">
                <EyeOff size={18} className="text-[#C0C0C0]" />
                <span className="text-sm font-semibold text-[#C0C0C0]">Hide post</span>
              </button>
              {post.authorId === currentUserId && (
                <button onClick={() => { setShowMenu(false); setShowDeleteConfirm(true); }} className="w-full flex items-center gap-3 px-4 py-3  text-left transition-colors cursor-pointer">
                  <Trash size={18} className="text-red-500" />
                  <span className="text-sm font-semibold text-red-500">Remove post</span>
                </button>
              )}
            </div>
          </>
        )}
      </div>

      {showDeleteConfirm && (
        <div className="absolute inset-0 z-50 bg-black/60 backdrop-blur-[2px] flex items-center justify-center p-4 transition-all" onClick={() => setShowDeleteConfirm(false)}>
          <div className="bg-[#1F1F1F] rounded-2xl p-6 w-full max-w-[280px] flex flex-col items-center gap-1 shadow-2xl animate-in fade-in zoom-in-95 duration-200 border border-[#333333]" onClick={e => e.stopPropagation()}>
            <div className="w-12 h-12 rounded-full bg-red-500/10 flex items-center justify-center mb-2">
               <Trash size={24} className="text-red-500" />
            </div>
            <h3 className="font-bold text-[19px] text-white">Delete post</h3>
            <p className="text-[14px] text-gray-400 text-center mb-6 leading-tight">Are you sure you delete this post now?</p>
            <div className="flex w-full mt-2 border-t border-[#333333] pt-4">
              <button onClick={cancelDelete} className="flex-1 text-[#C0C0C0] font-semibold text-[16px] hover:text-white transition-colors py-1">No</button>
              <div className="w-[1px] bg-[#333333] mx-2"></div>
              <button onClick={deletePost} className="flex-1 text-red-500 font-bold text-[16px] hover:text-red-400 transition-colors py-1">Yes</button>
            </div>
          </div>
        </div>
      )}

      {post.text && (
        <div className="px-3 pb-2 text-[15px]" dir="auto">
          <div 
            ref={textRef}
            className={`whitespace-pre-wrap break-words ${!isExpanded ? 'line-clamp-4' : ''}`}
            onClick={() => {
              if (showSeeMore) setIsExpanded(!isExpanded);
            }}
            style={{ cursor: showSeeMore ? 'pointer' : 'default' }}
          >
            {post.text}
          </div>
          {showSeeMore && !isExpanded && (
            <button 
              className="text-[#C0C0C0] font-semibold hover:underline mt-1 focus:outline-none"
              onClick={() => setIsExpanded(true)}
            >
              See more...
            </button>
          )}
          {showSeeMore && isExpanded && (
            <button 
              className="text-[#C0C0C0] font-semibold hover:underline mt-1 focus:outline-none"
              onClick={() => setIsExpanded(false)}
            >
              See less
            </button>
          )}
        </div>
      )}

      {post.mediaFiles && post.mediaFiles.length > 0 && post.mediaFiles[0].type?.startsWith('video') && (
        <div className="w-full relative mt-2 px-2">
           <ProfessionalVideoPlayer 
             src={post.mediaFiles[0].url} 
             postId={post.id} 
             autoPlayInView={true}
             onDoubleClick={(e, state) => {
                e.stopPropagation();
                e.preventDefault();
                window.dispatchEvent(new CustomEvent("openPreview", { detail: { 
                   type: "video", 
                   url: post.mediaFiles[0].url,
                   initialTime: state?.currentTime ?? 0,
                   initialMuted: state?.isMuted ?? false,
                   initialPlaying: state?.isPlaying ?? true
                } }));
             }}
           />
        </div>
      )}

      {post.mediaFiles && post.mediaFiles.length > 0 && post.mediaFiles[0].type?.startsWith('image') && (
        <div className={`mt-2 px-2`}>
          <div className={`grid gap-[2px] bg-[#1F1F1F] border border-[#C0C0C0] rounded-lg overflow-hidden ${
            post.mediaFiles.length === 1 ? 'grid-cols-1' :
            post.mediaFiles.length === 2 ? 'grid-cols-2' :
            post.mediaFiles.length === 3 ? 'grid-cols-2' :
            post.mediaFiles.length === 4 ? 'grid-cols-2' : 
            'grid-cols-6'
          }`}>
            {post.mediaFiles.slice(0, 5).map((media: any, idx: number) => {
              const count = post.mediaFiles.length;
              const extra = count - 5;
              
              let gridClasses = "w-full overflow-hidden relative cursor-pointer active:opacity-80 transition-opacity bg-[#1F1F1F]";
              if (count === 3 && idx === 0) gridClasses += " col-span-2";
              if (count >= 5) {
                if (idx < 2) gridClasses += " col-span-3 h-[200px]"; // top row
                else gridClasses += " col-span-2 h-[200px]"; // bottom row
              } else if (count === 1) {
                gridClasses += " max-h-[500px] min-h-[300px]";
              } else {
                gridClasses += " h-[300px]";
              }

              return (
                <div
                  key={idx}
                  className={gridClasses}
                  onClick={(e) => handlePostMediaClick(e, media.url)}
                >
                  <div className="absolute inset-0 animate-pulse bg-[#333333] z-0" />
                  <img
                    src={media.url || undefined}
                    alt="Post content"
                    loading="lazy"
                    decoding="async"
                    className="w-full h-full object-cover relative z-10 transition-opacity duration-300 opacity-0 bg-[#1F1F1F]"
                    onLoad={(e) => {
                      (e.currentTarget as HTMLImageElement).classList.remove('opacity-0');
                      (e.currentTarget as HTMLImageElement).classList.add('opacity-100');
                      if (e.currentTarget.previousElementSibling) {
                        (e.currentTarget.previousElementSibling as HTMLElement).style.display = 'none';
                      }
                    }}
                    onError={(e) => {
                      const target = e.currentTarget as HTMLImageElement;
                      if (!target.dataset.failed) {
                        target.dataset.failed = 'true';
                        target.src = 'data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHdpZHRoPSIxIiBoZWlnaHQ9IjEiPjxyZWN0IHdpZHRoPSIxIiBoZWlnaHQ9IjEiIGZpbGw9IiNlNWU3ZWIiLz48L3N2Zz4=';
                        target.classList.remove('opacity-0');
                        target.classList.add('opacity-100');
                        if (target.previousElementSibling) {
                          (target.previousElementSibling as HTMLElement).style.display = 'none';
                        }
                      }
                    }}
                  />
                  {count >= 5 && idx === 4 && extra > 0 && (
                    <div className="absolute inset-0 bg-black/50 flex items-center justify-center text-white text-3xl font-bold z-20">
                      +{extra}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {post.linkUrl && loadingPreview && (
        <div className="px-3 pb-2 text-sm text-[#C0C0C0]">
          Loading preview... {post.linkUrl}
        </div>
      )}
      {post.linkUrl &&
        !loadingPreview &&
        !preview &&
        !post.text && (
          <div className="px-3 pb-2 text-blue-600 break-all text-sm">
            <a
              href={post.linkUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="hover:underline"
            >
              {post.linkUrl}
            </a>
          </div>
        )}

      {post.linkUrl && preview && (
        <div className="px-2 mt-2">
          <div className="block w-full flex flex-col text-[#C0C0C0] no-underline border border-[#C0C0C0] rounded-lg overflow-hidden bg-[#1F1F1F]">
            
            {preview.video?.url ? (
               <ProfessionalVideoPlayer 
                 src={preview.video.url} 
                 postId={`${post.id}_link`} 
                 autoPlayInView={true}
                 onDoubleClick={(e, state) => {
                    e.stopPropagation();
                    e.preventDefault();
                    window.dispatchEvent(new CustomEvent("openPreview", { detail: { 
                       type: "video", 
                       url: preview.video.url,
                       initialTime: state?.currentTime ?? 0,
                       initialMuted: state?.isMuted ?? false,
                       initialPlaying: state?.isPlaying ?? true
                    } }));
                 }}
               />
            ) : preview.image?.url ? (
              <div
                className="w-full bg-[#1F1F1F] overflow-hidden flex flex-col cursor-pointer active:opacity-80 transition-opacity relative min-h-[200px]"
                onClick={(e) => handleMediaClick(e, "image", preview.image.url)}
              >
                <div className="absolute inset-0 animate-pulse bg-[#333333] z-0" />
                <img
                  src={preview.image.url || undefined}
                  alt="Post content"
                  loading="lazy"
                  decoding="async"
                  className="w-full object-cover max-h-[500px] transition-opacity duration-300 opacity-0 bg-[#1F1F1F] relative z-10"
                  onLoad={(e) => {
                    (e.currentTarget as HTMLImageElement).classList.remove('opacity-0');
                    (e.currentTarget as HTMLImageElement).classList.add('opacity-100');
                    if (e.currentTarget.previousElementSibling) {
                      (e.currentTarget.previousElementSibling as HTMLElement).style.display = 'none';
                    }
                  }}
                  onError={(e) => {
                    const target = e.currentTarget as HTMLImageElement;
                    if (!target.dataset.failed) {
                      target.dataset.failed = 'true';
                      target.src = 'data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHdpZHRoPSIxIiBoZWlnaHQ9IjEiPjxyZWN0IHdpZHRoPSIxIiBoZWlnaHQ9IjEiIGZpbGw9IiNlNWU3ZWIiLz48L3N2Zz4=';
                      target.classList.remove('opacity-0');
                      target.classList.add('opacity-100');
                      if (target.previousElementSibling) {
                        (target.previousElementSibling as HTMLElement).style.display = 'none';
                      }
                    }
                  }}
                />
              </div>
            ) : null}
            
            {(!preview.video?.url && !preview.image?.url) && (
              <a
                  href={post.linkUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="block w-full bg-[#1F1F1F] p-3 border-t border-[#C0C0C0] transition-colors"
              >
                  <div className="text-[#C0C0C0] text-xs uppercase tracking-wider mb-1 opacity-80">
                  {new URL(post.linkUrl).hostname}
                  </div>
                  <div className="font-semibold text-[15px] line-clamp-2 text-[#C0C0C0]">
                  {preview.title || post.linkUrl}
                  </div>
              </a>
            )}
          </div>
        </div>
      )}

      <PostActions post={post} onCommentClick={onCommentClick} />
    </div>
  );
}
