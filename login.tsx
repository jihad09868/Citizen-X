import React, { useState } from 'react';
import { ChevronDown, HelpCircle, Loader2, Eye, EyeOff } from 'lucide-react';
import { motion, useAnimation } from 'motion/react';
import { signInWithEmailAndPassword } from "firebase/auth";
import { auth, db } from "../lib/firebase";
import { ref, set } from "firebase/database";
import './login.css';
import './lanugage.css';
import LanguageSelector from './lanugage';

const translations = {
  en: {
    login: 'Log in',
    create: 'Create New Account',
    email: 'Email or phone number',
    password: 'Password',
    lang: 'English (US)'
  },
  bn: {
    login: 'লগ ইন',
    create: 'নতুন অ্যাকাউন্ট তৈরি করুন',
    email: 'মোবাইল নম্বর বা ইমেইল ঠিকানা',
    password: 'পাসওয়ার্ড',
    lang: 'বাংলা'
  }
};

interface LoginProps {
  onNavigateToCreate: () => void;
  prefill?: { emailOrMobile: string; password: string };
  onLoginSuccess: () => void;
}

export default function Login({ onNavigateToCreate, prefill, onLoginSuccess }: LoginProps) {
  const [email, setEmail] = useState(prefill?.emailOrMobile || '');
  const [password, setPassword] = useState(prefill?.password || '');
  const [isPasswordVisible, setIsPasswordVisible] = useState(false);
  const [showWarning, setShowWarning] = useState(false);
  const [lang, setLang] = useState<'en' | 'bn'>('en');
  const [isLangSelectorOpen, setIsLangSelectorOpen] = useState(false);
  const [isSubmitLoading, setSubmitLoading] = useState(false);
  const [isCreating, setIsCreating] = useState(false);
  const controls = useAnimation();
  const t = translations[lang];

  React.useEffect(() => {
    if (prefill) {
      if (prefill.emailOrMobile) setEmail(prefill.emailOrMobile);
      if (prefill.password) setPassword(prefill.password);
    }
  }, [prefill]);

  const handleCreateAccount = () => {
    setIsCreating(true);
    setTimeout(() => {
      onNavigateToCreate();
    }, 2000);
  };

  const handleLanguageTrigger = async () => {
    await controls.start({ width: "50%", transition: { duration: 1, ease: "easeIn" } });
    await controls.start({ width: "90%", transition: { duration: 2, ease: "easeOut" } }); 
    setIsLangSelectorOpen(true);
    controls.set({ width: "0%" });
  };

  const [isPopupOpen, setIsPopupOpen] = useState(false);
  const [popupMessage, setPopupMessage] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitLoading(true);
    
    if (!email.trim() || !password.trim()) {
      setPopupMessage("Fill Email and password.");
      setIsPopupOpen(true);
      setSubmitLoading(false);
      return;
    }
    
    try {
      const result = await signInWithEmailAndPassword(auth, email.trim(), password.trim());
      const user = result.user;
      
      const clearProfileData = () => {
         const keys = ["profilePic", "coverPic", "profileBio", "profileWorks", "profileSchools", "profileColleges", "profileCities", "profileHometowns", "profileRelationship"];
         keys.forEach(k => localStorage.removeItem(k));
      };
      clearProfileData();
      
      try {
         const { get, ref } = await import("firebase/database");
         const userRef = ref(db, `users/${user.uid}`);
         const snap = await get(userRef);
         if (snap.exists()) {
             const data = snap.val();
             localStorage.setItem('profileName', data.name || user.displayName || '');
             if (data.profilePic) {
                localStorage.setItem('profilePic', data.profilePic);
             } else if (user.photoURL) {
                localStorage.setItem('profilePic', user.photoURL);
             }
             if (data.coverPic) localStorage.setItem('coverPic', data.coverPic);
             if (data.bio) localStorage.setItem('profileBio', data.bio);
             if (data.works) localStorage.setItem('profileWorks', JSON.stringify(data.works));
         } else {
             const fallbackName = user.displayName || '';
             localStorage.setItem('profileName', fallbackName);
             if (user.photoURL) localStorage.setItem('profilePic', user.photoURL);
             
             // Save to DB so they appear correctly to others
             const { set } = await import("firebase/database");
             await set(userRef, {
                 name: fallbackName,
                 email: user.email,
                 profilePic: user.photoURL || null
             });
         }
      } catch (err) {
         console.warn("Failed to fetch user profile", err);
         localStorage.setItem('profileName', user.displayName || '');
         if (user.photoURL) localStorage.setItem('profilePic', user.photoURL);
      }
      
      localStorage.setItem('uid', user.uid);
      localStorage.setItem('isLoggedIn', 'true');
      document.cookie = "session=true; path=/;";
      setSubmitLoading(false);
      onLoginSuccess();
    } catch (error: any) {
      if (error.code === 'auth/invalid-credential') {
        setPopupMessage(lang === 'en' ? 'Invalid email or password.' : 'ইমেইল বা পাসওয়ার্ড ভুল।');
      } else if (error.code === 'auth/network-request-failed') {
        setPopupMessage(lang === 'en' ? 'Network error. Please check your internet connection.' : 'নেটওয়ার্ক সমস্যা। দয়া করে আপনার ইন্টারনেট সংযোগ পরীক্ষা করুন।');
      } else {
        setPopupMessage(error.message || (lang === 'en' ? "Failed to login" : "লগইন ব্যর্থ হয়েছে"));
      }
      setIsPopupOpen(true);
      setSubmitLoading(false);
    }
  };

  return (
    <div id="login-container" className="flex flex-col items-center min-h-screen bg-[#1F1F1F] font-['Segoe_UI',_sans-serif] overflow-hidden select-none">
      <motion.div
        className="fixed top-0 left-0 h-[5px] bg-[#333333] z-50 pointer-events-none"
        initial={{ width: "0%" }}
        animate={controls}
      />
      
      <LanguageSelector 
        isOpen={isLangSelectorOpen} 
        onClose={() => setIsLangSelectorOpen(false)}
        onSelect={(newLang) => { setLang(newLang); setIsLangSelectorOpen(false); }}
      />
      
      {isPopupOpen && (
        <div className="fixed inset-0 bg-[#1F1F1F]/5 backdrop-blur-[2px] flex items-center justify-center z-50 p-4" onClick={() => setIsPopupOpen(false)}>
          <div className="bg-[#1F1F1F] p-4 rounded-none shadow-lg w-[300px] h-[140px] flex flex-col justify-between" onClick={e => e.stopPropagation()}>
            <h2 className="font-bold text-sm">Login status</h2>
            <p className="text-[#C0C0C0] text-xs h-full flex mt-2">{popupMessage}</p>
            <button className="text-[#C0C0C0] text-xs self-end font-bold" onClick={() => setIsPopupOpen(false)}>TRY AGAIN</button>
          </div>
        </div>
      )}
      
      {/* Language Selector */}
      <div className="w-full p-4 text-sm text-[#C0C0C0] text-center flex items-center justify-center gap-1 cursor-pointer" onClick={handleLanguageTrigger}>
        {t.lang} <ChevronDown size={14} className="text-[#C0C0C0]" />
      </div>
      
      <div className="flex flex-col items-center justify-center flex-grow -mt-20">
        <img 
          src="https://st.depositphotos.com/1067091/2440/v/450/depositphotos_24403569-stock-illustration-biohazard-symbol.jpg" 
          alt="Logo" 
          className="w-14 h-14 mb-8 border border-[#ACB8BA] rounded-full p-[1px] invert grayscale opacity-80 mix-blend-screen"
          referrerPolicy="no-referrer"
        />
        
        <div id="login-card" className="p-4 w-96 flex flex-col items-center">
          <form onSubmit={handleSubmit} className="flex flex-col gap-4 w-full">
            <div className="relative w-full group">
              <input
                id="email"
                type="text"
                className="w-full px-4 pt-5 pb-2 bg-[#1F1F1F] border border-[#555555] rounded-lg text-[#C0C0C0] focus:outline-none focus:border-[#C0C0C0] peer"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
              <label 
                htmlFor="email"
                className={`absolute left-4 transition-all duration-200 pointer-events-none 
                  ${email ? 'top-1 text-[10px]' : 'top-3.5 text-sm'} 
                  peer-focus:top-1 peer-] text-[#C0C0C0]`}
              >
                {t.email}
              </label>
              <button 
                type="button"
                className="absolute right-3 top-3 text-[#C0C0C0] ] rounded-full cursor-pointer"
                onClick={() => setShowWarning(!showWarning)}
              >
                <HelpCircle size={20} />
              </button>
            </div>
            
            <div className="relative w-full group">
              <input
                id="password"
                type={isPasswordVisible ? 'text' : 'password'}
                className="w-full px-4 pt-5 pb-2 bg-[#1F1F1F] border border-[#555555] rounded-lg text-[#C0C0C0] focus:outline-none focus:border-[#C0C0C0] peer"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
              <label 
                htmlFor="password"
                className={`absolute left-4 transition-all duration-200 pointer-events-none 
                  ${password ? 'top-1 text-[10px]' : 'top-3.5 text-sm'} 
                  peer-focus:top-1 peer-] text-[#C0C0C0]`}
              >
                {t.password}
              </label>
              <button
                type="button"
                className="absolute right-3 top-3 text-[#C0C0C0] ] rounded-full cursor-pointer"
                onClick={() => {
                  setIsPasswordVisible(!isPasswordVisible);
                }}
              >
                {isPasswordVisible ? <EyeOff size={20} /> : <Eye size={20} />}
              </button>
              {showWarning && (
                <>
                  <div className="fixed inset-0 z-0" onClick={() => setShowWarning(false)}></div>
                  <div className="absolute -top-12 left-1/2 transform -translate-x-1/2 bg-[#1F1F1F] border border-[#C0C0C0] text-[#C0C0C0] text-xs p-2 rounded-lg shadow-sm whitespace-nowrap z-10">
                    Use this Social Media at your own risk
                  </div>
                </>
              )}
            </div>
            
            <button
              type="submit"
              disabled={isSubmitLoading}
              className="w-full bg-[#333333] text-[#C0C0C0] py-3 h-[47px] rounded-full  transition duration-200 flex items-center justify-center"
            >
              {isSubmitLoading ? <Loader2 className="animate-spin" size={20} /> : t.login}
            </button>
          </form>
        </div>
      </div>

      <div className="w-full flex flex-col items-center mt-auto mb-[10px]">
        <div className="w-[345px] mb-[20px]">
          <button
            type="button"
            className="w-full bg-transparent border border-[#C0C0C0] text-[#C0C0C0] py-3 h-[47px] px-4 rounded-full ] transition duration-200 flex items-center justify-center gap-2"
            onClick={handleCreateAccount}
          >
            {isCreating ? <Loader2 className="animate-spin" size={20} /> : t.create}
          </button>
        </div>
        <footer className="flex items-center gap-2 text-center text-[#ACB8BA] font-bold font-['Optimistic',_sans-serif] text-sm">
          Citizen - X
        </footer>
      </div>
    </div>
  );
}
