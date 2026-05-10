import React, { useState, useEffect } from "react";
import { ArrowLeft, Link as LinkIcon, X, Loader2, Image as ImageIcon } from "lucide-react";
import { ref, push, set } from "firebase/database";
import { db } from "./lib/firebase";
import { uploadToTelegram } from "./lib/telegram";
import ProfessionalVideoPlayer from "./components/ProfessionalVideoPlayer";

export default function CreatePost({ onBack }: { onBack: () => void }) {
  const [loading, setLoading] = useState(true);
  const [text, setText] = useState("");
  const [showUrlModal, setShowUrlModal] = useState(false);
  const [urlInput, setUrlInput] = useState("");
  const [linkUrl, setLinkUrl] = useState("");
  const [generatedText, setGeneratedText] = useState("");
  const [profilePic, setProfilePic] = useState<string | null>(null);
  const [isSavingUrl, setIsSavingUrl] = useState(false);
  
  const [fetchingPreview, setFetchingPreview] = useState(false);
  const [previewData, setPreviewData] = useState<any>(null);

  const [mediaFiles, setMediaFiles] = useState<{type: 'image' | 'video', url: string, telegram_file_id?: string}[]>([]);
  const [isUploading, setIsUploading] = useState(false);

  useEffect(() => {
    const pic = localStorage.getItem("profilePic");
    setProfilePic(pic === "null" ? null : pic);
    const timer = setTimeout(() => {
      setLoading(false);
    }, 800);
    return () => clearTimeout(timer);
  }, []);

  useEffect(() => {
    if (linkUrl) {
      setFetchingPreview(true);
      fetch(`https://api.microlink.io?url=${encodeURIComponent(linkUrl)}`)
        .then(res => res.json())
        .then(data => {
          if (data.status === "success") {
            setPreviewData(data.data);
            const newText = data.data.description || data.data.title || "Shared a link";
            setText((prev) => {
              if (!prev) {
                setGeneratedText(newText);
                return newText;
              }
              return prev;
            });
          }
          setFetchingPreview(false);
        })
        .catch(() => {
          setFetchingPreview(false);
        });
    } else {
      setPreviewData(null);
    }
  }, [linkUrl]);

  const handlePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      const files = Array.from(e.target.files);
      if (files.length > 20) {
        alert("You can only upload up to 20 photos at once.");
        files.length = 20;
      }
      
      const newMedia = await Promise.all(
        files.map(
          (file) =>
            new Promise<{ type: "image" | "video"; url: string }>((resolve) => {
              const reader = new FileReader();
              reader.onload = (e) => {
                if (file.type.startsWith("video/")) {
                   resolve({ type: "video" as const, url: e.target?.result as string });
                   return;
                }
                const img = new Image();
                img.onload = () => {
                  const canvas = document.createElement("canvas");
                  const MAX_WIDTH = 1200;
                  const MAX_HEIGHT = 1200;
                  let width = img.width;
                  let height = img.height;
                  
                  if (width > height) {
                    if (width > MAX_WIDTH) {
                      height *= MAX_WIDTH / width;
                      width = MAX_WIDTH;
                    }
                  } else {
                    if (height > MAX_HEIGHT) {
                      width *= MAX_HEIGHT / height;
                      height = MAX_HEIGHT;
                    }
                  }
                  
                  canvas.width = width;
                  canvas.height = height;
                  const ctx = canvas.getContext("2d");
                  ctx?.drawImage(img, 0, 0, width, height);
                  const dataUrl = canvas.toDataURL("image/jpeg", 0.8);
                  resolve({ type: "image" as const, url: dataUrl });
                };
                img.src = e.target?.result as string;
              };
              reader.readAsDataURL(file);
            })
        )
      );

      setMediaFiles(newMedia as any);
      setLinkUrl("");
      setPreviewData(null);
    }
  };

  const handleSaveUrl = () => {
    if (!urlInput) return;
    setIsSavingUrl(true);
    setTimeout(() => {
      setIsSavingUrl(false);
      setLinkUrl(urlInput);
      setShowUrlModal(false);
      setUrlInput("");
      setMediaFiles([]);
    }, 500);
  };

  const handlePost = async () => {
    setIsUploading(true);
    let finalMediaFiles = [...mediaFiles];
    
    const uid = localStorage.getItem("uid") || "unknown";
    const { ref, push, set } = await import("firebase/database");
    const postRef = push(ref(db, 'posts'));
    
    const tempPost = {
      id: postRef.key as string,
      text: text, 
      linkUrl,
      mediaFiles: [...finalMediaFiles], // clone for local preview
      profilePic,
      authorId: uid,
      accountName: localStorage.getItem("profileName") || "",
      createdAt: new Date().toISOString(),
      timestamp: Date.now(),
      isUploading: true
    };
    
    // dispatch to show bubble immediately in Home
    window.dispatchEvent(new CustomEvent("newPendingPost", { detail: tempPost }));
    
    // close CreatePost screen immediately!
    onBack();

    // Upload media to telegram to optimize RTDB size
    for (let i = 0; i < finalMediaFiles.length; i++) {
       if (finalMediaFiles[i].url.startsWith("data:")) {
           // use appropriate extension based on type
           const ext = finalMediaFiles[i].type === 'video' ? 'mp4' : 'png';
           const fileId = await uploadToTelegram(finalMediaFiles[i].url, `upload_${Date.now()}.${ext}`);
           if (fileId) {
               finalMediaFiles[i].telegram_file_id = fileId;
               finalMediaFiles[i].url = ""; // clear base64 from db payload
           }
       }
    }

    const newPost = {
      ...tempPost,
      mediaFiles: finalMediaFiles
    };
    delete (newPost as any).isUploading;
    
    await set(postRef, newPost);
    
    // Notify completion
    window.dispatchEvent(new CustomEvent("pendingPostComplete", { detail: newPost.id }));
    window.dispatchEvent(new Event("postsUpdated"));
  };

  if (loading) {
    return (
      <div className="bg-white min-h-[100dvh] w-full flex flex-col relative z-50 overflow-hidden">
        <style>{`
                  @keyframes progressBar {
                    0% { width: 0%; }
                    100% { width: 100%; }
                  }
                  .animate-progress {
                    animation: progressBar 0.5s ease-out forwards;
                  }
                  @keyframes pulseAuth {
                    0%, 100% { opacity: 1; }
                    50% { opacity: .5; }
                  }
                  .animate-pulse-auth {
                    animation: pulseAuth 2s cubic-bezier(0.4, 0, 0.6, 1) infinite;
                  }
                `}</style>
        <div className="h-[6px] w-full bg-gray-200">
          <div className="h-full bg-[#C0C0C0] animate-progress"></div>
        </div>
        <div className="p-3 flex items-center gap-3 border-b border-gray-200">
          <div className="w-6 h-6 bg-gray-300 rounded-full animate-pulse-auth"></div>
          <div className="flex-1 bg-gray-300 h-5 rounded animate-pulse-auth"></div>
          <div className="w-10 h-5 bg-gray-300 rounded animate-pulse-auth"></div>
        </div>
        <div className="p-4 flex items-center gap-3">
          <div className="w-10 h-10 bg-gray-300 rounded animate-pulse-auth"></div>
          <div className="w-32 h-4 bg-gray-300 rounded animate-pulse-auth"></div>
        </div>
        <div className="p-4">
          <div className="w-full h-8 bg-gray-300 rounded animate-pulse-auth mb-3"></div>
          <div className="w-3/4 h-8 bg-gray-300 rounded animate-pulse-auth"></div>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-white min-h-[100dvh] w-full flex flex-col z-50">
      <style>{`
                  @keyframes slideUpCenter {
                    from { opacity: 0; transform: scale(0.95); }
                    to { opacity: 1; transform: scale(1); }
                  }
                  .animate-slide-up-center {
                    animation: slideUpCenter 0.2s ease-out forwards;
                  }
                `}</style>

      {/* Top Bar */}
      <div className="sticky top-0 bg-white p-3 flex items-center z-40 border-b border-gray-200 justify-between">
        <div className="flex items-center gap-3">
          <button
            onClick={onBack}
            className="active:scale-95 transition-transform p-1"
          >
            <ArrowLeft size={24} />
          </button>
          <span className="font-semibold text-lg">Create post</span>
        </div>
        <button
          onClick={handlePost}
          disabled={(!text && !linkUrl && mediaFiles.length === 0) || isUploading}
          className={`font-semibold flex items-center gap-1 ${text || linkUrl || mediaFiles.length > 0 ? "text-black active:scale-95 transition-transform" : "text-gray-400"}`}
        >
          {isUploading && <Loader2 size={16} className="animate-spin" />}
          POST
        </button>
      </div>

      {/* User Info */}
      <div className="p-4 flex items-center gap-3">
        <div className="w-12 h-12 bg-gray-200 overflow-hidden flex items-center justify-center rounded-full">
          {profilePic ? (
            <img
              src={profilePic || undefined}
              alt="Profile"
              className="w-full h-full object-cover"
            />
          ) : (
            <span className="text-gray-500">{(localStorage.getItem("profileName") || "").charAt(0).toUpperCase()}</span>
          )}
        </div>
      </div>

      {/* Input Area */}
      <div className="px-4 flex-[1_1_auto] flex flex-col overflow-y-auto [&::-webkit-scrollbar]:hidden [-ms-overflow-style:none] [scrollbar-width:none]">
        <textarea
          ref={(val) => {
            if (val) {
              val.style.height = "auto";
              val.style.height = val.scrollHeight + "px";
            }
          }}
          className="w-full text-[17px] leading-relaxed outline-none resize-none placeholder-gray-500 bg-transparent min-h-[100px] mb-4 overflow-hidden"
          placeholder="What's on your mind?"
          dir="auto"
          value={text}
          onChange={(e) => {
            setText(e.target.value);
            e.target.style.height = "auto";
            e.target.style.height = e.target.scrollHeight + "px";
          }}
          rows={3}
          autoFocus
        />

        {mediaFiles.length > 0 && (
          <div className="mt-auto -mx-4 border-t border-gray-200 overflow-hidden bg-black relative shrink-0">
            <button
              className="absolute top-2 right-2 p-1.5 bg-black/60 rounded-full active:scale-95 transition-transform z-10"
              onClick={() => { 
                setMediaFiles([]); 
              }}
            >
              <X size={16} className="text-white" />
            </button>
            
            <div className="flex overflow-x-auto snap-x snap-mandatory [&::-webkit-scrollbar]:hidden [-ms-overflow-style:none] [scrollbar-width:none]">
              {mediaFiles.map((media, idx) => (
                <div 
                  key={idx} 
                  className="w-full flex-none snap-center relative"
                >
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      setMediaFiles(prev => prev.filter((_, i) => i !== idx));
                    }}
                    className="absolute top-2 right-2 z-30 w-8 h-8 bg-black/60 rounded-full flex items-center justify-center backdrop-blur-sm hover:scale-105 active:scale-95 transition-transform"
                  >
                    <X size={16} className="text-white" />
                  </button>
                  <div
                    onClick={() => {
                      window.dispatchEvent(new CustomEvent("openPreview", { detail: { 
                        type: media.type === 'video' ? 'video' : 'image', 
                        url: media.url, 
                        caption: text, 
                        authorName: localStorage.getItem("profileName") || "", 
                        authorPic: profilePic,
                        mediaArray: mediaFiles.filter((m: any) => m.type === media.type),
                        initialIndex: mediaFiles.filter((m: any) => m.type === media.type).findIndex((m: any) => m.url === media.url) || 0
                      } }));
                    }}
                  >
                    {media.type === 'video' ? (
                       <ProfessionalVideoPlayer
                         src={media.url}
                         className="w-full relative min-h-[200px]"
                         autoPlay={true}
                         cornerRounded={true}
                       />
                    ) : (
                      <img src={media.url || undefined} alt={`Preview ${idx}`} loading="lazy" decoding="async" className="w-full h-auto max-h-[80vh] object-cover transition-opacity duration-300 opacity-0 bg-gray-200" onLoad={(e) => { (e.currentTarget as HTMLImageElement).classList.remove('opacity-0'); (e.currentTarget as HTMLImageElement).classList.add('opacity-100'); }} onError={(e) => { const target = e.currentTarget as HTMLImageElement; if (!target.dataset.failed) { target.dataset.failed = 'true'; target.src = 'data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHdpZHRoPSIxIiBoZWlnaHQ9IjEiPjxyZWN0IHdpZHRoPSIxIiBoZWlnaHQ9IjEiIGZpbGw9IiNlNWU3ZWIiLz48L3N2Zz4='; target.classList.remove('opacity-0'); target.classList.add('opacity-100'); } }} />
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {linkUrl && (
          <div className="mt-auto -mx-4 border-t border-gray-200 overflow-hidden bg-black relative shrink-0">
            <button
              className="absolute top-2 right-2 p-1.5 bg-black/60 rounded-full active:scale-95 transition-transform z-10"
              onClick={() => { 
                setLinkUrl(""); 
                setPreviewData(null); 
                setText((prev) => {
                  if (prev === generatedText) {
                    setGeneratedText("");
                    return "";
                  }
                  return prev;
                });
              }}
            >
              <X size={16} className="text-white" />
            </button>
            {fetchingPreview ? (
              <div className="h-48 flex items-center justify-center bg-gray-100">
                 <Loader2 className="animate-spin text-gray-500" size={24} />
              </div>
            ) : previewData ? (
              <div className="flex flex-col cursor-pointer" onClick={() => window.dispatchEvent(new CustomEvent("openPreview", { detail: { type: "image", url: previewData.image.url, caption: previewData.title, authorName: localStorage.getItem("profileName") || "", authorPic: profilePic } }))}>
                {previewData.image?.url && (
                    <img src={previewData.image.url || undefined} alt="Preview" loading="lazy" decoding="async" className="w-full h-auto max-h-[80vh] object-cover transition-opacity duration-300 opacity-0 bg-gray-200" onLoad={(e) => { (e.currentTarget as HTMLImageElement).classList.remove('opacity-0'); (e.currentTarget as HTMLImageElement).classList.add('opacity-100'); }} onError={(e) => { const target = e.currentTarget as HTMLImageElement; if (!target.dataset.failed) { target.dataset.failed = 'true'; target.src = 'data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHdpZHRoPSIxIiBoZWlnaHQ9IjEiPjxyZWN0IHdpZHRoPSIxIiBoZWlnaHQ9IjEiIGZpbGw9IiNlNWU3ZWIiLz48L3N2Zz4='; target.classList.remove('opacity-0'); target.classList.add('opacity-100'); } }} />
                )}
              </div>
            ) : (
                <div className="p-3">
                   <div className="text-sm font-semibold text-gray-800 break-all pr-6">
                     {linkUrl}
                   </div>
                </div>
            )}
          </div>
        )}
      </div>

      {/* Share Post Button */}
      {!linkUrl && mediaFiles.length === 0 && (
        <div className="p-4 border-t border-gray-200 flex flex-col gap-3">
          <button
            className="flex items-center gap-3 active:scale-[0.98] transition-transform w-full"
            onClick={() => document.getElementById('photo-upload')?.click()}
          >
            <ImageIcon size={24} className="text-green-600" />
            <span className="text-gray-700 font-medium">Photos / Video</span>
            <input 
              id="photo-upload" 
              type="file" 
              multiple 
              accept="image/*,video/*" 
              className="hidden" 
              onChange={handlePhotoUpload} 
            />
          </button>
          
          <button
            className="flex items-center gap-3 active:scale-[0.98] transition-transform w-full border-t border-gray-100 pt-3"
            onClick={() => setShowUrlModal(true)}
          >
            <LinkIcon size={24} className="text-blue-500" />
            <span className="text-gray-700 font-medium">Share link</span>
          </button>
        </div>
      )}

      {/* URL Modal */}
      {showUrlModal && (
        <div className="fixed inset-0 bg-black/40 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-xl w-full max-w-sm overflow-hidden animate-slide-up-center flex flex-col">
            <div className="p-4 border-b border-gray-200 flex justify-between items-center">
              <h2 className="font-semibold text-lg">Add URL</h2>
              <button
                onClick={() => setShowUrlModal(false)}
                className="p-1 active:scale-95 transition-transform"
              >
                <X size={20} />
              </button>
            </div>
            <div className="p-4">
              <input
                type="url"
                placeholder="Paste URL here..."
                className="w-full border border-gray-300 rounded-lg p-3 outline-none focus:border-black"
                value={urlInput}
                onChange={(e) => setUrlInput(e.target.value)}
              />
            </div>
            <div className="p-4 pt-0 gap-3 flex">
              <button
                className="flex-1 py-2 font-semibold text-gray-600 rounded-lg active:scale-95 transition-transform"
                onClick={() => setShowUrlModal(false)}
              >
                Cancel
              </button>
              <button
                className={`flex-1 py-2 font-semibold rounded-lg active:scale-95 transition-transform ${urlInput ? "bg-black text-white" : "bg-gray-200 text-gray-500"}`}
                onClick={handleSaveUrl}
                disabled={!urlInput || isSavingUrl}
              >
                {isSavingUrl ? "Saving..." : "Save"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

