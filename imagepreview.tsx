import React, { useEffect, useState } from "react";
import { ArrowLeft, MoreVertical, ThumbsUp, MessageSquare, Share2, Download, Save } from "lucide-react";
import { TransformWrapper, TransformComponent } from "react-zoom-pan-pinch";
import ReactPlayerOrig from "react-player";
const ReactPlayer = ReactPlayerOrig as any;
import { motion, AnimatePresence } from "motion/react";
import "./imagepreview.css";

import ProfessionalVideoPlayer from "../components/ProfessionalVideoPlayer";

export interface PreviewData {
  type: "image" | "embed" | "video";
  url: string;
  caption?: string;
  authorName?: string;
  authorPic?: string;
  mediaArray?: { url: string; type: string }[];
  initialIndex?: number;
  initialTime?: number;
  initialMuted?: boolean;
  initialPlaying?: boolean;
}

interface ImagePreviewProps {
  data: PreviewData;
  onClose: () => void;
}

export default function ImagePreview({ data, onClose }: ImagePreviewProps) {
  const [isVisible, setIsVisible] = useState(false);
  const [showMenu, setShowMenu] = useState(false);
  const [isZoomed, setIsZoomed] = useState(false);
  const [currentIndex, setCurrentIndex] = useState(data.initialIndex || 0);
  const [direction, setDirection] = useState(0);

  const currentMedia = data.mediaArray && data.mediaArray.length > 0 
    ? data.mediaArray[currentIndex] 
    : { url: data.url, type: data.type };

  const hasMultiple = data.mediaArray && data.mediaArray.length > 1;

  useEffect(() => {
    setIsVisible(true);
  }, []);

  const handleClose = () => {
    setIsVisible(false);
    window.dispatchEvent(new Event("closePreview"));
    setTimeout(onClose, 250);
  };

  const handleNext = (e?: React.MouseEvent) => {
    e?.stopPropagation();
    if (hasMultiple && currentIndex < data.mediaArray!.length - 1) {
      setDirection(1);
      setCurrentIndex(currentIndex + 1);
      setIsZoomed(false);
    }
  };

  const handlePrev = (e?: React.MouseEvent) => {
    e?.stopPropagation();
    if (hasMultiple && currentIndex > 0) {
      setDirection(-1);
      setCurrentIndex(currentIndex - 1);
      setIsZoomed(false);
    }
  };

  const variants = {
    enter: (direction: number) => {
      return {
        x: direction > 0 ? 1000 : -1000,
        opacity: 0
      };
    },
    center: {
      zIndex: 1,
      x: 0,
      opacity: 1
    },
    exit: (direction: number) => {
      return {
        zIndex: 0,
        x: direction < 0 ? 1000 : -1000,
        opacity: 0
      };
    }
  };

  // Basic swipe handling
  const [touchStart, setTouchStart] = useState<number | null>(null);
  const [touchEnd, setTouchEnd] = useState<number | null>(null);

  const minSwipeDistance = 50;

  const onTouchStart = (e: React.TouchEvent) => {
    setTouchEnd(null);
    setTouchStart(e.targetTouches[0].clientX);
  };

  const onTouchMove = (e: React.TouchEvent) => {
    setTouchEnd(e.targetTouches[0].clientX);
  };

  const onTouchEndHandler = () => {
    if (!touchStart || !touchEnd) return;
    if (isZoomed) return; // Don't swipe if zoomed in

    const distance = touchStart - touchEnd;
    const isLeftSwipe = distance > minSwipeDistance;
    const isRightSwipe = distance < -minSwipeDistance;

    if (isLeftSwipe) {
      handleNext();
    } else if (isRightSwipe) {
      handlePrev();
    }
  };

  const handleDownloadApp = () => {
     try {
       const downloads = JSON.parse(localStorage.getItem('blackmarket_downloads') || '[]');
       downloads.push({ url: currentMedia.url, type: currentMedia.type, timestamp: Date.now(), caption: data.caption });
       localStorage.setItem('blackmarket_downloads', JSON.stringify(downloads));
       setShowMenu(false);
       alert("Saved to ChatF57 downloads!");
     } catch (e) {
       console.error(e);
     }
  };

  const handleDownloadDevice = async () => {
     setShowMenu(false);
     try {
         const response = await fetch(currentMedia.url, { mode: 'cors' });
         const blob = await response.blob();
         const blobUrl = window.URL.createObjectURL(blob);
         const a = document.createElement("a");
         a.href = blobUrl;
         a.download = `blackmarket_dl_${Date.now()}`;
         document.body.appendChild(a);
         a.click();
         a.remove();
         window.URL.revokeObjectURL(blobUrl);
     } catch (e) {
         // Fallback if CORS prevents fetch
         window.open(currentMedia.url, '_blank');
     }
  };

  return (
    <div 
      className={`fixed inset-0 z-[9999] bg-black text-white flex flex-col ${isVisible ? "preview-overlay" : ""}`}
      onClick={() => setShowMenu(false)}
      onTouchStart={onTouchStart}
      onTouchMove={onTouchMove}
      onTouchEnd={onTouchEndHandler}
    >
      {/* Preload adjacent images */}
      <div className="hidden">
        {hasMultiple && currentIndex < data.mediaArray!.length - 1 && data.mediaArray![currentIndex + 1].type.startsWith("image") && (
           <img src={data.mediaArray![currentIndex + 1].url || undefined} />
        )}
        {hasMultiple && currentIndex > 0 && data.mediaArray![currentIndex - 1].type.startsWith("image") && (
           <img src={data.mediaArray![currentIndex - 1].url || undefined} />
        )}
      </div>

      {/* Content Container (Full Screen) */}
      <div className="absolute inset-0 flex items-center justify-center overflow-hidden">
        <AnimatePresence initial={false} custom={direction}>
          <motion.div
            key={currentIndex}
            custom={direction}
            variants={variants}
            initial="enter"
            animate="center"
            exit="exit"
            transition={{
              x: { type: "tween", ease: "easeOut", duration: 0.1 },
              opacity: { duration: 0 }
            }}
            className="absolute inset-0 w-full h-full flex items-center justify-center pointer-events-none"
          >
            {currentMedia.type.startsWith("image") && (
              <TransformWrapper
                initialScale={1}
                minScale={1}
                maxScale={4}
                centerOnInit
                wheel={{ step: 0.1 }}
                onTransform={(ref: any) => setIsZoomed(ref.state.scale > 1.05)}
                onZoom={(ref: any) => setIsZoomed(ref.state.scale > 1.05)}
                onPanning={(ref: any) => setIsZoomed(ref.state.scale > 1.05)}
                onPinch={(ref: any) => setIsZoomed(ref.state.scale > 1.05)}
              >
                <TransformComponent
                  wrapperStyle={{ width: "100%", height: "100%" }}
                >
                  <img
                    src={currentMedia.url || undefined}
                    alt="Preview"
                    className="w-full h-full object-contain pointer-events-auto"
                    onClick={() => setIsZoomed(!isZoomed)}
                  />
                </TransformComponent>
              </TransformWrapper>
            )}

            {currentMedia.type === "video" && (
              <div className="w-full h-full flex items-center justify-center pointer-events-auto">
                {currentMedia.url ? (
                  <ProfessionalVideoPlayer
                    src={currentMedia.url}
                    className="w-full h-full"
                    autoPlayInView={false}
                    autoPlay={data.initialPlaying ?? true}
                    cornerRounded={false}
                    forceFullControls={true}
                    initialTime={data.initialTime ?? 0}
                    initialMuted={data.initialMuted ?? false}
                  />
                ) : (
                  <div className="text-white">Video unavailable</div>
                )}
              </div>
            )}

            {currentMedia.type === "embed" && (
              <div className="w-full h-full flex items-center justify-center pointer-events-auto">
                {/* @ts-ignore */}
                <ReactPlayer
                  url={currentMedia.url}
                  controls
                  playing
                  width="100%"
                  height="100%"
                  style={{ objectFit: "contain" }}
                />
              </div>
            )}
          </motion.div>
        </AnimatePresence>
      </div>

      {/* Navigation Arrows */}
      {hasMultiple && !isZoomed && (
        <>
          {currentIndex > 0 && (
            <button 
              className="absolute left-4 top-1/2 -translate-y-1/2 p-3 bg-black/50 text-white rounded-full z-30 opacity-70 hover:opacity-100"
              onClick={handlePrev}
            >
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="m15 18-6-6 6-6"/></svg>
            </button>
          )}
          {data.mediaArray && currentIndex < data.mediaArray.length - 1 && (
            <button 
              className="absolute right-4 top-1/2 -translate-y-1/2 p-3 bg-black/50 text-white rounded-full z-30 opacity-70 hover:opacity-100"
              onClick={handleNext}
            >
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="m9 18 6-6-6-6"/></svg>
            </button>
          )}
        </>
      )}

      {/* Header Overlay */}
      <div className={`flex items-center justify-between p-4 bg-gradient-to-b from-black/80 to-transparent absolute top-0 w-full z-20 pointer-events-auto transition-opacity duration-300 ${isZoomed ? "opacity-0 pointer-events-none" : "opacity-100"}`}>
        <button
          onClick={handleClose}
          className="p-2 rounded-full /10 /20 transition-colors focus:outline-none"
        >
          <ArrowLeft size={24} />
        </button>
        <div className="relative">
          <button 
           className="p-2 rounded-full /10 /20 transition-colors focus:outline-none"
           onClick={(e) => { e.stopPropagation(); setShowMenu(!showMenu); }}
          >
            <MoreVertical size={24} />
          </button>

          {showMenu && (
             <div className="absolute top-12 right-0 bg-white text-[#C0C0C0] py-2 rounded-lg shadow-xl min-w-[220px] flex flex-col z-50 overflow-hidden" onClick={e => e.stopPropagation()}>
               <button onClick={handleDownloadApp} className="flex items-center gap-3 px-4 py-3   text-sm font-semibold transition-colors">
                  <Save size={18} /> Download on Market
               </button>
               <div className="border-t border-[#C0C0C0]"></div>
               <button onClick={handleDownloadDevice} className="flex items-center gap-3 px-4 py-3   text-sm font-semibold transition-colors">
                  <Download size={18} /> Download on Mobile
               </button>
             </div>
          )}
        </div>
      </div>

    </div>
  );
}
