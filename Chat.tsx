import React, { useState, useEffect, useRef } from "react";
import { ArrowLeft, Send, Image as ImageIcon, Smile, Mic, PlusCircle, CheckCircle2, Settings, User, Ban, Bell, BellOff, Search, Info, Copy, Reply, Trash2, Edit2, X, Check, ArrowDown, ThumbsUp, Play, Pause } from "lucide-react";
import { ref, push, set, onValue } from "firebase/database";
import { db } from "../lib/firebase";
import "./chat.css";
import { CustomMediaViewer } from './CustomMediaViewer';

const formatLastSeen = (timestamp: number) => {
    if (!timestamp) return "";
    const diff = Math.floor((Date.now() - timestamp) / 1000); // seconds
    if (diff < 60) return `Active ${diff}s ago`;
    const min = Math.floor(diff / 60);
    if (min < 60) return `Active ${min}m ago`;
    const hours = Math.floor(min / 60);
    if (hours < 24) return `Active ${hours}h ago`;
    const days = Math.floor(hours / 24);
    if (days < 7) return `Active ${days}d ago`;
    return "Active longer ago";
};

const isTrulyOnline = (status: any) => {
    if (!status) return false;
    if (status.state !== 'online') return false;
    if (!status.last_changed) return false;
    return (Date.now() - status.last_changed) < 5 * 60 * 1000;
};

const TelegramMedia = ({ mediaUrl, telegramFileId, mediaType, fileName, onClick, onDoubleClick, className, controls = false, isMe = true }: any) => {
    const [url, setUrl] = useState(mediaUrl);
    const [error, setError] = useState(false);
    const videoRef = useRef<HTMLVideoElement>(null);
    const [showPulse, setShowPulse] = useState<'play' | 'pause' | null>(null);

    const [isPlaying, setIsPlaying] = useState(false);
    const audioRef = useRef<HTMLAudioElement>(null);

    useEffect(() => {
        setUrl(mediaUrl);
        setError(false);
    }, [mediaUrl]);

    const handleError = async () => {
        if (error || !telegramFileId) return;
        setError(true);
        try {
            const TELEGRAM_BOT_TOKEN = "8247491677:AAF9UrKELCp2TZcMH-NUj5ehI2SrARiacAU";
            const res = await fetch(`https://api.telegram.org/bot${TELEGRAM_BOT_TOKEN}/getFile?file_id=${telegramFileId}`);
            const data = await res.json();
            if (data.ok) {
                const freshUrl = `https://api.telegram.org/file/bot${TELEGRAM_BOT_TOKEN}/${data.result.file_path}`;
                setUrl(freshUrl);
                setError(false);
            }
        } catch (e) {
            console.error("Failed to fetch fresh Telegram URL", e);
        }
    };

    const handleVideoClick = (e: React.MouseEvent) => {
        e.stopPropagation();
        if (!controls && videoRef.current) {
            if (videoRef.current.paused) {
                const playPromise = videoRef.current.play();
                if (playPromise !== undefined) {
                    playPromise.catch(error => {
                        console.error('Playback prevented', error);
                        // Show playback error state if needed
                    });
                }
                setShowPulse('play');
            } else {
                videoRef.current.pause();
                setShowPulse('pause');
            }
            setTimeout(() => setShowPulse(null), 800);
        }
        if (onClick) onClick(e);
    };

    const toggleAudio = (e: React.MouseEvent) => {
        e.stopPropagation();
        if (audioRef.current) {
            if (isPlaying) {
                audioRef.current.pause();
            } else {
                audioRef.current.play().catch(e => console.error("Audio play failed:", e));
            }
            setIsPlaying(!isPlaying);
        }
    };

    const iconColor = isMe ? "white" : "black";
    const bgOpacity = isMe ? "bg-white/20" : "bg-black/10";
    const bgOpacityHover = isMe ? "/30" : "/20";
    const bgOpacityStrong = isMe ? "bg-white/20" : "bg-black/10";
    const iconClass = isMe ? "text-white" : "text-black";
    const textClass = isMe ? "text-white" : "text-black";
    const fillClass = isMe ? "fill-white" : "fill-black";
    const dotColor = isMe ? "bg-white" : "bg-black";
    const dotColorDumb = isMe ? "bg-white/50" : "bg-black/40";
    
    if (mediaType === 'voice') {
        return (
            <div 
                className="flex items-center gap-3 cursor-default group max-w-[240px] py-1"
                onClick={(e) => e.stopPropagation()}
                onDoubleClick={(e) => e.stopPropagation()}
            >
                <audio 
                    ref={audioRef} 
                    src={url} 
                    onError={handleError}
                    onEnded={() => setIsPlaying(false)} 
                    onPause={() => setIsPlaying(false)}
                    onPlay={() => setIsPlaying(true)}
                    className="hidden" 
                />
                <div 
                    className={`w-10 h-10 ${bgOpacity} rounded-full flex items-center justify-center ${iconClass} cursor-pointer ${bgOpacityHover} transition-colors flex-shrink-0`}
                    onClick={toggleAudio}
                >
                    {isPlaying ? <Pause size={20} className={fillClass} /> : <Play size={20} className={`${fillClass} ml-1`} />}
                </div>
                
                <div className="flex-1 flex items-center gap-1 justify-center relative h-8 overflow-hidden pl-1">
                    {[1, 2, 3, 4, 3, 2, 1, 3, 5, 2, 1, 4, 2].map((i, idx) => (
                        <div key={idx} className={`w-1 rounded-full transition-all duration-300 ${isPlaying ? `${dotColor} animate-[pulse_0.4s_ease-in-out_infinite]` : dotColorDumb}`} style={{ height: isPlaying ? `${(Math.random() * 8 + 4)}px` : `${i * 3 + 2}px`, animationDelay: `${idx * 0.1}s` }}></div>
                    ))}
                </div>
                
                <div 
                    className={`ml-auto p-1.5 ${bgOpacity} rounded-full ${iconClass} cursor-pointer ${bgOpacityHover} transition-colors flex-shrink-0`}
                    onClick={(e) => {
                        e.stopPropagation();
                        const a = document.createElement('a');
                        a.style.display = 'none';
                        a.href = `/api/download?url=${encodeURIComponent(url)}&filename=voice_${Date.now()}.webm`;
                        a.download = `voice_${Date.now()}.webm`;
                        document.body.appendChild(a);
                        a.click();
                        setTimeout(() => document.body.removeChild(a), 100);
                    }}
                    title="Download Voice"
                >
                    <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"></path><polyline points="7 10 12 15 17 10"></polyline><line x1="12" y1="15" x2="12" y2="3"></line></svg>
                </div>
            </div>
        );
    }

    if (mediaType === 'video') {
        return (
            <div className="relative flex items-center justify-center w-fit h-fit">
                <video ref={videoRef} preload="metadata" src={url} className={className} controls={controls} onError={handleError} onClick={handleVideoClick} onDoubleClick={onDoubleClick} playsInline loop={!controls} />
                {showPulse && !controls && (
                    <div className="absolute inset-0 flex items-center justify-center pointer-events-none z-10 w-full h-full">
                        <div className="bg-black/50 rounded-full p-4 animate-[pulseOut_0.8s_ease-out_forwards]">
                            {showPulse === 'play' ? <Play size={40} className="text-white ml-2" /> : <Pause size={40} className="text-white" />}
                        </div>
                    </div>
                )}
            </div>
        );
    }
    
    if (mediaType === 'document') {
        return (
            <div 
                className="flex items-center gap-3 cursor-default group max-w-full"
                onClick={(e) => e.stopPropagation()}
                onDoubleClick={(e) => e.stopPropagation()}
            >
                <div 
                    className={`p-3 ${bgOpacity} rounded-full ${iconClass} cursor-pointer ${bgOpacityHover} transition-colors flex-shrink-0`}
                    onClick={(e) => {
                        e.stopPropagation();
                        // Open file natively
                        const a = document.createElement('a');
                        a.style.display = 'none';
                        a.href = `/api/download?url=${encodeURIComponent(url)}&filename=${encodeURIComponent(fileName || 'file')}`;
                        a.download = fileName || 'file';
                        document.body.appendChild(a);
                        a.click();
                        setTimeout(() => document.body.removeChild(a), 100);
                    }}
                    title="View file"
                >
                    <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"></path><polyline points="14 2 14 8 20 8"></polyline><line x1="16" y1="13" x2="8" y2="13"></line><line x1="16" y1="17" x2="8" y2="17"></line><polyline points="10 9 9 9 8 9"></polyline></svg>
                </div>
                <div className="flex flex-col max-w-[120px] sm:max-w-[160px] overflow-hidden">
                    <span className={`${textClass} font-semibold truncate text-[15px]`}>{fileName || "Document file"}</span>
                    <span className={`text-[12px] opacity-70 ${textClass} font-medium`}>DOCUMENT</span>
                </div>
                <div 
                    className={`ml-auto p-2 ${bgOpacity} rounded-full ${iconClass} cursor-pointer ${bgOpacityHover} transition-colors`}
                    onClick={(e) => {
                        e.stopPropagation();
                        const a = document.createElement('a');
                        a.style.display = 'none';
                        a.href = `/api/download?url=${encodeURIComponent(url)}&filename=${encodeURIComponent(fileName || 'file')}`;
                        a.download = fileName || 'file';
                        document.body.appendChild(a);
                        a.click();
                        setTimeout(() => document.body.removeChild(a), 100);
                    }}
                    title="Download directly"
                >
                    <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"></path><polyline points="7 10 12 15 17 10"></polyline><line x1="12" y1="15" x2="12" y2="3"></line></svg>
                </div>
            </div>
        );
    }
    
    return <img src={url} className={className} onError={handleError} onClick={onClick} onDoubleClick={onDoubleClick} />;
};

