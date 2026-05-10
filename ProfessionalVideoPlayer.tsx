import React, { useState, useRef, useEffect } from 'react';
import { Play, Pause, Volume2, VolumeX, Maximize, Minimize, Settings, RotateCcw } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

interface ProfessionalVideoPlayerProps {
  src: string;
  postId?: string;
  autoPlayInView?: boolean;
  autoPlay?: boolean;
  onDoubleClick?: (e: React.MouseEvent, state: { currentTime: number, isMuted: boolean, isPlaying: boolean }) => void;
  className?: string;
  cornerRounded?: boolean;
  forceFullControls?: boolean;
  initialTime?: number;
  initialMuted?: boolean;
}

export default function ProfessionalVideoPlayer({
  src,
  postId,
  autoPlayInView = false,
  autoPlay = false,
  onDoubleClick,
  className = "",
  cornerRounded = true,
  forceFullControls = false,
  initialTime = 0,
  initialMuted = false,
}: ProfessionalVideoPlayerProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  
  const [isPlaying, setIsPlaying] = useState(false);
  const [isMuted, setIsMuted] = useState(initialMuted);
  const [isEnded, setIsEnded] = useState(false);
  const [progress, setProgress] = useState(0);
  const [currentTime, setCurrentTime] = useState(initialTime);
  const [duration, setDuration] = useState(0);
  const [showControls, setShowControls] = useState(true);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [isPreviewOpen, setIsPreviewOpen] = useState(false);
  const [showCenterIcon, setShowCenterIcon] = useState<'play' | 'pause' | null>(null);

  useEffect(() => {
    const handlePreviewOpen = () => setIsPreviewOpen(true);
    const handlePreviewClose = () => setIsPreviewOpen(false);

    window.addEventListener('openPreview', handlePreviewOpen);
    window.addEventListener('closePreview', handlePreviewClose);
    return () => {
      window.removeEventListener('openPreview', handlePreviewOpen);
      window.removeEventListener('closePreview', handlePreviewClose);
    };
  }, []);

  let controlsTimeout = useRef<NodeJS.Timeout | null>(null);
  let iconTimeout = useRef<NodeJS.Timeout | null>(null);

  useEffect(() => {
    if (postId) {
      const savedMute = localStorage.getItem(`video_mute_${postId}`);
      if (savedMute !== null) {
        setIsMuted(savedMute === 'true');
      }
    }
  }, [postId]);

  useEffect(() => {
    if (initialTime > 0 && videoRef.current) {
      videoRef.current.currentTime = initialTime;
    }
  }, [initialTime]);

  useEffect(() => {
    if (autoPlay && videoRef.current) {
      videoRef.current.play().then(() => setIsPlaying(true)).catch(() => {
        setIsPlaying(false);
      });
    }
  }, [autoPlay]);

  useEffect(() => {
    // If preview is open, background video should be paused
    if (isPreviewOpen && autoPlayInView && videoRef.current) {
       videoRef.current.pause();
       setIsPlaying(false);
       return;
    }

    if (!autoPlayInView || !videoRef.current || !containerRef.current || isPreviewOpen) return;

    const observer = new IntersectionObserver((entries) => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          videoRef.current?.play().then(() => setIsPlaying(true)).catch(() => {
             // Autoplay blocked by browser. Start muted or just pause state.
             setIsPlaying(false);
          });
        } else {
          videoRef.current?.pause();
          setIsPlaying(false);
        }
      });
    }, { threshold: 0.5 });

    observer.observe(containerRef.current);
    return () => observer.disconnect();
  }, [autoPlayInView]);

  const handleMouseMove = () => {
    setShowControls(true);
    if (controlsTimeout.current) clearTimeout(controlsTimeout.current);
    controlsTimeout.current = setTimeout(() => {
      if (isPlaying) setShowControls(false);
    }, 3000);
  };

  const togglePlay = (e?: React.MouseEvent) => {
    e?.stopPropagation();
    if (videoRef.current) {
      if (videoRef.current.paused || isEnded) {
        if (isEnded) videoRef.current.currentTime = 0;
        videoRef.current.play();
        setIsPlaying(true);
        setIsEnded(false);
        triggerCenterIcon('play');
      } else {
        videoRef.current.pause();
        setIsPlaying(false);
        triggerCenterIcon('pause');
      }
    }
  };

  const triggerCenterIcon = (type: 'play' | 'pause') => {
    if (iconTimeout.current) clearTimeout(iconTimeout.current);
    setShowCenterIcon(type);
    iconTimeout.current = setTimeout(() => setShowCenterIcon(null), 500);
  };

  const toggleMute = (e: React.MouseEvent) => {
    e.stopPropagation();
    const newMuted = !isMuted;
    setIsMuted(newMuted);
    if (postId) localStorage.setItem(`video_mute_${postId}`, newMuted.toString());
  };

  const toggleFullscreen = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (!containerRef.current) return;

    if (!document.fullscreenElement) {
      containerRef.current.requestFullscreen().catch(err => {
        console.error("Error attempting to enable full-screen mode:", err.message);
      });
    } else {
      document.exitFullscreen();
    }
  };

  useEffect(() => {
    const handleFullscreenChange = () => {
      setIsFullscreen(!!document.fullscreenElement);
    };
    document.addEventListener('fullscreenchange', handleFullscreenChange);
    return () => document.removeEventListener('fullscreenchange', handleFullscreenChange);
  }, []);

  const handleTimeUpdate = () => {
    if (videoRef.current) {
      setCurrentTime(videoRef.current.currentTime);
      setProgress((videoRef.current.currentTime / videoRef.current.duration) * 100);
    }
  };

  const handleLoadedMetadata = () => {
    if (videoRef.current) {
      setDuration(videoRef.current.duration);
    }
  };

  const handleSeek = (e: React.ChangeEvent<HTMLInputElement>) => {
    const seekTo = (parseFloat(e.target.value) / 100) * duration;
    if (videoRef.current) {
      videoRef.current.currentTime = seekTo;
    }
  };

  const formatTime = (time: number) => {
    if (isNaN(time)) return "0:00";
    const minutes = Math.floor(time / 60);
    const seconds = Math.floor(time % 60);
    return `${minutes}:${seconds < 10 ? '0' : ''}${seconds}`;
  };

  return (
    <div 
      ref={containerRef}
      className={`relative bg-black group flex items-center justify-center ${cornerRounded && !isFullscreen ? 'rounded-lg overflow-hidden border border-[#C0C0C0]' : ''} ${className}`}
      onMouseMove={handleMouseMove}
      onTouchStart={handleMouseMove}
      onClick={togglePlay}
      onDoubleClick={(e) => onDoubleClick && onDoubleClick(e, { currentTime, isMuted, isPlaying })}
    >
      <video
        ref={videoRef}
        src={src}
        className="w-full h-auto max-h-[80vh] object-contain"
        muted={isMuted}
        loop={false}
        playsInline
        onTimeUpdate={handleTimeUpdate}
        onLoadedMetadata={handleLoadedMetadata}
        onEnded={() => {
          setIsEnded(true);
          setIsPlaying(false);
        }}
      />

      {/* Restart Overlay */}
      {isEnded && !showCenterIcon && (
        <div className="absolute inset-0 flex items-center justify-center z-30 bg-black/30 backdrop-blur-sm pointer-events-none">
          <div className="w-16 h-16 bg-black/70 rounded-full flex items-center justify-center pointer-events-auto cursor-pointer transition-transform hover:scale-105 active:scale-95" onClick={(e) => {
             e.stopPropagation();
             togglePlay(e);
          }}>
            <RotateCcw size={32} className="text-white" />
          </div>
        </div>
      )}

      {/* Center Icon */}
      <AnimatePresence>
        {showCenterIcon && (
          <motion.div 
            initial={{ opacity: 0, scale: 0.5 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 1.5 }}
            transition={{ duration: 0.2 }}
            className="absolute inset-0 flex items-center justify-center pointer-events-none z-30"
          >
            <div className="w-16 h-16 bg-black/60 rounded-full flex items-center justify-center backdrop-blur-sm">
              {showCenterIcon === 'play' ? (
                <Play size={32} className="text-white ml-2" fill="white" />
              ) : (
                <Pause size={32} className="text-white" fill="white" />
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Controls Overlay */}
      {(isFullscreen || forceFullControls) && (
        <div 
          className={`absolute bottom-0 left-0 right-0 bg-gradient-to-t from-black/80 via-black/40 to-transparent p-4 pb-2 pt-16 transition-opacity duration-300 z-40 flex flex-col gap-2 ${showControls || !isPlaying ? 'opacity-100' : 'opacity-0'}`}
          onClick={e => e.stopPropagation()}
        >
          {/* Progress Bar */}
          <div className="w-full flex items-center gap-3">
             <span className="text-white text-xs font-mono">{formatTime(currentTime)}</span>
             <div className="relative flex-1 h-1.5 bg-white/30 rounded-full cursor-pointer group">
                <input 
                  type="range" 
                  min="0" max="100" 
                  value={progress || 0}
                  onChange={handleSeek}
                  className="absolute inset-0 w-full h-full opacity-0 cursor-pointer z-20"
                />
                <div className="absolute left-0 top-0 bottom-0 bg-white rounded-full transition-all" style={{ width: `${progress}%` }}>
                   <div className="absolute right-0 top-1/2 -translate-y-1/2 w-3 h-3 bg-white rounded-full shadow-sm scale-0 group-hover:scale-100 transition-transform translate-x-1/2"></div>
                </div>
             </div>
             <span className="text-white text-xs font-mono">{formatTime(duration)}</span>
          </div>

          {/* Bottom Controls */}
          <div className="flex items-center justify-between mt-1">
             <div className="flex items-center gap-4">
                <button onClick={togglePlay} className="text-white hover:text-gray-300 transition-colors">
                  {isPlaying ? <Pause size={20} fill="white" /> : <Play size={20} fill="white" />}
                </button>
                <button onClick={toggleMute} className="text-white hover:text-gray-300 transition-colors">
                  {isMuted ? <VolumeX size={20} /> : <Volume2 size={20} />}
                </button>
             </div>
             
             <div className="flex items-center gap-4">
                <button onClick={toggleFullscreen} className="text-white hover:text-gray-300 transition-colors">
                   {isFullscreen ? <Minimize size={20} /> : <Maximize size={20} />}
                </button>
             </div>
          </div>
        </div>
      )}
      
      {/* Mute Button for NON-fullscreen/NON-preview */}
      {!(isFullscreen || forceFullControls) && (
        <>
          <div className="absolute bottom-3 left-3 z-40 bg-black/60 rounded px-2 py-1 flex items-center justify-center backdrop-blur-sm pointer-events-none">
            <span className="text-white text-xs font-mono">{formatTime(duration > 0 ? duration - currentTime : 0)}</span>
          </div>
          <button 
            className="absolute bottom-3 right-3 z-40 w-8 h-8 bg-black/60 rounded-full flex items-center justify-center backdrop-blur-sm hover:scale-105 active:scale-95 transition-transform"
            onClick={toggleMute}
          >
            {isMuted ? <VolumeX size={16} className="text-white" /> : <Volume2 size={16} className="text-white" />}
          </button>
        </>
      )}
    </div>
  );
}
