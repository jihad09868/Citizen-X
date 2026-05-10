import React, { useState, useEffect, useRef } from "react";
import { ArrowLeft, Send } from "lucide-react";
import { ref, push, set, onValue, query, limitToFirst } from "firebase/database";
import { db } from "../lib/firebase";

export default function Chat({ onBack }: { onBack: () => void }) {
  const [messages, setMessages] = useState<any[]>([]);
  const [inputText, setInputText] = useState("");
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const currentUserId = localStorage.getItem("uid") || "unknown";

  useEffect(() => {
    const unsubscribe = onValue(ref(db, 'global_chat'), (snapshot) => {
      const data = snapshot.val();
      if (data) {
        let msgList = Object.keys(data).map(key => ({
           ...data[key],
           id: key
        })).sort((a, b) => a.timestamp - b.timestamp);
        
        // limit to last 100 locally
        if (msgList.length > 100) {
            msgList = msgList.slice(msgList.length - 100);
        }
        
        setMessages(msgList);
      } else {
        setMessages([]);
      }
    });

    return () => unsubscribe();
  }, []);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    const textToSend = inputText.trim();
    if (!textToSend) return;

    setInputText("");

    const newMsgRef = push(ref(db, 'global_chat'));

    const messageData = {
      text: textToSend,
      senderId: currentUserId,
      senderName: localStorage.getItem("profileName") || "",
      senderPic: localStorage.getItem("profilePic") || null,
      timestamp: Date.now()
    };

    await set(newMsgRef, messageData);
  };

  return (
    <div className="bg-gray-100 h-screen flex flex-col overflow-hidden">
      <nav className="flex items-center gap-3 bg-white p-3 border-b border-gray-200">
        <ArrowLeft size={24} className="cursor-pointer" onClick={onBack} />
        <h1 className="text-xl font-bold">Global Chat</h1>
      </nav>

      <div className="flex-1 overflow-y-auto p-4 flex flex-col gap-3 [&::-webkit-scrollbar]:hidden [-ms-overflow-style:none] [scrollbar-width:none]">
        {messages.map((msg) => {
          const isMe = msg.senderId === currentUserId;
          return (
            <div key={msg.id} className={`flex gap-2 max-w-[85%] ${isMe ? 'self-end flex-row-reverse' : 'self-start'}`}>
              <div className="w-8 h-8 rounded-full bg-gray-300 flex-shrink-0 overflow-hidden mt-auto">
                {msg.senderPic ? (
                  <img src={msg.senderPic || undefined} alt="pic" className="w-full h-full object-cover" />
                ) : (
                  <div className="w-full h-full flex items-center justify-center text-gray-500 font-bold text-xs bg-gray-200">
                    {msg.senderName?.charAt(0).toUpperCase()}
                  </div>
                )}
              </div>
              <div className={`flex flex-col ${isMe ? 'items-end' : 'items-start'}`}>
                <span className="text-[10px] text-gray-500 mx-1">{msg.senderName}</span>
                <div className={`px-3 py-2 rounded-2xl ${isMe ? 'bg-blue-500 text-white rounded-br-sm' : 'bg-white text-black rounded-bl-sm border border-gray-200'}`}>
                  {msg.text}
                </div>
              </div>
            </div>
          );
        })}
        <div ref={messagesEndRef} />
      </div>

      <form onSubmit={handleSend} className="bg-white p-3 border-t border-gray-200 flex gap-2">
        <input 
          type="text"
          value={inputText}
          onChange={(e) => setInputText(e.target.value)}
          placeholder="Message..."
          className="flex-1 bg-gray-100 rounded-full px-4 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
        />
        <button 
          type="submit"
          className="bg-blue-500 text-white rounded-full p-2 flex items-center justify-center active:scale-95 transition-transform disabled:opacity-50"
          disabled={!inputText.trim()}
        >
          <Send size={20} />
        </button>
      </form>
    </div>
  );
}
