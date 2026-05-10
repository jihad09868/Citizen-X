import React from "react";
import { ArrowLeft } from "lucide-react";

export interface PhotoListData {
  mediaFiles: { url: string; type: string }[];
  caption?: string;
  authorName?: string;
  authorPic?: string;
}

export default function PhotoList({ data, onClose }: { data: PhotoListData; onClose: () => void }) {
  return (
    <div className="fixed inset-0 bg-white z-[60] flex flex-col animate-in fade-in duration-200">
      {/* Header */}
      <div className="flex items-center px-4 h-14 border-b border-[#C0C0C0] relative shrink-0">
        <button
          onClick={onClose}
          className="absolute left-4 p-2 -ml-2 rounded-full  transition-colors"
        >
          <ArrowLeft size={24} className="text-[#C0C0C0]" />
        </button>
        <span className="w-full text-center font-semibold text-[17px]">Photos</span>
      </div>

      {/* List */}
      <div className="flex-1 overflow-y-auto bg-[#1F1F1F] [&::-webkit-scrollbar]:hidden [-ms-overflow-style:none] [scrollbar-width:none]">
        <div className="flex flex-col gap-2 pb-8">
          {data.mediaFiles.map((media, idx) => (
            <div 
              key={idx} 
              className="w-full bg-black flex justify-center cursor-pointer active:opacity-90"
              onClick={() => {
                window.dispatchEvent(
                  new CustomEvent("openPreview", {
                    detail: {
                      type: "image",
                      url: media.url,
                      caption: data.caption,
                      authorName: data.authorName,
                      authorPic: data.authorPic,
                      mediaArray: data.mediaFiles.filter(m => m.type && (m.type.startsWith('image') || m.type.startsWith('photo'))).map(m => ({ ...m, url: m.url || "" })),
                      initialIndex: data.mediaFiles.filter(m => m.type && (m.type.startsWith('image') || m.type.startsWith('photo'))).findIndex(m => m.url === media.url)
                    }
                  })
                );
              }}
            >
              <img 
                src={media.url || undefined} 
                alt={`Photo ${idx + 1}`} 
                loading="lazy"
                decoding="async"
                className="w-full h-auto max-h-[80vh] object-cover transition-opacity duration-300 opacity-0 bg-[#333333]"
                onLoad={(e) => {
                  (e.currentTarget as HTMLImageElement).classList.remove('opacity-0');
                  (e.currentTarget as HTMLImageElement).classList.add('opacity-100');
                }}
                onError={(e) => {
                  const target = e.currentTarget as HTMLImageElement;
                  if (!target.dataset.failed) {
                    target.dataset.failed = 'true';
                    target.src = 'data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHdpZHRoPSIxIiBoZWlnaHQ9IjEiPjxyZWN0IHdpZHRoPSIxIiBoZWlnaHQ9IjEiIGZpbGw9IiNlNWU3ZWIiLz48L3N2Zz4=';
                    target.classList.remove('opacity-0');
                    target.classList.add('opacity-100');
                  }
                }}
              />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
