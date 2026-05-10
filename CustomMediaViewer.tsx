import React, { useState, useRef, useEffect } from 'react';
import { X, Play, Pause, Maximize, Minimize, Volume2, VolumeX, Download } from 'lucide-react';
import { TransformWrapper, TransformComponent } from "react-zoom-pan-pinch";

export function CustomMediaViewer({ mediaInfo, onClose }: { mediaInfo: any, onClose: () => void }) {
    const [isPlaying, setIsPlaying] = useState(true);
    const [progress, setProgress] = useState(0);
    const [currentTime, setCurrentTime] = useState('0:00');
    const [duration, setDuration] = useState('0:00');
    const [isMuted, setIsMuted] = useState(false);
    const [isFullscreen, setIsFullscreen] = useState(false);
    const [url, setUrl] = useState(mediaInfo.mediaUrl);
    
    const videoRef = useRef<HTMLVideoElement>(null);
    const containerRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        let isMounted = true;
        // Only fetch if url is empty or we know it's a Telegram URL that might be expired (but actually let's try mediaUrl first)
        const fetchFreshUrl = () => {
             if (mediaInfo.telegramFileId) {
                const TELEGRAM_BOT_TOKEN = "8247491677:AAF9UrKELCp2TZcMH-NUj5ehI2SrARiacAU";
                fetch(`https://api.telegram.org/bot${TELEGRAM_BOT_TOKEN}/getFile?file_id=${mediaInfo.telegramFileId}`)
                    .then(res => res.json())
                    .then(data => {
                        if (data.ok && isMounted) {
                            setUrl(`https://api.telegram.org/file/bot${TELEGRAM_BOT_TOKEN}/${data.result.file_path}`);
                        }
                    })
                    .catch(e => console.log(e));
            }
        };

        if (!mediaInfo.mediaUrl) {
            fetchFreshUrl();
        } else {
            setUrl(mediaInfo.mediaUrl);
        }
        return () => { isMounted = false; };
    }, [mediaInfo]);

    const handleError = () => {
        // If image/video fails to load with mediaUrl, fetch a fresh one
        if (mediaInfo.telegramFileId) {
             const TELEGRAM_BOT_TOKEN = "8247491677:AAF9UrKELCp2TZcMH-NUj5ehI2SrARiacAU";
             fetch(`https://api.telegram.org/bot${TELEGRAM_BOT_TOKEN}/getFile?file_id=${mediaInfo.telegramFileId}`)
                 .then(res => res.json())
                 .then(data => {
                     if (data.ok) {
                         setUrl(`https://api.telegram.org/file/bot${TELEGRAM_BOT_TOKEN}/${data.result.file_path}`);
                     }
                 })
                 .catch(e => console.log(e));
        }
    };

    const formatTime = (timeInSeconds: number) => {
        if (isNaN(timeInSeconds) || !isFinite(timeInSeconds)) return '0:00';
        const minutes = Math.floor(timeInSeconds / 60);
        const seconds = Math.floor(timeInSeconds % 60);
        return `${minutes}:${seconds < 10 ? '0' : ''}${seconds}`;
    };

    const handleTimeUpdate = () => {
        if (videoRef.current) {
            const current = videoRef.current.currentTime;
            const total = videoRef.current.duration;
            if (total > 0) {
                setProgress((current / total) * 100);
            }
            setCurrentTime(formatTime(current));
            if (!isNaN(total) && isFinite(total)) {
                setDuration(formatTime(total));
            }
        }
    };

    const handleLoadedMetadata = () => {
        if (videoRef.current) {
            setDuration(formatTime(videoRef.current.duration));
            const playPromise = videoRef.current.play();
            if (playPromise !== undefined) {
                playPromise.catch(e => {
                    setIsPlaying(false);
                });
            }
        }
    };

    const togglePlay = () => {
        if (videoRef.current) {
            if (isPlaying) {
                videoRef.current.pause();
                setIsPlaying(false);
            } else {
                videoRef.current.play();
                setIsPlaying(true);
            }
        }
    };

    const handleProgressScrub = (e: React.MouseEvent<HTMLDivElement>) => {
        if (videoRef.current && e.currentTarget) {
            const rect = e.currentTarget.getBoundingClientRect();
            const pos = (e.clientX - rect.left) / rect.width;
            videoRef.current.currentTime = pos * videoRef.current.duration;
            setCurrentTime(formatTime(videoRef.current.currentTime));
            setProgress(pos * 100);
        }
        e.stopPropagation();
    };

    const toggleMute = (e: React.MouseEvent) => {
        e.stopPropagation();
        if (videoRef.current) {
            videoRef.current.muted = !isMuted;
            setIsMuted(!isMuted);
        }
    };

    const toggleFullscreen = (e: React.MouseEvent) => {
        e.stopPropagation();
        if (!document.fullscreenElement) {
            containerRef.current?.requestFullscreen();
            setIsFullscreen(true);
        } else {
            document.exitFullscreen();
            setIsFullscreen(false);
        }
    };

    const handleDownload = async (e: React.MouseEvent) => {
        e.stopPropagation();
        try {
            let finalFileName = 'file';
            if (mediaInfo.fileName) {
                finalFileName = mediaInfo.fileName;
            } else if (mediaInfo.mediaType === 'video') {
                finalFileName = 'video.mp4';
            } else if (mediaInfo.mediaType === 'image') {
                finalFileName = 'image.jpg';
            }
            
            // Navigate directly via the proxy route to force a real-time download.
            // This stays on the same page because of Content-Disposition: attachment
            window.location.href = `/api/download?url=${encodeURIComponent(url)}&filename=${encodeURIComponent(finalFileName)}`;
            
        } catch (error) {
            console.error('Download setup failed:', error);
        }
    };

    // Close fullscreen if user exits using Esc key
    useEffect(() => {
        const handleFullscreenChange = () => {
            setIsFullscreen(!!document.fullscreenElement);
        };
        document.addEventListener('fullscreenchange', handleFullscreenChange);
        return () => document.removeEventListener('fullscreenchange', handleFullscreenChange);
    }, []);

    const [showQualityMenu, setShowQualityMenu] = useState(false);

    return (
        <div className="fixed inset-0 z-[1000] bg-black/95 flex flex-col justify-center items-center animate-[fadeIn_0.2s_ease-out]" ref={containerRef}>
            <div className="absolute top-0 left-0 right-0 p-4 flex items-center justify-between z-50 bg-gradient-to-b from-black/60 to-transparent">
                <X size={26} className="text-white cursor-pointer /20 p-1 rounded-full transition-colors" onClick={onClose} />
                <button 
                    onClick={handleDownload}
                    className="flex items-center gap-2 bg-white/10 /20 text-white px-4 py-2 rounded-full transition-colors backdrop-blur-sm"
                >
                    <Download size={18} />
                    <span className="text-sm font-medium">Download</span>
                </button>
            </div>

            <div className={`w-full h-full flex items-center justify-center relative group ${mediaInfo.mediaType === 'video' ? 'cursor-pointer' : ''}`} onClick={mediaInfo.mediaType === 'video' ? togglePlay : undefined} onMouseLeave={() => setShowQualityMenu(false)}>
                {mediaInfo.mediaType === 'video' ? (
                    <>
                        <video 
                            ref={videoRef}
                            src={url}
                            className="w-full h-[100dvh] object-contain"
                            onTimeUpdate={handleTimeUpdate}
                            onLoadedMetadata={handleLoadedMetadata}
                            onError={handleError}
                            onClick={(e) => {
                                e.stopPropagation();
                                togglePlay();
                            }}
                            playsInline
                            loop
                        />
                        <div 
                            className={`absolute inset-0 flex items-center justify-center transition-opacity duration-300 pointer-events-none ${!isPlaying ? 'opacity-100' : 'opacity-0'}`}
                        >
                            <div className="bg-black/50 p-5 rounded-full backdrop-blur-sm">
                                <Play size={48} className="text-white ml-2" />
                            </div>
                        </div>

                        {/* Controls Bar */}
                        <div 
                            className="absolute bottom-0 left-0 right-0 p-4 bg-gradient-to-t from-black/80 via-black/40 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300 pointer-events-auto flex flex-col gap-3"
                            onClick={(e) => e.stopPropagation()}
                        >
                            {/* Progress Bar */}
                            <div 
                                className="w-full h-1.5 bg-white/30 rounded-full cursor-pointer relative group/progress"
                                onClick={handleProgressScrub}
                            >
                                <div 
                                    className="absolute top-0 left-0 h-full bg-[#0084ff] rounded-full transition-all duration-100"
                                    style={{ width: `${progress}%` }}
                                >
                                    <div className="absolute right-0 top-1/2 -translate-y-1/2 w-3 h-3 bg-white rounded-full shadow-md scale-0 group-hover/progress:scale-100 transition-transform"></div>
                                </div>
                            </div>

                            {/* Controls */}
                            <div className="flex items-center justify-between text-white">
                                <div className="flex items-center gap-4">
                                    <button onClick={(e) => { e.stopPropagation(); togglePlay(); }} className="] transition-colors p-1">
                                        {isPlaying ? <Pause size={24} /> : <Play size={24} />}
                                    </button>
                                    <button onClick={toggleMute} className="] transition-colors p-1">
                                        {isMuted ? <VolumeX size={24} /> : <Volume2 size={24} />}
                                    </button>
                                    <span className="text-[13px] font-medium font-mono inline-block">
                                        {currentTime} / {duration}
                                    </span>
                                </div>
                                <div className="flex items-center gap-4 relative">
                                    <div className="relative">
                                        <button onClick={(e) => { e.stopPropagation(); setShowQualityMenu(!showQualityMenu); }} className="] transition-colors p-1 text-[13px] font-bold border border-white/30 rounded px-2 hover:border-[#0084ff]">
                                            HD
                                        </button>
                                        {showQualityMenu && (
                                            <div className="absolute bottom-full right-0 mb-2 bg-black/80 backdrop-blur-md border border-white/10 rounded-lg p-2 text-sm flex flex-col min-w-[120px]">
                                                <div className="px-3 py-2 text-white/50 text-xs uppercase font-bold tracking-wider border-b border-white/10 mb-1">Quality</div>
                                                <button onClick={(e) => { e.stopPropagation(); setShowQualityMenu(false); }} className="text-left px-3 py-2 /10 rounded text-[#0084ff] flex justify-between items-center">
                                                    Original <div className="w-1.5 h-1.5 bg-[#0084ff] rounded-full"></div>
                                                </button>
                                                <button onClick={(e) => { e.stopPropagation(); setShowQualityMenu(false); }} className="text-left px-3 py-2 /10 rounded text-white">
                                                    Auto
                                                </button>
                                                <button onClick={(e) => { e.stopPropagation(); setShowQualityMenu(false); }} className="text-left px-3 py-2 /10 rounded text-white">
                                                    Data Saver
                                                </button>
                                            </div>
                                        )}
                                    </div>
                                    <button onClick={toggleFullscreen} className="] transition-colors p-1">
                                        {isFullscreen ? <Minimize size={24} /> : <Maximize size={24} />}
                                    </button>
                                </div>
                            </div>
                        </div>
                    </>
                ) : (
                    <TransformWrapper centerZoomedOut={true} wheel={{ step: 0.1 }}>
                        <TransformComponent wrapperClass="w-full h-[100dvh]" contentClass="w-full h-[100dvh] flex items-center justify-center cursor-move">
                            <img src={url} className="w-full h-full object-contain pointer-events-auto" onError={handleError} />
                        </TransformComponent>
                    </TransformWrapper>
                )}
            </div>
        </div>
    );
}