const CHAT_THEMES = [
    { id: 'default', name: 'Default', defaultEmoji: '👍', bgClass: 'bg-[#0084ff]', icon: 'bg-[#0084ff]', chatBg: 'bg-white', otherBubble: 'bg-[#e4e6eb]', otherText: 'text-black' },
    { id: 'black', name: 'Monochrome', defaultEmoji: '🖤', bgClass: 'bg-black', icon: 'bg-black', chatBg: 'bg-[#f0f2f5]', otherBubble: 'bg-white', otherText: 'text-black' },
    { id: 'berry', name: 'Berry', defaultEmoji: '🍓', bgClass: 'bg-gradient-to-tr from-[#9000ff] to-[#ff005d]', icon: 'bg-gradient-to-tr from-[#9000ff] to-[#ff005d]', chatBg: 'bg-pink-50', otherBubble: 'bg-white', otherText: 'text-pink-900' },
    { id: 'ocean', name: 'Ocean', defaultEmoji: '🌊', bgClass: 'bg-gradient-to-tr from-[#00c6ff] to-[#0072ff]', icon: 'bg-gradient-to-tr from-[#00c6ff] to-[#0072ff]', chatBg: 'bg-blue-50', otherBubble: 'bg-white', otherText: 'text-blue-900' },
    { id: 'sunset', name: 'Sunset', defaultEmoji: '🌅', bgClass: 'bg-gradient-to-tr from-[#ff4e50] to-[#f9d423]', icon: 'bg-gradient-to-tr from-[#ff4e50] to-[#f9d423]', chatBg: 'bg-orange-50', otherBubble: 'bg-white', otherText: 'text-orange-900' },
    { id: 'forest', name: 'Forest', defaultEmoji: '🌲', bgClass: 'bg-gradient-to-tr from-[#11998e] to-[#38ef7d]', icon: 'bg-gradient-to-tr from-[#11998e] to-[#38ef7d]', chatBg: 'bg-green-50', otherBubble: 'bg-white', otherText: 'text-green-900' },
];

