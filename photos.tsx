import React, { useState, useEffect } from "react";
import { Folder, Image as ImageIcon, X, ArrowLeft } from "lucide-react";
import { ref, get } from "firebase/database";
import { db } from "../lib/firebase";
import { resolveMediaUrls } from "../lib/telegram";
import ProgressBar from "../components/ProgressBar";

export default function Photos({
  viewUid
}: {
  viewUid?: string | null;
}) {
  const [loading, setLoading] = useState(true);
  const [postPhotos, setPostPhotos] = useState<any[]>([]);
  const [profilePhotos, setProfilePhotos] = useState<string[]>([]);
  const [coverPhotos, setCoverPhotos] = useState<string[]>([]);
  
  const [activeFolder, setActiveFolder] = useState<"Posts" | "Profile" | "Cover" | null>(null);
  const [isFolderLoading, setIsFolderLoading] = useState(false);

  const currentUid = localStorage.getItem("uid");
  const targetUid = viewUid || currentUid || "unknown";

  const handleOpenFolder = (folder: "Posts" | "Profile" | "Cover") => {
     setIsFolderLoading(true);
     // Simulate network/transition delay for smoother UX
     setTimeout(() => {
        setIsFolderLoading(false);
        setActiveFolder(folder);
     }, 400); // reduced delay for better UX
  };

  useEffect(() => {
    const fetchData = async () => {
      setLoading(true);
      try {
        // Fetch posts
        const snap = await get(ref(db, 'posts'));
        const data = snap.val();
        let photosFromPosts: any[] = [];
        if (data) {
          const userPosts = Object.keys(data)
            .map(k => ({id: k, ...data[k]}))
            .filter(p => p.authorId === targetUid && p.mediaFiles && p.mediaFiles.length > 0)
            .sort((a, b) => b.timestamp - a.timestamp);
          for (let post of userPosts) {
             const resolvedMedia = await resolveMediaUrls(post.mediaFiles);
             const images = resolvedMedia.filter((m: any) => m.type && (m.type.startsWith('image') || m.type.startsWith('photo')));
             photosFromPosts.push(...images);
          }
        }
        setPostPhotos(photosFromPosts);

        // Fetch profile and cover from user doc
        const uSnap = await get(ref(db, `users/${targetUid}`));
        const uData = uSnap.val();
        const profiles: string[] = [];
        const covers: string[] = [];
        if (uData) {
           if (uData.profilePic && uData.profilePic !== "null") profiles.push(uData.profilePic);
           if (uData.coverPic && uData.coverPic !== "null") covers.push(uData.coverPic);
        }
        setProfilePhotos(profiles);
        setCoverPhotos(covers);
      } catch (err) {
         console.error("Photos Fetch Error:", err);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, [targetUid]);

  const openPreview = (images: any[], index: number) => {
    const previewData = {
       type: "image",
       url: typeof images[index] === 'string' ? images[index] : (images[index]?.url || ""),
       initialIndex: index,
       caption: "",
       mediaArray: images.map(img => typeof img === 'string' 
          ? { url: img, type: 'image/*' } 
          : { url: img?.url || "", type: img?.type || 'image/*' }
       )
    };
    window.dispatchEvent(new CustomEvent('openPreview', { detail: previewData }));
  };

  const hasAnyPhotos = postPhotos.length > 0 || profilePhotos.length > 0 || coverPhotos.length > 0;

  if (loading) {
     return <ProgressBar isVisible={true} />;
  }

  if (!hasAnyPhotos) {
     return (
        <div className="flex flex-col items-center justify-center p-10 text-gray-500">
           <ImageIcon size={48} className="mb-3 text-gray-300" />
           <p className="font-semibold text-lg">No photos to show</p>
           <p className="text-sm mt-1">Photos uploading will appear here.</p>
        </div>
     );
  }

  return (
    <>
      <ProgressBar isVisible={isFolderLoading} />
      
      {!isFolderLoading && activeFolder && (
         <div className="fixed inset-0 z-[200] bg-white flex flex-col animate-[fadeIn_0.2s_ease-out]">
            <div className="border-b border-[#D1D5DC] flex items-center p-3 relative bg-white">
                <button onClick={() => setActiveFolder(null)} className="active:scale-95 py-1 pr-2">
                   <ArrowLeft size={24} className="text-black" />
                </button>
                <h1 className="font-bold text-lg">{activeFolder} Photos</h1>
            </div>
            
            <div className="flex-1 overflow-y-auto bg-white [&::-webkit-scrollbar]:hidden [-ms-overflow-style:none] [scrollbar-width:none]">
               {(() => {
                  const images = activeFolder === "Posts" ? postPhotos : activeFolder === "Profile" ? profilePhotos : coverPhotos;
                  return images.length === 0 ? (
                    <div className="p-4 text-center text-gray-500">No images</div>
                  ) : (
                    <div className="grid grid-cols-3 gap-1">
                       {images.map((img, idx) => (
                          <div 
                             key={idx} 
                             className="aspect-square bg-gray-200 cursor-pointer overflow-hidden relative active:opacity-70 transition-opacity" 
                             onClick={() => openPreview(images, idx)}
                          >
                             <img 
                                src={(typeof img === 'string' ? img : img.url) || undefined} 
                                className="w-full h-full object-cover transition-opacity duration-300 opacity-0 bg-gray-200"
                                loading="lazy"
                                onLoad={(e) => {
                                  (e.currentTarget as HTMLImageElement).classList.remove('opacity-0');
                                  (e.currentTarget as HTMLImageElement).classList.add('opacity-100');
                                }}
                             />
                          </div>
                       ))}
                    </div>
                  );
               })()}
            </div>
         </div>
      )}

      {/* Main folder list view, hidden when a folder is active and done loading */}
      {!activeFolder && (
        <div className="flex flex-col gap-1 px-2 py-4 pb-8">
           {postPhotos.length > 0 && (
              <div className="flex items-center gap-3 p-2 cursor-pointer  transition-colors rounded-lg" onClick={() => handleOpenFolder("Posts")}>
                 <div className="w-[50px] h-[50px] bg-gray-200 rounded-lg relative overflow-hidden shadow-sm border border-gray-100 flex-shrink-0">
                    <img src={postPhotos[0].url || undefined} className="w-full h-full object-cover" />
                 </div>
                 <div className="flex flex-col">
                    <span className="font-semibold text-[17px]">Posts</span>
                    <span className="text-[14px] text-gray-500">{postPhotos.length} {postPhotos.length === 1 ? 'item' : 'items'}</span>
                 </div>
              </div>
           )}
           
           {profilePhotos.length > 0 && (
              <div className="flex items-center gap-3 p-2 cursor-pointer  transition-colors rounded-lg" onClick={() => handleOpenFolder("Profile")}>
                 <div className="w-[50px] h-[50px] bg-gray-200 rounded-lg relative overflow-hidden shadow-sm border border-gray-100 flex-shrink-0">
                    <img src={profilePhotos[0] || undefined} className="w-full h-full object-cover" />
                 </div>
                 <div className="flex flex-col">
                    <span className="font-semibold text-[17px]">Profile</span>
                    <span className="text-[14px] text-gray-500">{profilePhotos.length} {profilePhotos.length === 1 ? 'item' : 'items'}</span>
                 </div>
              </div>
           )}

           {coverPhotos.length > 0 && (
              <div className="flex items-center gap-3 p-2 cursor-pointer  transition-colors rounded-lg" onClick={() => handleOpenFolder("Cover")}>
                 <div className="w-[50px] h-[50px] bg-gray-200 rounded-lg relative overflow-hidden shadow-sm border border-gray-100 flex-shrink-0">
                    <img src={coverPhotos[0] || undefined} className="w-full h-full object-cover" />
                 </div>
                 <div className="flex flex-col">
                    <span className="font-semibold text-[17px]">Cover</span>
                    <span className="text-[14px] text-gray-500">{coverPhotos.length} {coverPhotos.length === 1 ? 'item' : 'items'}</span>
                 </div>
              </div>
           )}
        </div>
      )}
    </>
  );
}