export function Chat({ 
    chatUid, 
    onBack,
    currentUserId,
    startWithSettings = false
}: { 
    chatUid: string, 
    onBack: () => void,
    currentUserId: string,
    startWithSettings?: boolean
}) {
    const [chatDetails, setChatDetails] = useState<any>(null);
    const [isMuted, setIsMuted] = useState(false);
    const [isBlocked, setIsBlocked] = useState(false);
    const [amIBlocked, setAmIBlocked] = useState(false);
    const [isSearchMode, setIsSearchMode] = useState(false);
    const [searchQuery, setSearchQuery] = useState("");
    const [showGallery, setShowGallery] = useState(false);
    const [modalState, setModalState] = useState<'theme' | 'nicknames' | 'emoji' | 'block' | 'unblock' | null>(null);
    const [isActing, setIsActing] = useState(false);
    const [nicknameInput, setNicknameInput] = useState<{uid: string, name: string} | null>(null);

    const [activeChatUser, setActiveChatUser] = useState<any>(null);
    const [userStatus, setUserStatus] = useState<any>(null);
    const [messages, setMessages] = useState<any[]>([]);
    const [inputText, setInputText] = useState("");
    const [isRecording, setIsRecording] = useState(false);
    const [recordingTime, setRecordingTime] = useState(0);
    const mediaRecorderRef = useRef<MediaRecorder | null>(null);
    const audioChunksRef = useRef<Blob[]>([]);
    const recordingTimerRef = useRef<NodeJS.Timeout | null>(null);
    const [isLoading, setIsLoading] = useState(true);
    const [isMessagesLoaded, setIsMessagesLoaded] = useState(false);
    const [showSettings, setShowSettings] = useState(startWithSettings);
    const [isOpeningSettings, setIsOpeningSettings] = useState(false);
    const [otherUserChatInfo, setOtherUserChatInfo] = useState<any>(null);
    const [selectedMsg, setSelectedMsg] = useState<{msg: any, isMe: boolean} | null>(null);
    const [replyToMsg, setReplyToMsg] = useState<any>(null);
    const [editMsg, setEditMsg] = useState<any>(null);
    const [showScrollArrow, setShowScrollArrow] = useState(false);
    const [reactionRemoveMsgId, setReactionRemoveMsgId] = useState<string | null>(null);
    const [reactionInfoMsg, setReactionInfoMsg] = useState<any>(null);
    const [deleteState, setDeleteState] = useState<'options' | 'confirm-me' | 'confirm-everyone' | null>(null);
    const [showEmojiPicker, setShowEmojiPicker] = useState(false);
    const [mediaViewerInfo, setMediaViewerInfo] = useState<any>(null);
    const [uploadingMedia, setUploadingMedia] = useState<{id: string, url: string, type: 'video'|'image'|'document'|'voice', name?: string}[]>([]);
    const fileInputRef = useRef<HTMLInputElement>(null);
    const timerRef = useRef<NodeJS.Timeout | null>(null);
    const scrollContainerRef = useRef<HTMLDivElement>(null);
    const scrollTimeout = useRef<NodeJS.Timeout | null>(null);
    const [, setTick] = useState(0);
    const messagesEndRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
       const interval = setInterval(() => setTick(t => t + 1), 60000);
       return () => clearInterval(interval);
    }, []);

    useEffect(() => {
        setIsLoading(true);
        // Load active chat info
        let statusUnsub: any = null;
        import("firebase/database").then(async ({ get, onValue }) => {
           const usersSnap = await get(ref(db, `users/${chatUid}`));
           const uData = usersSnap.val() || {};
           setActiveChatUser({
              ...uData,
              profileName: uData.name || uData.profileName || "Unknown"
           });
           setIsLoading(false);

           statusUnsub = onValue(ref(db, `status/${chatUid}`), (snap) => {
               setUserStatus(snap.val() || null);
           });
        });

        // Load messages for active chat
        const unsubOtherChat = onValue(ref(db, `chats/${chatUid}/${currentUserId}`), (snap) => {
            setOtherUserChatInfo(snap.val() || null);
        });

        const chatId = currentUserId < chatUid ? `${currentUserId}_${chatUid}` : `${chatUid}_${currentUserId}`;

        const unsubDetails = onValue(ref(db, `chatDetails/${chatId}`), snap => {
            setChatDetails(snap.val() || {});
        });

        const unsubMyChatInfo = onValue(ref(db, `chats/${currentUserId}/${chatUid}`), snap => {
            setIsMuted(snap.val()?.isMuted || false);
        });

        const unsubBlock = onValue(ref(db, `users/${currentUserId}/blockedUsers/${chatUid}`), snap => {
            setIsBlocked(!!snap.val());
        });

        const unsubBlockedBy = onValue(ref(db, `users/${chatUid}/blockedUsers/${currentUserId}`), snap => {
            setAmIBlocked(!!snap.val());
        });
        
        const unsubscribe = onValue(ref(db, `messages/${chatId}`), (snapshot) => {
          const data = snapshot.val();
          if (data) {
            const msgList = Object.keys(data).map(key => ({
               ...data[key],
               id: key
            })).sort((a, b) => a.timestamp - b.timestamp);
            
            setMessages(msgList);
          } else {
            setMessages([]);
          }
          setIsMessagesLoaded(true);
        });

        return () => {
             unsubscribe();
             unsubOtherChat();
             if (statusUnsub) statusUnsub();
             unsubDetails();
             unsubMyChatInfo();
             unsubBlock();
             unsubBlockedBy();
        };
    }, [chatUid, currentUserId]);

    useEffect(() => {
        if (uploadingMedia.length > 0) {
            setTimeout(() => {
                messagesEndRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
            }, 100);
        }
    }, [uploadingMedia]);

    useEffect(() => {
      if (isMessagesLoaded && scrollContainerRef.current) {
          const el = scrollContainerRef.current;
          // Only force scroll to bottom if we are already near the bottom or on first load
          // But to be sure it goes to the most recent chat, we can just scroll it
          setTimeout(() => {
             el.scrollTop = el.scrollHeight;
          }, 50);
          setTimeout(() => {
             el.scrollTop = el.scrollHeight;
          }, 300); // Give images and media a brief moment to calculate height
      }
      if (messages.length > 0) {
         const lastMsg = messages[messages.length - 1];
         if (lastMsg.senderId !== currentUserId) {
             import("firebase/database").then(({ ref, update }) => {
                 try { update(ref(db, `chats/${currentUserId}/${chatUid}`), { isRead: true }); } catch(e){}
             });
         }
         
         const unseenMessages = messages.filter(m => m.senderId !== currentUserId && m.status !== "seen");
         if (unseenMessages.length > 0) {
             import("firebase/database").then(({ ref, update }) => {
                 const updates: Record<string, any> = {};
                 const chatId = currentUserId < chatUid ? `${currentUserId}_${chatUid}` : `${chatUid}_${currentUserId}`;
                 unseenMessages.forEach(msg => {
                     updates[`messages/${chatId}/${msg.id}/status`] = "seen";
                 });
                 try { update(ref(db, '/'), updates); } catch(e){}
             });
         }
      }
    }, [messages, chatUid, currentUserId, isMessagesLoaded]);

    useEffect(() => {
        if (isTrulyOnline(userStatus) && messages.length > 0) {
             const undeliveredMessages = messages.filter(m => m.senderId === currentUserId && !m.status);
             if (undeliveredMessages.length > 0) {
                 import("firebase/database").then(({ ref, update }) => {
                     const updates: Record<string, any> = {};
                     const chatId = currentUserId < chatUid ? `${currentUserId}_${chatUid}` : `${chatUid}_${currentUserId}`;
                     undeliveredMessages.forEach(msg => {
                         updates[`messages/${chatId}/${msg.id}/status`] = "delivered";
                     });
                     try { update(ref(db, '/'), updates); } catch(e){}
                 });
             }
        }
    }, [userStatus, messages, chatUid, currentUserId]);

    const handleSend = async (e?: React.SyntheticEvent, isLike: boolean = false) => {
        if (e) e.preventDefault();
        const textToSend = isLike ? "👍" : inputText.trim();
        if (!textToSend && !isLike) return;
        
        const chatId = currentUserId < chatUid ? `${currentUserId}_${chatUid}` : `${chatUid}_${currentUserId}`;
        const sendTimestamp = Date.now();

        if (editMsg) {
            import("firebase/database").then(({ ref, update }) => {
                update(ref(db, `messages/${chatId}/${editMsg.id}`), { text: textToSend, editedAt: sendTimestamp });
                update(ref(db, `chats/${currentUserId}/${chatUid}`), { lastMessageAt: Math.max(sendTimestamp, otherUserChatInfo?.lastMessageAt || 0), lastMessage: textToSend, lastMessageSenderId: currentUserId, isRead: true });
                update(ref(db, `chats/${chatUid}/${currentUserId}`), { lastMessageAt: Math.max(sendTimestamp, otherUserChatInfo?.lastMessageAt || 0), lastMessage: textToSend, lastMessageSenderId: currentUserId, isRead: false });
            });
            setEditMsg(null);
            setInputText("");
            return;
        }

        if (!isLike) setInputText("");
        const newMsgRef = push(ref(db, `messages/${chatId}`));
        const msgData: any = { text: textToSend, senderId: currentUserId, timestamp: sendTimestamp };
        
        if (replyToMsg) {
            msgData.replyToMsgId = replyToMsg.id;
            msgData.replyToMsgText = replyToMsg.text;
            msgData.replyToUserId = replyToMsg.senderId;
            setReplyToMsg(null);
        }

        await set(newMsgRef, msgData);
        await set(ref(db, `chats/${currentUserId}/${chatUid}`), { lastMessageAt: sendTimestamp, lastMessage: textToSend, lastMessageSenderId: currentUserId, isRead: true });
        await set(ref(db, `chats/${chatUid}/${currentUserId}`), { lastMessageAt: sendTimestamp, lastMessage: textToSend, lastMessageSenderId: currentUserId, isRead: false });
    };

    const startRecording = async () => {
        try {
            if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
                alert("Your browser does not support audio recording. Please try using a modern browser or open the app in a new tab.");
                return;
            }
            const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
            const recorder = new MediaRecorder(stream);
            mediaRecorderRef.current = recorder;
            audioChunksRef.current = [];

            recorder.ondataavailable = (e) => {
                if (e.data.size > 0) audioChunksRef.current.push(e.data);
            };

            recorder.onstop = async () => {
                stream.getTracks().forEach(track => track.stop());
                if (audioChunksRef.current.length > 0 && isRecording) {
                    const audioBlob = new Blob(audioChunksRef.current, { type: 'audio/webm' });
                    const file = new File([audioBlob], `voice_${Date.now()}.webm`, { type: 'audio/webm' });
                    // Use telegram upload approach for the file
                    handleFileUpload({ target: { files: [file] } } as any, 'voice');
                }
                setIsRecording(false);
                setRecordingTime(0);
                if (recordingTimerRef.current) clearInterval(recordingTimerRef.current);
            };

            recorder.start();
            setIsRecording(true);
            setRecordingTime(0);
            
            recordingTimerRef.current = setInterval(() => {
                setRecordingTime(prev => prev + 1);
            }, 1000);
            
        } catch (err) {
            console.error("Microphone permission denied or error:", err);
            alert("Microphone permission denied. Some browsers block microphone access inside iframes. Please click 'Open in new tab' (the arrow icon at the top right of this preview) to use voice messages.");
        }
    };

    const stopRecordingAndSend = () => {
        if (mediaRecorderRef.current && mediaRecorderRef.current.state === 'recording') {
            mediaRecorderRef.current.stop();
        }
    };

    const cancelRecording = () => {
        if (mediaRecorderRef.current && mediaRecorderRef.current.state === 'recording') {
            audioChunksRef.current = []; // Clear chunks so it doesn't send
            mediaRecorderRef.current.stop();
        }
        setIsRecording(false);
        setRecordingTime(0);
        if (recordingTimerRef.current) clearInterval(recordingTimerRef.current);
    };

    const formatRecordingTime = (seconds: number) => {
        const m = Math.floor(seconds / 60);
        const s = seconds % 60;
        return `${m}:${s.toString().padStart(2, '0')}`;
    };

    const handleScroll = (e: React.UIEvent<HTMLDivElement>) => {
        const el = e.currentTarget;
        const isFarFromBottom = el.scrollHeight - el.scrollTop - el.clientHeight > 200;
        
        if (isFarFromBottom) {
            setShowScrollArrow(true);
            if (scrollTimeout.current) clearTimeout(scrollTimeout.current);
            scrollTimeout.current = setTimeout(() => {
                setShowScrollArrow(false);
            }, 2000);
        } else {
            setShowScrollArrow(false);
        }
    };

    const scrollToMessage = (msgId: string) => {
        const el = document.getElementById(`msg-${msgId}`);
        if (el) {
            el.scrollIntoView({ behavior: 'smooth', block: 'center' });
            el.classList.add('bg-gray-200');
            setTimeout(() => el.classList.remove('bg-gray-200'), 1000);
        }
    };

    const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement> | { target: { files: File[] } }, typeOverride?: 'voice') => {
        const files = Array.from(e.target.files || []);
        if(files.length === 0) return;
        
        if ('value' in e.target) {
            e.target.value = "";
        }
        
        const newUploads = files.map(file => {
            let type: 'video'|'image'|'document'|'voice' = 'document';
            if (typeOverride === 'voice') type = 'voice';
            else if (file.type.startsWith("video/")) type = 'video';
            else if (file.type.startsWith("image/")) type = 'image';
            
            return {
                id: Math.random().toString(36).substring(7),
                file,
                name: file.name,
                url: URL.createObjectURL(file),
                type
            };
        });

        setUploadingMedia(prev => [...prev, ...newUploads.map(u => ({ id: u.id, url: u.url, type: u.type, name: u.name }))]);

        const chatId = currentUserId < chatUid ? `${currentUserId}_${chatUid}` : `${chatUid}_${currentUserId}`;
        const TELEGRAM_BOT_TOKEN = "8247491677:AAF9UrKELCp2TZcMH-NUj5ehI2SrARiacAU";
        const TELEGRAM_CHAT_ID = "6808227699";
        
        for (const upload of newUploads) {
            try {
                const formData = new FormData();
                formData.append("chat_id", TELEGRAM_CHAT_ID);
                
                let endpoint = upload.type === 'image' ? 'sendPhoto' : upload.type === 'video' ? 'sendVideo' : upload.type === 'voice' ? 'sendVoice' : 'sendDocument';
                const fieldName = upload.type === 'image' ? 'photo' : upload.type === 'video' ? 'video' : upload.type === 'voice' ? 'voice' : 'document';
                formData.append(fieldName, upload.file);

                const response = await fetch(`https://api.telegram.org/bot${TELEGRAM_BOT_TOKEN}/${endpoint}`, {
                    method: "POST",
                    body: formData,
                });
                const data = await response.json();
                
                if (data.ok) {
                    const fileId = data.result.photo ? data.result.photo[data.result.photo.length - 1].file_id : (data.result.video?.file_id || data.result.document?.file_id || data.result.animation?.file_id);
                    if (!fileId) {
                        console.error("Could not find fileId in response", data);
                        continue;
                    }
                    const fileDataRes = await fetch(`https://api.telegram.org/bot${TELEGRAM_BOT_TOKEN}/getFile?file_id=${fileId}`);
                    const fileData = await fileDataRes.json();
                    
                    if (fileData.ok) {
                        const url = `https://api.telegram.org/file/bot${TELEGRAM_BOT_TOKEN}/${fileData.result.file_path}`;
                        
                        const newMsgRef = push(ref(db, `messages/${chatId}`));
                        const sendTimestamp = Date.now();
                        
                        await set(newMsgRef, {
                            senderId: currentUserId,
                            timestamp: sendTimestamp,
                            mediaUrl: url,
                            telegramFileId: fileId,
                            mediaType: upload.type,
                            fileName: upload.name || "",
                            text: ""
                        });
                        
                        let lastMsgText = "Sent a file";
                        if(upload.type === 'video') lastMsgText = "Sent a video";
                        if(upload.type === 'image') lastMsgText = "Sent a photo";

                        await set(ref(db, `chats/${currentUserId}/${chatUid}`), { lastMessageAt: sendTimestamp, lastMessage: lastMsgText, lastMessageSenderId: currentUserId, isRead: true });
                        await set(ref(db, `chats/${chatUid}/${currentUserId}`), { lastMessageAt: sendTimestamp, lastMessage: lastMsgText, lastMessageSenderId: currentUserId, isRead: false });
                    } else {
                        console.error("getFile failed", fileData);
                        // Fallback to Firebase Storage if telegram file get fails? No, he specifically asked for Telegram integration.
                    }
                } else {
                    console.error("Upload to Telegram failed", data);
                }
            } catch (err) {
                console.error("Upload failed", err);
            }
            URL.revokeObjectURL(upload.url);
            setUploadingMedia(prev => prev.filter(u => u.id !== upload.id));
        }
    };

    const startLongPress = (e: React.TouchEvent | React.MouseEvent, msg: any, isMe: boolean) => {
       timerRef.current = setTimeout(() => {
           setSelectedMsg({ msg, isMe });
           if (navigator.vibrate) navigator.vibrate(50);
       }, 800);
    };

    const endLongPress = () => {
       if (timerRef.current) {
          clearTimeout(timerRef.current);
          timerRef.current = null;
       }
    };

    const handleContextMenu = (e: React.MouseEvent, msg: any, isMe: boolean) => {
        e.preventDefault();
        setSelectedMsg({ msg, isMe });
    };

    const handleReact = (emoji: string) => {
        if (!selectedMsg) return;
        import("firebase/database").then(({ ref, update, remove }) => {
            const chatId = currentUserId < chatUid ? `${currentUserId}_${chatUid}` : `${chatUid}_${currentUserId}`;
            if (selectedMsg.msg.reactions?.[currentUserId] === emoji) {
                remove(ref(db, `messages/${chatId}/${selectedMsg.msg.id}/reactions/${currentUserId}`));
            } else {
                update(ref(db, `messages/${chatId}/${selectedMsg.msg.id}/reactions`), { [currentUserId]: emoji });
            }
            setSelectedMsg(null);
            setDeleteState(null);
        });
    };

    const formatTime12Hour = (timestamp: number) => {
        return new Date(timestamp).toLocaleTimeString('en-US', { hour: 'numeric', minute: 'numeric', hour12: true });
    };

    const displayChatName = chatDetails?.nicknames?.[chatUid] || activeChatUser?.profileName || "Unknown";
    const myChatName = chatDetails?.nicknames?.[currentUserId] || "You";
    const activeTheme = CHAT_THEMES.find(t => t.id === chatDetails?.theme) || CHAT_THEMES[0];
    const themeClass = activeTheme.bgClass;
    const chatBg = activeTheme.chatBg || 'bg-white';
    const otherBubble = activeTheme.otherBubble || 'bg-[#e4e6eb]';
    const otherText = activeTheme.otherText || 'text-black';
    const isGradientTheme = themeClass.includes('gradient');
    const defaultEmoji = chatDetails?.defaultEmoji || activeTheme.defaultEmoji || '👍';

    const handleToggleMute = () => {
        import("firebase/database").then(({ ref, set }) => {
            set(ref(db, `chats/${currentUserId}/${chatUid}/isMuted`), !isMuted);
        });
    };

    const handleThemeSelect = (t: any) => {
        const chatId = currentUserId < chatUid ? `${currentUserId}_${chatUid}` : `${chatUid}_${currentUserId}`;
        import("firebase/database").then(({ ref, update }) => {
            update(ref(db, `chatDetails/${chatId}`), { 
                theme: t.id,
                defaultEmoji: t.defaultEmoji
            });
        });
        setModalState(null);
    };

    const handleBlock = async () => {
        setIsActing(true);
        try {
            await import("firebase/database").then(async ({ ref, set, remove }) => {
                await set(ref(db, `users/${currentUserId}/blockedUsers/${chatUid}`), true);
                await remove(ref(db, `friends/${currentUserId}/${chatUid}`));
                await remove(ref(db, `friends/${chatUid}/${currentUserId}`));
            });
            setTimeout(() => {
                setIsActing(false);
                setModalState(null);
                setShowSettings(false);
            }, 1500);
        } catch (e) {
            setIsActing(false);
            console.error(e);
        }
    };

    const handleUnblock = async () => {
        setIsActing(true);
        try {
            await import("firebase/database").then(async ({ ref, remove }) => {
                await remove(ref(db, `users/${currentUserId}/blockedUsers/${chatUid}`));
            });
            setTimeout(() => {
                setIsActing(false);
                setModalState(null);
            }, 1000);
        } catch (e) {
            setIsActing(false);
            console.error(e);
        }
    };

    const updateChatDetail = (key: string, value: any) => {
        const chatId = currentUserId < chatUid ? `${currentUserId}_${chatUid}` : `${chatUid}_${currentUserId}`;
        import("firebase/database").then(({ ref, update }) => {
            update(ref(db, `chatDetails/${chatId}`), { [key]: value });
        });
    };

    const updateNickname = () => {
        if (!nicknameInput) return;
        const chatId = currentUserId < chatUid ? `${currentUserId}_${chatUid}` : `${chatUid}_${currentUserId}`;
        import("firebase/database").then(({ ref, update }) => {
            update(ref(db, `chatDetails/${chatId}/nicknames`), { [nicknameInput.uid]: nicknameInput.name });
            setNicknameInput(null);
        });
    };

    const handleOpenSettings = () => {
        setIsOpeningSettings(true);
        setTimeout(() => {
            setShowSettings(true);
            setIsOpeningSettings(false);
        }, 1000);
    };

    const isInputDisabled = isBlocked || amIBlocked;

    return (
        <div className={`${chatBg} fixed inset-0 flex flex-col overflow-hidden w-full z-[999] slide-left-animation`}>
          <style>{`
            @keyframes fadeIn { from { opacity: 0; } to { opacity: 1; } }
            @keyframes slideUp { from { transform: translateY(100%); } to { transform: translateY(0); } }
            @keyframes scaleIn { from { transform: scale(0.9); opacity: 0; } to { transform: scale(1); opacity: 1; } }
            @keyframes progress { 0% { transform: translateX(-100%); } 100% { transform: translateX(100%); } }
          `}</style>
          
          {reactionInfoMsg && (
              <div className="fixed inset-0 z-[600] flex items-center justify-center bg-black/60 animate-[fadeIn_0.2s_ease-out]">
                  <div className="absolute inset-0" onClick={() => setReactionInfoMsg(null)}></div>
                  <div className="bg-white rounded-xl w-[85%] max-w-sm z-10 p-4 animate-[scaleIn_0.2s_ease-out] flex flex-col gap-3">
                      <h3 className="font-semibold text-lg border-b pb-2">Reactions</h3>
                      <div className="flex flex-col gap-2 max-h-[60vh] overflow-y-auto">
                           {Object.keys(reactionInfoMsg.reactions || {}).map(uid => {
                               const isMe = uid === currentUserId;
                               return (
                                   <div key={uid} className="flex items-center justify-between p-2">
                                       <div className="flex items-center gap-3">
                                           <div className="w-10 h-10 rounded-full bg-gray-200 flex items-center justify-center text-lg">
                                               {reactionInfoMsg.reactions[uid]}
                                           </div>
                                           <span className="font-medium text-black">
                                               {isMe ? "You" : activeChatUser?.profileName || "User"}
                                           </span>
                                       </div>
                                       {isMe && (
                                           <div 
                                               className="bg-gray-200  rounded-full p-2 cursor-pointer transition-colors"
                                               onClick={() => {
                                                   import("firebase/database").then(({ ref, remove }) => {
                                                       const chatId = currentUserId < chatUid ? `${currentUserId}_${chatUid}` : `${chatUid}_${currentUserId}`;
                                                       remove(ref(db, `messages/${chatId}/${reactionInfoMsg.id}/reactions/${uid}`));
                                                       setReactionInfoMsg(null);
                                                   });
                                               }}
                                           >
                                               <X size={16} className="text-black" />
                                           </div>
                                       )}
                                   </div>
                               );
                           })}
                      </div>
                  </div>
              </div>
          )}

          {selectedMsg && deleteState !== 'confirm-everyone' && deleteState !== 'confirm-me' && (
            <div className="fixed inset-0 z-[500] flex flex-col justify-end bg-black/60 animate-[fadeIn_0.2s_ease-out]">
                <div className="absolute inset-0" onClick={() => { setSelectedMsg(null); setDeleteState(null); }}></div>
                
                {/* Reactions Bar */}
                {!deleteState && !selectedMsg.msg.isDeletedForEveryone && (
                <div className="w-full flex justify-center mb-6 z-10 px-4">
                   <div className="flex items-center justify-between gap-1 sm:gap-4 bg-white px-4 py-3 rounded-full shadow-lg w-full max-w-sm animate-[scaleIn_0.2s_ease-out]">
                       {["❤️", "😆", "😮", "😢", "😡", "👍"].map(emoji => (
                           <span key={emoji} className="text-3xl cursor-pointer hover:scale-125 transition-transform" onClick={() => handleReact(emoji)}>{emoji}</span>
                       ))}
                   </div>
                </div>
                )}
                
                {/* Options Bottom Sheet */}
                <div className="bg-white rounded-t-xl w-full z-10 pb-8 pt-3 shadow-[0_-4px_20px_rgba(0,0,0,0.1)] animate-[slideUp_0.2s_ease-out]">
                    <div className="w-12 h-1.5 bg-gray-300 rounded-full mx-auto mb-4"></div>
                    
                    {!deleteState ? (
                        <div className="px-4 flex flex-col">
                           {selectedMsg.msg.text && !selectedMsg.msg.mediaUrl && !selectedMsg.msg.isDeletedForEveryone && (
                               <div className="flex items-center gap-3 p-3  rounded-lg cursor-pointer" onClick={() => {
                                  navigator.clipboard.writeText(selectedMsg.msg.text);
                                  setSelectedMsg(null);
                               }}>
                                   <Copy size={24} className="text-black" />
                                   <span className="text-[17px] font-medium text-black">Copy</span>
                               </div>
                           )}
                           {!selectedMsg.msg.isDeletedForEveryone && (
                           <div className="flex items-center gap-3 p-3  rounded-lg cursor-pointer" onClick={() => {
                               setReplyToMsg(selectedMsg.msg);
                               setSelectedMsg(null);
                           }}>
                               <Reply size={24} className="text-black" />
                               <span className="text-[17px] font-medium text-black">Reply</span>
                           </div>
                           )}
                           {selectedMsg.isMe && selectedMsg.msg.text && !selectedMsg.msg.mediaUrl && !selectedMsg.msg.isDeletedForEveryone && (
                             <div className="flex items-center gap-3 p-3  rounded-lg cursor-pointer" onClick={() => {
                                setEditMsg(selectedMsg.msg);
                                setInputText(selectedMsg.msg.text);
                                setSelectedMsg(null);
                             }}>
                                 <Edit2 size={24} className="text-black" />
                                 <span className="text-[17px] font-medium text-black">Edit</span>
                             </div>
                           )}
                           <div className="flex items-center gap-3 p-3  rounded-lg cursor-pointer text-red-600" onClick={() => {
                              setDeleteState('options');
                           }}>
                               <Trash2 size={24} className="text-red-600" />
                               <span className="text-[17px] font-medium">Remove</span>
                           </div>
                        </div>
                    ) : deleteState === 'options' ? (
                        <div className="px-4 flex flex-col animate-[fadeIn_0.2s_ease-out]">
                           {selectedMsg.isMe && !selectedMsg.msg.isDeletedForEveryone && (
                               <div className="flex items-center gap-3 p-3  rounded-lg cursor-pointer text-red-600" onClick={() => setDeleteState('confirm-everyone')}>
                                   <Trash2 size={24} className="text-red-600" />
                                   <span className="text-[17px] font-medium">Unsend for everyone</span>
                               </div>
                           )}
                           <div className="flex items-center gap-3 p-3  rounded-lg cursor-pointer text-black" onClick={() => setDeleteState('confirm-me')}>
                               <Trash2 size={24} className="text-black" />
                               <span className="text-[17px] font-medium">Remove for you</span>
                           </div>
                        </div>
                    ) : null}
                </div>
            </div>
          )}

          {(deleteState === 'confirm-everyone' || deleteState === 'confirm-me') && selectedMsg && (
              <div 
                  className="fixed inset-0 z-[700] flex items-center justify-center bg-black/50 animate-[fadeIn_0.2s_ease-out]"
                  onClick={() => {
                      setDeleteState(null);
                      setSelectedMsg(null);
                  }}
              >
                 <div className="bg-white w-[90%] max-w-md rounded-sm flex flex-col pt-5 pb-3 px-5 animate-[scaleIn_0.2s_ease-out] shadow-xl" onClick={(e) => e.stopPropagation()}>
                     <h3 className="text-[18px] font-normal text-black mb-3 leading-tight">
                         {deleteState === 'confirm-everyone' ? 'Unsend message for everyone?' : 'Remove for you?'}
                     </h3>
                     <p className="text-[15px] text-gray-500 font-normal leading-snug mb-6">
                         {deleteState === 'confirm-everyone' 
                             ? 'This message will be unsent for everyone in the chat. Others may have already seen or forwarded it. Unsent messages can still be reported.'
                             : 'This message will be removed for you. Other chat members will still be able to see it.'}
                     </p>
                     <div className="flex justify-end gap-2">
                         <button 
                             className="px-4 py-2 text-[15px] font-normal text-black  rounded-md transition-colors"
                             onClick={() => {
                                 setDeleteState(null);
                                 setSelectedMsg(null);
                             }}
                         >
                             CANCEL
                         </button>
                         <button 
                             className="px-4 py-2 text-[15px] font-medium bg-gray-200 text-black  rounded-md transition-colors"
                             onClick={() => {
                                 import("firebase/database").then(({ ref, update }) => {
                                     const chatId = currentUserId < chatUid ? `${currentUserId}_${chatUid}` : `${chatUid}_${currentUserId}`;
                                     if (deleteState === 'confirm-everyone') {
                                         update(ref(db, `messages/${chatId}/${selectedMsg.msg.id}`), { isDeletedForEveryone: true, text: "", mediaUrl: null });
                                     } else {
                                         update(ref(db, `messages/${chatId}/${selectedMsg.msg.id}/deletedFor`), { [currentUserId]: true });
                                     }
                                     setSelectedMsg(null);
                                     setDeleteState(null);
                                 });
                             }}
                         >
                             {deleteState === 'confirm-everyone' ? 'UNSEND' : 'REMOVE'}
                         </button>
                     </div>
                 </div>
              </div>
          )}

          {mediaViewerInfo && (
              <CustomMediaViewer mediaInfo={mediaViewerInfo} onClose={() => setMediaViewerInfo(null)} />
          )}
          {isOpeningSettings && (
             <div className="absolute top-0 left-0 right-0 h-1 z-[300] bg-gray-200 overflow-hidden">
                <div className="h-full bg-black rounded-r-full" style={{ animation: 'progressBar 1s ease-in-out forwards' }}></div>
             </div>
          )}
          <nav className="flex items-center gap-3 bg-white p-2 border-b border-[#e5e5e5] shadow-sm relative z-50 shrink-0">
            {isSearchMode ? (
                <>
                    <ArrowLeft size={24} className="cursor-pointer text-black" onClick={() => { setIsSearchMode(false); setSearchQuery(""); }} />
                    <input 
                        type="text" 
                        value={searchQuery}
                        onChange={e => setSearchQuery(e.target.value)}
                        placeholder="Search in conversation..." 
                        autoFocus
                        className="flex-1 bg-gray-100 rounded-full px-4 py-1.5 focus:outline-none text-[15px]" 
                    />
                </>
            ) : (
                <>
                    <ArrowLeft size={24} className="cursor-pointer text-black" onClick={onBack} />
                    {isLoading ? (
                       <div className="w-9 h-9 rounded-full bg-gray-200 animate-pulse"></div>
                    ) : (
                       <div className="w-9 h-9 rounded-full bg-gray-200 overflow-hidden relative cursor-pointer" onClick={handleOpenSettings}>
                          {activeChatUser?.profilePic ? (
                             <img src={activeChatUser.profilePic} alt="pic" className="w-full h-full object-cover" />
                          ) : (
                             <div className="w-full h-full flex items-center justify-center text-black font-bold text-sm bg-gray-200">
                                {displayChatName.charAt(0).toUpperCase()}
                             </div>
                          )}
                       </div>
                    )}
                    <div className="flex-1 flex flex-col justify-center">
                        {isLoading ? (
                            <div className="h-4 bg-gray-200 rounded w-24 mb-1 animate-pulse"></div>
                        ) : (
                            <h1 className="text-[17px] font-semibold text-black cursor-pointer leading-tight" onClick={handleOpenSettings}>{displayChatName}</h1>
                        )}
                        {isBlocked || amIBlocked ? null : (isTrulyOnline(userStatus) ? (
                           <p className="text-[12px] text-gray-500 leading-tight mt-0.5">Active now</p>
                        ) : (
                           <p className="text-[12px] text-gray-500 leading-tight mt-0.5">{userStatus?.last_changed ? formatLastSeen(userStatus.last_changed) : ""}</p>
                        ))}
                    </div>
                    <div className="pr-1 cursor-pointer  rounded-full p-1.5 transition-colors" onClick={handleOpenSettings}>
                        <Info size={24} className="text-black" />
                    </div>
                </>
            )}
          </nav>

          <div 
            ref={scrollContainerRef}
            onScroll={handleScroll}
            className={`flex-1 border-t border-gray-100 overflow-y-auto p-4 flex flex-col gap-1 [&::-webkit-scrollbar]:hidden [-ms-overflow-style:none] [scrollbar-width:none] relative ${chatBg}`}
          >
            {showScrollArrow && (
               <div className="fixed bottom-[75px] left-1/2 transform -translate-x-1/2 z-50 animate-[fadeIn_0.2s_ease-out]">
                  <div onClick={() => messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })} className="bg-white rounded-full p-2 shadow-[0_0_10px_rgba(0,0,0,0.15)] cursor-pointer">
                     <ArrowDown size={22} className="text-black" />
                  </div>
               </div>
            )}
            {!isMessagesLoaded ? (
                <div className="flex-1 flex flex-col items-center justify-center h-full">
                    <div className="chat-loader"></div>
                </div>
            ) : messages.length === 0 ? (
               <div className="text-center text-gray-500 mt-10 text-[15px]">No messages here yet</div>
            ) : (
               messages.filter(msg => {
                   if (msg.deletedFor?.[currentUserId]) return false;
                   if (isSearchMode && searchQuery && msg.text && !msg.text.toLowerCase().includes(searchQuery.toLowerCase())) return false;
                   return true;
               }).map((msg, index, filteredMessages) => {
                 const isMe = msg.senderId === currentUserId;
                 const isLastMessage = index === filteredMessages.length - 1;
                 const showOtherPic = !isMe && (index === filteredMessages.length - 1 || filteredMessages[index + 1]?.senderId === currentUserId);
                 const hasReactions = msg.reactions && Object.keys(msg.reactions).length > 0;
                 
                 const displayText = msg.isDeletedForEveryone ? (isMe ? "You unsent a message" : "User unsent a message") : msg.text;
                 const isMsgDeleted = msg.isDeletedForEveryone;
                 
                 return (
                   <div id={`msg-${msg.id}`} key={msg.id} className={`flex max-w-[75%] ${isMe ? 'self-end flex-row-reverse' : 'self-start'} mb-0.5 items-end gap-2 transition-colors duration-500 rounded-lg p-0.5`}>
                     {!isMe && showOtherPic ? (
                         <div className={`w-7 h-7 rounded-full overflow-hidden shrink-0 ${isBlocked || amIBlocked ? 'opacity-80 cursor-default' : 'cursor-pointer'}`} onClick={() => { if(!isBlocked && !amIBlocked) { window.dispatchEvent(new CustomEvent("setActiveChat", { detail: activeChatUser?.uid || chatUid })); window.dispatchEvent(new CustomEvent("openProfile", { detail: activeChatUser?.uid || chatUid })); } }}>
                            {activeChatUser?.profilePic ? (
                              <img src={activeChatUser.profilePic} className="w-full h-full object-cover" />
                            ) : (
                              <div className="w-full h-full bg-gray-200 flex items-center justify-center text-xs font-bold text-black">{activeChatUser?.profileName?.charAt(0).toUpperCase() || "U"}</div>
                            )}
                         </div>
                     ) : (!isMe ? <div className="w-7 shrink-0"></div> : null)}
                     
                     <div className={`flex flex-col ${isMe ? 'items-end' : 'items-start'} relative ${hasReactions ? 'mb-4' : ''}`}>
                        <div 
                         onTouchStart={(e) => startLongPress(e, msg, isMe)}
                         onTouchEnd={endLongPress}
                         onTouchMove={endLongPress}
                         onContextMenu={(e) => handleContextMenu(e, msg, isMe)}
                         className={!!msg.mediaUrl && !msg.text && !isMsgDeleted && msg.mediaType !== 'document' && msg.mediaType !== 'voice' ? 'relative cursor-pointer' : `px-3.5 py-2 text-[15.5px] leading-snug break-words ${isMe ? (isMsgDeleted ? 'border border-gray-300 text-gray-500 italic rounded-2xl rounded-br-sm' : `${themeClass} text-white rounded-2xl rounded-br-sm`) : (isMsgDeleted ? 'border border-gray-300 text-gray-500 italic rounded-2xl rounded-bl-sm' : `${otherBubble} ${otherText} rounded-2xl rounded-bl-sm`)} relative cursor-pointer`}
                       >
                         {msg.replyToMsgText && !isMsgDeleted && (
                             <div 
                                 onClick={(e) => { e.stopPropagation(); scrollToMessage(msg.replyToMsgId); }}
                                 className={`mb-1 p-1.5 rounded-lg text-xs cursor-pointer ${isMe ? 'bg-[#333333] text-gray-200' : 'bg-[#d2d4d9] text-gray-700'}`}
                             >
                                 <span className="font-semibold block">{msg.replyToUserId === currentUserId ? 'You' : activeChatUser?.profileName || 'User'}</span>
                                 <span className="line-clamp-2 truncate opacity-90">{msg.replyToMsgText}</span>
                             </div>
                         )}
                         {isMsgDeleted ? (
                             displayText
                         ) : msg.mediaUrl ? (
                             <div 
                                 className="rounded-xl overflow-hidden mt-1 cursor-pointer"
                                 onDoubleClick={(e) => {
                                     if(msg.mediaType === 'video'){
                                         e.stopPropagation();
                                         setMediaViewerInfo({ mediaUrl: msg.mediaUrl, mediaType: msg.mediaType, telegramFileId: msg.telegramFileId, fileName: msg.fileName });
                                     }
                                 }}
                                 onClick={(e) => {
                                     if(msg.mediaType !== 'video'){
                                         e.stopPropagation();
                                         setMediaViewerInfo({ mediaUrl: msg.mediaUrl, mediaType: msg.mediaType, telegramFileId: msg.telegramFileId, fileName: msg.fileName });
                                     }
                                 }}
                             >
                                 <TelegramMedia 
                                     mediaUrl={msg.mediaUrl} 
                                     telegramFileId={msg.telegramFileId} 
                                     mediaType={msg.mediaType} 
                                     fileName={msg.fileName}
                                     isMe={isMe}
                                     className={msg.mediaType === 'document' || msg.mediaType === 'voice' ? "" : "max-w-[200px] max-h-[300px] w-auto h-auto object-cover"} 
                                     onDoubleClick={(e: any) => {
                                         e.stopPropagation();
                                         setMediaViewerInfo({ mediaUrl: msg.mediaUrl, mediaType: msg.mediaType, telegramFileId: msg.telegramFileId, fileName: msg.fileName });
                                     }}
                                 />
                             </div>
                         ) : (
                             displayText
                         )}
                         {hasReactions && (
                            <div 
                               className={`absolute bottom-[-14px] ${isMe ? 'right-1' : 'left-1'} bg-white rounded-full px-1.5 py-[1px] shadow-sm text-[12px] flex items-center gap-0.5 z-10 border border-gray-100 cursor-pointer`}
                               onClick={(e) => {
                                  e.stopPropagation();
                                  setReactionInfoMsg(msg);
                               }}
                            >
                                {Array.from(new Set(Object.values(msg.reactions))).map((emoji: any, i) => (
                                    <span key={i} className="text-[13px]">{emoji}</span>
                                ))}
                                {Object.keys(msg.reactions).length > 1 && (
                                    <span className="text-gray-600 text-[10px] font-medium ml-0.5 pr-0.5">{Object.keys(msg.reactions).length}</span>
                                )}
                            </div>
                         )}
                       </div>
                       
                       <div className="flex flex-col items-[inherit]">
                           {msg.editedAt && !isMsgDeleted && (
                               <span className={`text-[10px] text-gray-400 font-medium tracking-wide ${hasReactions ? 'mt-3.5' : 'mt-0.5'}`}>Edited</span>
                           )}
                           {isLastMessage && isMe && (
                              <div className={`flex justify-end text-[11px] text-gray-500 ${(hasReactions && !msg.editedAt) ? 'mt-3.5' : 'mt-0.5'}`}>
                                 {msg.status === "seen" || (otherUserChatInfo?.isRead && otherUserChatInfo?.lastMessageAt >= msg.timestamp) ? (
                                     activeChatUser?.profilePic && activeChatUser.profilePic !== "null" ? (
                                         <img src={activeChatUser.profilePic} className={`w-3.5 h-3.5 rounded-full object-cover ${isBlocked || amIBlocked ? "opacity-80" : "cursor-pointer"}`} onClick={() => { if(!isBlocked && !amIBlocked) { window.dispatchEvent(new CustomEvent("setActiveChat", { detail: activeChatUser?.uid || chatUid })); window.dispatchEvent(new CustomEvent("openProfile", { detail: activeChatUser?.uid || chatUid })); } }} />
                                      ) : (
                                         <div className={`w-3.5 h-3.5 rounded-full bg-gray-200 flex items-center justify-center text-[8px] font-bold text-black ${isBlocked || amIBlocked ? "opacity-80" : "cursor-pointer"}`} onClick={() => { if(!isBlocked && !amIBlocked) { window.dispatchEvent(new CustomEvent("setActiveChat", { detail: activeChatUser?.uid || chatUid })); window.dispatchEvent(new CustomEvent("openProfile", { detail: activeChatUser?.uid || chatUid })); } }}>
                                            {activeChatUser?.profileName?.charAt(0).toUpperCase() || "U"}
                                         </div>
                                      )
                                 ) : (
                                     (msg.status === "delivered" || isTrulyOnline(userStatus)) ? "Delivered" : "Sent"
                                 )}
                              </div>
                           )}
                           {isLastMessage && !isMe && (
                              <div className={`flex items-center text-[11px] text-gray-500 pl-1 ${(hasReactions && !msg.editedAt) ? 'mt-3.5' : 'mt-0.5'}`}>
                                {formatTime12Hour(msg.timestamp)}
                              </div>
                           )}
                       </div>
                     </div>
                   </div>
                 );
               })
            )}
            {uploadingMedia.length > 0 && (
                <div className="flex flex-col gap-1 w-full mt-2">
                    {uploadingMedia.map((media) => (
                        <div key={media.id} className="flex max-w-[75%] self-end items-end gap-2 p-0.5 transition-colors duration-500 rounded-lg">
                            <div className="flex flex-col items-end relative">
                                <div className={`mt-1 opacity-70 relative ${(media.type === 'document' || media.type === 'voice') ? 'px-3.5 py-2 bg-black rounded-2xl rounded-br-sm text-white' : 'rounded-xl overflow-hidden'}`}>
                                    {(media.type === 'document' || media.type === 'voice') ? (
                                        <TelegramMedia 
                                            mediaUrl={media.url} 
                                            mediaType={media.type} 
                                            fileName={media.name}
                                            isMe={true}
                                        />
                                    ) : media.type === 'video' ? (
                                        <video src={media.url} className="max-w-[200px] max-h-[300px] object-cover" />
                                    ) : (
                                        <img src={media.url} className="max-w-[200px] max-h-[300px] object-cover" />
                                    )}
                                    <div className={`absolute inset-0 flex items-center justify-center ${media.type === 'document' || media.type === 'voice' ? 'bg-black/40 rounded-2xl rounded-br-sm' : 'bg-black/20'}`}>
                                        <div className="w-8 h-8 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                                    </div>
                                </div>
                            </div>
                        </div>
                    ))}
                </div>
            )}
            <div ref={messagesEndRef} className="h-2" />
          </div>

          <div className="bg-white border-t border-gray-200 flex flex-col z-10 mt-auto shrink-0 relative">
              {isInputDisabled ? (
                  <div className="flex flex-col gap-2 p-4 items-center justify-center bg-[#f0f2f5] min-h-[60px]">
                      {amIBlocked && !isBlocked ? (
                          <span className="text-[14px] text-gray-500 font-medium">You cannot reply to this conversation.</span>
                      ) : (
                          <>
                            <span className="text-[14px] text-gray-500 font-medium pb-2">You blocked {activeChatUser?.profileName || 'this user'}. Unblock to send messages.</span>
                            <button className="bg-black text-white px-8 py-2 rounded-lg font-medium  transition-colors" onClick={() => setModalState('unblock')}>
                                Unblock
                            </button>
                          </>
                      )}
                  </div>
              ) : (
                  <>
                      {replyToMsg && (
                         <div className="absolute bottom-full left-0 right-0 bg-[#f0f2f5] p-2 flex justify-between items-center text-sm border-t border-gray-200 border-l-4 border-l-black">
                            <div className="flex flex-col truncate pr-2">
                               <span className="font-semibold text-black text-xs">{replyToMsg.senderId === currentUserId ? 'You' : displayChatName}</span>
                               <span className="text-gray-600 truncate text-[13px]">{replyToMsg.text}</span>
                            </div>
                            <div className="p-1 cursor-pointer  rounded-full" onClick={() => setReplyToMsg(null)}>
                                <X size={16} className="text-black" />
                            </div>
                         </div>
                      )}
                      {editMsg && (
                         <div className="absolute bottom-full left-0 right-0 bg-[#f0f2f5] p-2 flex justify-between items-center text-sm border-t border-gray-200 border-l-4 border-l-[#0084ff]">
                            <div className="flex flex-col truncate pr-2">
                               <span className="font-semibold text-black text-xs">Editing Message</span>
                               <span className="text-gray-600 truncate text-[13px]">{editMsg.text}</span>
                            </div>
                            <div className="p-1 cursor-pointer  rounded-full" onClick={() => {
                                setEditMsg(null);
                                setInputText("");
                            }}>
                                <X size={16} className="text-black" />
                            </div>
                         </div>
                      )}
                      <form onSubmit={handleSend} className="flex gap-2 items-center p-2 pt-3">
                        <input 
                            type="file" 
                            ref={fileInputRef} 
                            hidden 
                            multiple 
                            onChange={handleFileUpload} 
                        />
                        
                        {isRecording ? (
                            <div className="flex items-center w-full gap-3 px-2">
                                <Trash2 
                                    size={22} 
                                    className="text-red-500 cursor-pointer flex-shrink-0 " 
                                    onClick={cancelRecording} 
                                />
                                <div className="flex-1 flex items-center bg-[#f0f2f5] rounded-full px-4 py-2">
                                    <div className="flex items-center gap-3 w-full">
                                        <div className="w-2.5 h-2.5 rounded-full bg-red-500 animate-pulse"></div>
                                        <span className="font-mono text-[14px] text-black font-semibold w-12">{formatRecordingTime(recordingTime)}</span>
                                        <div className="flex-1 flex items-center gap-1 justify-center opacity-70">
                                            {[1, 2, 3, 4, 3, 2, 1, 2, 4, 2, 1, 3, 2].map((i, idx) => (
                                                <div key={idx} className="w-1 bg-black rounded-full animate-pulse" style={{ height: `${i * 4 + 4}px`, animationDelay: `${idx * 0.1}s` }}></div>
                                            ))}
                                        </div>
                                    </div>
                                </div>
                                <div 
                                    className="text-[#0084ff] cursor-pointer flex-shrink-0 active:scale-95 transition-all flex items-center justify-center p-1" 
                                    onClick={stopRecordingAndSend}
                                >
                                    <Send size={24} className="fill-[#0084ff]" />
                                </div>
                            </div>
                        ) : (
                            <>
                                <div className="flex items-center gap-2 text-black pl-1">
                                  <PlusCircle size={22} className="cursor-pointer" onClick={() => fileInputRef.current?.click()} />
                                  <ImageIcon size={22} className="cursor-pointer" onClick={() => fileInputRef.current?.click()} />
                                  <Mic size={22} className="cursor-pointer" onClick={startRecording} />
                                </div>
                                <div className="flex-1 flex items-center bg-[#f0f2f5] rounded-full px-4 py-1.5 min-h-[38px] relative">
                                  <input 
                                    type="text"
                                    value={inputText}
                                    onChange={(e) => setInputText(e.target.value)}
                                    placeholder="Aa"
                                    className="flex-1 bg-transparent focus:outline-none placeholder-[#65676B] text-[15.5px]"
                                  />
                                  <Smile size={22} className="text-black cursor-pointer" onClick={() => setShowEmojiPicker(!showEmojiPicker)} />
                                  {showEmojiPicker && (
                                      <>
                                      <div className="fixed inset-0 z-[60]" onClick={() => setShowEmojiPicker(false)}></div>
                                      <div className="absolute bottom-full right-0 mb-2 bg-white rounded-xl shadow-xl w-72 p-3 z-[70] animate-[fadeIn_0.2s_ease-out] border border-gray-100 max-h-60 overflow-y-auto">
                                          <div className="grid grid-cols-6 gap-2">
                                              {["😀","😃","😄","😁","😆","😅","😂","🤣","😊","😇","🙂","🙃","😉","😌","😍","🥰","😘","😗","😙","😚","😋","😛","😝","😜","🤪","🤨","🧐","🤓","😎","🤩","🥳","😏","😒","😞","😔","😟","😕","🙁","☹️","😣","😖","😫","😩","🥺","😢","😭","😤","😠","😡","🤬","🤯","😳","🥵","🥶","😱","😨","😰","😥","😓","🤗","🤔","🤭","🤫","🤥","😶","😐","😑","😬","🙄","😯","😦","😧","😮","😲","🥱","😴","🤤","😪","😵","🤐","🥴","🤢","🤮","🤧","😷","🤒","🤕","🤑","🤠","😈","👿","👹","👺","🤡","💩","👻","💀","👽","👾","🤖","🎃","😺","😸","😹","😻","😼","😽","🙀","😿","😾"].map(em => (
                                                  <div key={em} className="text-[28px] cursor-pointer hover:scale-125 transition-transform flex items-center justify-center p-1" onClick={() => {
                                                      setInputText(prev => prev + em);
                                                  }}>{em}</div>
                                              ))}
                                          </div>
                                      </div>
                                      </>
                                  )}
                                </div>
                            </>
                        )}
                       {inputText.trim() ? (
                            <button 
                              type="submit"
                              className={`text-white flex items-center justify-center active:scale-95 transition-all overflow-hidden ${isGradientTheme ? 'p-1 rounded-full '+themeClass : 'text-[#0084ff]'}`}
                            >
                              {editMsg ? <Check size={26} className={isGradientTheme ? 'text-white' : ''} /> : <Send size={24} className={isGradientTheme ? "fill-white" : "fill-[#0084ff]"} />}
                            </button>
                        ) : (
                            <button 
                              type="button"
                              className="flex items-center justify-center active:scale-95 transition-all cursor-pointer"
                              onClick={(e) => {
                                  e.preventDefault();
                                  const chatId = currentUserId < chatUid ? `${currentUserId}_${chatUid}` : `${chatUid}_${currentUserId}`;
                                  const sendTimestamp = Date.now();
                                  import("firebase/database").then(({ push, ref, set }) => {
                                      const newMsgRef = push(ref(db, `messages/${chatId}`));
                                      set(newMsgRef, { text: defaultEmoji, senderId: currentUserId, timestamp: sendTimestamp });
                                      set(ref(db, `chats/${currentUserId}/${chatUid}`), { lastMessageAt: sendTimestamp, lastMessage: defaultEmoji, lastMessageSenderId: currentUserId, isRead: true });
                                      set(ref(db, `chats/${chatUid}/${currentUserId}`), { lastMessageAt: sendTimestamp, lastMessage: defaultEmoji, lastMessageSenderId: currentUserId, isRead: false });
                                  });
                              }}
                            >
                              {defaultEmoji === '👍' ? <ThumbsUp size={24} className="text-black fill-black" /> : <span className="text-[24px] leading-none mb-1">{defaultEmoji}</span>}
                            </button>
                        )}
                      </form>
                  </>
              )}
          </div>

          {showSettings && (
              <div className="bg-white overflow-y-auto absolute inset-0 z-[300] flex flex-col slide-left-animation">
                  <nav className="flex items-center gap-3 bg-white p-3 shrink-0">
                      <ArrowLeft size={24} className="cursor-pointer text-black" onClick={() => setShowSettings(false)} />
                  </nav>
                  <div className="flex flex-col items-center mt-4">
                      <div className={`w-24 h-24 rounded-full bg-gray-200 overflow-hidden relative mb-3 ${isBlocked || amIBlocked ? 'opacity-80 cursor-not-allowed' : 'cursor-pointer'}`} onClick={() => {
                          if (!isBlocked && !amIBlocked) {
                              window.dispatchEvent(new CustomEvent("setActiveChat", { detail: activeChatUser?.uid || chatUid }));
                              window.dispatchEvent(new CustomEvent("openProfile", { detail: activeChatUser?.uid || chatUid }));
                          }
                      }}>
                           {activeChatUser?.profilePic ? (
                              <img src={activeChatUser.profilePic} alt="pic" className="w-full h-full object-cover" />
                           ) : (
                              <div className="w-full h-full flex items-center justify-center text-gray-500 font-bold text-3xl">
                                  {activeChatUser?.profileName ? activeChatUser.profileName.charAt(0).toUpperCase() : "U"}
                              </div>
                           )}
                      </div>
                      <h2 className="text-[22px] font-bold text-black">{displayChatName}</h2>
                      {isBlocked || amIBlocked ? null : (isTrulyOnline(userStatus) ? (
                         <p className="text-[14px] text-gray-500 font-medium">Active now</p>
                      ) : (
                         <p className="text-[14px] text-gray-500 font-medium">{userStatus?.last_changed ? formatLastSeen(userStatus.last_changed) : "Offline"}</p>
                      ))}
                      
                      <div className="flex gap-6 mt-6">
                          <div className={`flex flex-col items-center gap-2 ${isBlocked || amIBlocked ? 'cursor-not-allowed opacity-50' : 'cursor-pointer'}`} onClick={() => {
                              if (!isBlocked && !amIBlocked) {
                                  window.dispatchEvent(new CustomEvent("setActiveChat", { detail: activeChatUser?.uid || chatUid }));
                                  window.dispatchEvent(new CustomEvent("openProfile", { detail: activeChatUser?.uid || chatUid }));
                              }
                          }}>
                              <div className={`w-[38px] h-[38px] rounded-full bg-gray-100 flex items-center justify-center ${isBlocked || amIBlocked ? '' : ''}`}>
                                  <User size={20} className="text-black" />
                              </div>
                              <span className="text-[12px] font-medium">Profile</span>
                          </div>
                          <div className="flex flex-col items-center gap-2 cursor-pointer" onClick={handleToggleMute}>
                              <div className={`w-[38px] h-[38px] rounded-full flex items-center justify-center transition-colors ${isMuted ? 'bg-black text-white' : 'bg-gray-100 text-black '}`}>
                                  {isMuted ? <BellOff size={20} className="text-white" /> : <Bell size={20} className="text-black" />}
                              </div>
                              <span className="text-[12px] font-medium">{isMuted ? 'Unmute' : 'Mute'}</span>
                          </div>
                          <div className="flex flex-col items-center gap-2 cursor-pointer" onClick={() => { setShowSettings(false); setIsSearchMode(true); }}>
                              <div className="w-[38px] h-[38px] rounded-full bg-gray-100 flex items-center justify-center ">
                                  <Search size={20} className="text-black" />
                              </div>
                              <span className="text-[12px] font-medium">Search</span>
                          </div>
                      </div>
                  </div>
                  
                  <div className="mt-8 px-2">
                      <div className="px-4 py-3 rounded-lg flex items-center justify-between cursor-pointer  transition-colors" onClick={() => setModalState('theme')}>
                          <span className="text-[16px] font-medium">Theme</span>
                          <div className={`w-5 h-5 rounded-full ${CHAT_THEMES.find(t => t.id === chatDetails?.theme)?.icon || 'bg-black'}`}></div>
                      </div>
                      <div className="px-4 py-3 rounded-lg flex items-center justify-between cursor-pointer  transition-colors" onClick={() => setModalState('nicknames')}>
                          <span className="text-[16px] font-medium">Nicknames</span>
                      </div>
                      <div className="px-4 py-3 rounded-lg flex items-center justify-between cursor-pointer  transition-colors" onClick={() => setModalState('emoji')}>
                          <span className="text-[16px] font-medium">Default Emoji</span>
                          <span className="text-[18px] leading-none mb-0.5">{defaultEmoji}</span>
                      </div>
                  </div>

                  <div className="mt-6 px-2">
                      <h3 className="text-[13px] font-semibold text-gray-500 px-4 mb-2 uppercase">More actions</h3>
                      <div className="px-4 py-3 flex items-center gap-3 cursor-pointer  transition-colors rounded-lg" onClick={() => setShowGallery(true)}>
                         <ImageIcon size={20} className="text-black" />
                         <span className="text-[16px] font-medium text-black">View photos & videos</span>
                      </div>
                  </div>

                  <div className="mt-6 px-2 pb-6 border-t border-gray-200">
                      <div className="px-4 py-3 flex items-center gap-3 cursor-pointer  transition-colors mt-2 rounded-lg" onClick={() => setModalState(isBlocked ? 'unblock' : 'block')}>
                         <Ban size={20} className="text-red-500" />
                         <span className="text-[16px] font-medium text-red-500">{isBlocked ? 'Unblock' : 'Block'}</span>
                      </div>
                  </div>
              </div>
          )}

          {/* Settings Modals */}
          {modalState === 'block' && (
              <div className="fixed inset-0 z-[600] flex items-center justify-center bg-black/60 px-4 py-8 pointer-events-auto transition-opacity" onClick={() => !isActing && setModalState(null)}>
                  <div className="bg-white rounded-xl shadow-2xl w-full max-w-[320px] pt-7 pb-5 px-6 animate-in zoom-in-95 duration-200 relative overflow-hidden" onClick={e => e.stopPropagation()}>
                      {isActing && (
                          <div className="absolute top-0 left-0 right-0 h-1 bg-gray-200 overflow-hidden">
                              <div className="h-full bg-black animate-[progress_1s_ease-in-out_infinite]" style={{ animationName: 'progress' }}></div>
                          </div>
                      )}
                      <h2 className="text-[17px] font-bold text-black mb-6 leading-snug">Are you sure you want to block this person?</h2>
                      <div className="flex items-center justify-end gap-2 text-[15px] font-medium">
                         <button className="text-gray-600 px-4 py-2  rounded-lg transition-colors cursor-pointer" onClick={() => !isActing && setModalState(null)}>No</button>
                         <button className="text-white bg-black px-6 py-2  rounded-lg transition-colors cursor-pointer" onClick={() => !isActing && handleBlock()}>
                            Yes
                         </button>
                      </div>
                  </div>
              </div>
          )}

          {modalState === 'unblock' && (
              <div className="fixed inset-0 z-[600] flex items-center justify-center bg-black/60 px-4 py-8 pointer-events-auto transition-opacity" onClick={() => !isActing && setModalState(null)}>
                  <div className="bg-white rounded-xl shadow-2xl w-full max-w-[320px] pt-7 pb-5 px-6 animate-in zoom-in-95 duration-200 relative overflow-hidden" onClick={e => e.stopPropagation()}>
                      {isActing && (
                          <div className="absolute top-0 left-0 right-0 h-1 bg-gray-200 overflow-hidden">
                              <div className="h-full bg-black animate-[progress_1s_ease-in-out_infinite]" style={{ animationName: 'progress' }}></div>
                          </div>
                      )}
                      <h2 className="text-[17px] font-bold text-black mb-6 leading-snug">Are you sure you want to unblock this person?</h2>
                      <div className="flex items-center justify-end gap-2 text-[15px] font-medium">
                         <button className="text-gray-600 px-4 py-2  rounded-lg transition-colors cursor-pointer" onClick={() => !isActing && setModalState(null)}>No</button>
                         <button className="text-white bg-black px-6 py-2  rounded-lg transition-colors cursor-pointer" onClick={() => !isActing && handleUnblock()}>
                            Yes
                         </button>
                      </div>
                  </div>
              </div>
          )}

          {modalState === 'theme' && (
              <div className="fixed inset-0 z-[500] flex flex-col justify-end pointer-events-none">
                 <div className="absolute inset-0 bg-black/60 pointer-events-auto animate-[fadeIn_0.2s_ease-out]" onClick={() => setModalState(null)}></div>
                 <div className="bg-white rounded-t-2xl w-full z-10 pb-8 pt-4 px-4 shadow-[0_-4px_20px_rgba(0,0,0,0.1)] animate-[slideUp_0.2s_ease-out] pointer-events-auto max-h-[70vh] overflow-y-auto">
                     <h3 className="font-semibold text-[18px] text-center mb-4">Color & Theme</h3>
                     <div className="grid grid-cols-2 gap-3 px-1 mt-6 text-sm">
                         {CHAT_THEMES.map(t => (
                             <div key={t.id} onClick={() => handleThemeSelect(t)} className="flex items-center gap-3 p-3 rounded-xl border border-gray-100 shadow-sm cursor-pointer  transition-colors">
                                 <div className={`w-8 h-8 rounded-full shadow-inner ${t.icon}`}></div>
                                 <span className="font-medium text-[15px]">{t.name}</span>
                                 {chatDetails?.theme === t.id && <Check size={18} className="ml-auto text-[#0084ff]" />}
                             </div>
                         ))}
                     </div>
                 </div>
              </div>
          )}

          {modalState === 'emoji' && (
              <div className="fixed inset-0 z-[500] flex flex-col justify-end pointer-events-none">
                 <div className="absolute inset-0 bg-black/60 pointer-events-auto animate-[fadeIn_0.2s_ease-out]" onClick={() => setModalState(null)}></div>
                 <div className="bg-white rounded-t-2xl w-full z-10 p-6 shadow-[0_-4px_20px_rgba(0,0,0,0.1)] animate-[slideUp_0.2s_ease-out] pointer-events-auto">
                     <h3 className="font-semibold text-[18px] text-center mb-6">Default Emoji</h3>
                     <div className="grid grid-cols-6 gap-3 sm:gap-4 place-items-center max-h-[50vh] overflow-y-auto pt-2 pb-8">
                          {["👍","❤️","🔥","😆","😂","😊","🥰","😎","🤔","🎉","✨","🌟","🍕","🍔","👀","🙏","💪","💯","🏆"].map(em => (
                              <div key={em} onClick={() => { updateChatDetail('defaultEmoji', em); setModalState(null); }} className="text-3xl sm:text-4xl cursor-pointer hover:scale-125 transition-transform bg-gray-50 p-2 sm:p-3 rounded-2xl  border border-transparent shadow-[0_2px_8px_rgba(0,0,0,0.04)]">
                                  {em}
                              </div>
                          ))}
                     </div>
                 </div>
              </div>
          )}

          {modalState === 'nicknames' && (
              <div className="fixed inset-0 z-[600] flex items-center justify-center bg-black/60 p-4 pointer-events-auto animate-[fadeIn_0.2s_ease-out]" onClick={() => { setModalState(null); setNicknameInput(null); }}>
                  <div className="bg-white rounded-2xl w-full max-w-sm overflow-hidden animate-[scaleIn_0.2s_ease-out] flex flex-col" onClick={e => e.stopPropagation()}>
                       {!nicknameInput ? (
                           <>
                               <div className="flex items-center gap-4 p-4 border-b relative">
                                   <ArrowLeft size={24} className="cursor-pointer text-black" onClick={() => setModalState(null)} />
                                   <h3 className="font-bold text-[18px]">Nicknames</h3>
                               </div>
                               <div className="p-2">
                                   <div className="flex items-center gap-3 p-4  cursor-pointer rounded-xl transition-colors" onClick={() => setNicknameInput({uid: chatUid, name: displayChatName})}>
                                       {activeChatUser?.profilePic ? (
                                           <img src={activeChatUser.profilePic} className="w-12 h-12 rounded-full object-cover" />
                                       ) : (
                                           <div className="w-12 h-12 rounded-full bg-gray-200 flex items-center text-lg justify-center font-bold">{displayChatName.charAt(0).toUpperCase()}</div>
                                       )}
                                       <div className="flex flex-col flex-1 truncate">
                                           <span className="font-medium text-[16px] text-black">Set nickname</span>
                                           <span className="text-[13px] text-gray-500 font-medium truncate">{displayChatName}</span>
                                       </div>
                                       <Edit2 size={18} className="text-gray-400" />
                                   </div>
                                   <div className="flex items-center gap-3 p-4  cursor-pointer rounded-xl transition-colors" onClick={() => setNicknameInput({uid: currentUserId, name: myChatName})}>
                                       <div className="w-12 h-12 rounded-full bg-gray-200 flex items-center justify-center font-bold text-lg"><User size={24} /></div>
                                       <div className="flex flex-col flex-1 truncate">
                                           <span className="font-medium text-[16px] text-black">Set nickname</span>
                                           <span className="text-[13px] text-gray-500 font-medium truncate">{myChatName}</span>
                                       </div>
                                       <Edit2 size={18} className="text-gray-400" />
                                   </div>
                               </div>
                           </>
                       ) : (
                           <>
                               <div className="flex items-center gap-4 p-4 border-b">
                                   <ArrowLeft size={24} className="cursor-pointer text-black" onClick={() => setNicknameInput(null)} />
                                   <h3 className="font-bold text-[18px]">Edit Nickname</h3>
                               </div>
                               <div className="p-5 flex flex-col gap-6">
                                   <input 
                                       type="text"
                                       value={nicknameInput.name}
                                       onChange={e => setNicknameInput({...nicknameInput, name: e.target.value})}
                                       className="w-full text-[16px] border-b-2 border-[#0084ff] py-2 focus:outline-none"
                                       autoFocus
                                   />
                                   <div className="flex gap-3 justify-end mt-2">
                                       <button className="px-5 py-2 rounded-lg font-medium  transition-colors" onClick={() => setNicknameInput(null)}>Cancel</button>
                                       <button className="px-6 py-2 bg-black text-white rounded-lg font-medium shadow-md  transition-colors" onClick={updateNickname}>Save</button>
                                   </div>
                               </div>
                           </>
                       )}
                  </div>
              </div>
          )}

          {showGallery && (
               <div className="absolute inset-0 bg-white z-[400] flex flex-col animate-[fadeIn_0.2s_ease-out]">
                   <nav className="flex items-center gap-3 bg-white p-3 border-b shrink-0 relative z-10 shadow-sm">
                       <ArrowLeft size={24} className="cursor-pointer text-black" onClick={() => setShowGallery(false)} />
                       <h2 className="font-semibold text-[17px]">Photos & Videos</h2>
                   </nav>
                   <div className="flex-1 overflow-y-auto p-1.5 hide-scrollbar">
                       <div className="grid grid-cols-3 gap-1">
                           {messages.filter(m => m.mediaUrl && (m.mediaType === 'image' || m.mediaType === 'video') && !m.isDeletedForEveryone && !m.deletedFor?.[currentUserId]).reverse().map(msg => (
                               <div 
                                  key={msg.id} 
                                  className="aspect-square bg-gray-100 rounded-md overflow-hidden cursor-pointer relative group"
                                  onClick={() => setMediaViewerInfo({ mediaUrl: msg.mediaUrl, mediaType: msg.mediaType, telegramFileId: msg.telegramFileId, fileName: msg.fileName })}
                               >
                                  {msg.mediaType === 'video' ? (
                                      <>
                                          <video src={msg.mediaUrl} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300" />
                                          <div className="absolute inset-0 flex items-center justify-center bg-black/20 pointer-events-none">
                                              <Play size={24} className="text-white fill-white" />
                                          </div>
                                      </>
                                  ) : (
                                      <TelegramMedia 
                                         mediaUrl={msg.mediaUrl} 
                                         telegramFileId={msg.telegramFileId} 
                                         mediaType="image"
                                         className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                                      />
                                  )}
                               </div>
                           ))}
                       </div>
                   </div>
               </div>
          )}

        </div>
    );
}
