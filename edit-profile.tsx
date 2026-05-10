import React, { useState, useEffect, useRef } from 'react';
import { ArrowLeft, Home, MapPin, Clock, Briefcase, GraduationCap, Heart } from 'lucide-react';
import { compressImageAndGetBase64 } from '../lib/imageUtils';

export default function EditProfile({ onBack, onNavigateToBio, onNavigateToDetails, animate = true }: { onBack: () => void, onNavigateToBio: () => void, onNavigateToDetails: () => void, animate?: boolean }) {
  const [profilePic, setProfilePic] = useState<string | null>(null);
  const [coverPic, setCoverPic] = useState<string | null>(null);
  const [bio, setBio] = useState<string | null>(null);
  const [works, setWorks] = useState<any[]>([]);
  const [schools, setSchools] = useState<any[]>([]);
  const [colleges, setColleges] = useState<any[]>([]);
  const [cities, setCities] = useState<any[]>([]);
  const [hometowns, setHometowns] = useState<any[]>([]);
  const [relationships, setRelationships] = useState<any[]>([]);

  const profilePicInputRef = useRef<HTMLInputElement>(null);
  const coverPicInputRef = useRef<HTMLInputElement>(null);

  const loadData = () => {
    const pic = localStorage.getItem('profilePic');
    const cover = localStorage.getItem('coverPic');
    setProfilePic(pic === "null" ? null : pic);
    setCoverPic(cover === "null" ? null : cover);
    const bioStr = localStorage.getItem('profileBio');
    setBio(bioStr === "null" ? null : bioStr);
    setWorks(JSON.parse(localStorage.getItem('profileWorks') || '[]'));
    setSchools(JSON.parse(localStorage.getItem('profileSchools') || '[]'));
    setColleges(JSON.parse(localStorage.getItem('profileColleges') || '[]'));
    setCities(JSON.parse(localStorage.getItem('profileCities') || '[]'));
    setHometowns(JSON.parse(localStorage.getItem('profileHometowns') || '[]'));
    setRelationships(JSON.parse(localStorage.getItem('profileRelationship') || '[]'));
  };

  useEffect(() => {
    loadData();
    window.addEventListener('profileUpdated', loadData);
    return () => window.removeEventListener('profileUpdated', loadData);
  }, []);

  const currentUid = localStorage.getItem("uid");

  const handleProfilePicChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      compressImageAndGetBase64(e.target.files[0], async (base64) => {
        setProfilePic(base64);
        localStorage.setItem('profilePic', base64);
        try {
          const { update, ref } = await import("firebase/database");
          const { db } = await import("../lib/firebase");
          await update(ref(db, `users/${currentUid}`), { profilePic: base64 });
        } catch (e) {
          console.error("Failed to update profile pic in DB:", e);
        }
        window.dispatchEvent(new Event('profileUpdated'));
      });
    }
  };

  const handleCoverPicChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      compressImageAndGetBase64(e.target.files[0], async (base64) => {
        setCoverPic(base64);
        localStorage.setItem('coverPic', base64);
        try {
          const { update, ref } = await import("firebase/database");
          const { db } = await import("../lib/firebase");
          await update(ref(db, `users/${currentUid}`), { coverPic: base64 });
        } catch (e) {
          console.error("Failed to update cover pic in DB:", e);
        }
        window.dispatchEvent(new Event('profileUpdated'));
      });
    }
  };

  const [loading, setLoading] = useState(animate);
  useEffect(() => {
      let timer: any;
      if (animate) {
          timer = setTimeout(() => setLoading(false), 1500);
      }
      return () => {
          if (timer) clearTimeout(timer);
      };
  }, [animate]);

  if (loading) {
      return (
          <div className="bg-white min-h-screen">
              <style>{`
        @keyframes progress-bar {
          0% { width: 0%; }
          20% { width: 15%; }
          40% { width: 35%; }
          60% { width: 75%; }
          80% { width: 85%; }
          100% { width: 100%; }
        }
        .animate-progress-bar {
          animation: progress-bar 1.5s ease-out forwards;
        }
      `}</style>
              <div className="fixed top-0 left-0 w-full h-1 bg-gray-200 z-50">
                  <div className="h-full bg-black animate-progress-bar"></div>
              </div>
              <div className="animate-pulse p-4">
                  <div className="h-10 w-full bg-gray-200 rounded mb-4"></div>
                  <div className="h-32 w-32 bg-gray-200 rounded-full mx-auto mb-4"></div>
                  <div className="h-10 w-full bg-gray-200 rounded mb-4"></div>
                  <div className="h-32 w-full bg-gray-200 rounded mb-4"></div>
              </div>
          </div>
      );
  }

  return (
    <div className="bg-white min-h-screen overflow-x-hidden [&::-webkit-scrollbar]:hidden" style={{ scrollbarWidth: 'none' }}>
      {/* Top Bar */}
      <div className="sticky top-0 bg-white p-3 flex items-center z-40 border-b border-gray-200">
        <button onClick={onBack} className="mr-3 active:scale-95 transition-transform">
          <ArrowLeft size={24} />
        </button>
        <h1 className="font-bold text-lg">Edit profile</h1>
      </div>

      <div className="p-4 pb-20">
        {/* Profile Picture Section */}
        <div className="flex justify-between items-center mb-4">
          <h2 className="font-bold text-lg">Profile picture</h2>
          <button 
            className="text-black font-semibold active:scale-95 transition-transform"
            onClick={() => profilePicInputRef.current?.click()}
          >
            Add
          </button>
        </div>
        <div className="flex justify-center mb-6">
          <div className="w-32 h-32 rounded-full bg-gray-200 overflow-hidden border-4 border-white shadow-sm flex items-center justify-center">
             {profilePic ? (
               <img src={profilePic || undefined} alt="Profile" className="w-full h-full object-cover" />
             ) : (
                <div className="w-full h-full bg-gray-400"></div>
             )}
          </div>
        </div>

        <div className="border-b border-[#D1D5DC] my-4"></div>

        {/* Cover Photo Section */}
        <div className="flex justify-between items-center mb-4">
          <h2 className="font-bold text-lg">Cover photo</h2>
          <button 
            className="text-black font-semibold active:scale-95 transition-transform"
            onClick={() => coverPicInputRef.current?.click()}
          >
            Add
          </button>
        </div>
        <div className="w-full h-40 bg-gray-200 rounded-lg overflow-hidden flex items-center justify-center mb-4">
            {coverPic ? (
              <img src={coverPic || undefined} alt="Cover" className="w-full h-full object-cover" />
            ) : (
               <div className="w-full h-full bg-gray-300"></div>
            )}
        </div>

        <div className="border-b border-[#D1D5DC] my-4"></div>

        {/* Bio Section */}
        <div className="flex justify-between items-center mb-4">
          <h2 className="font-bold text-lg">Bio</h2>
          <button 
            className="text-black font-semibold active:scale-95 transition-transform"
            onClick={onNavigateToBio}
          >
            {bio ? 'Edit' : 'Add'}
          </button>
        </div>
        <div className="text-center mb-4 text-gray-800">
           {bio ? bio : <span className="text-gray-500 italic">Describe yourself...</span>}
        </div>

        <div className="border-b border-[#D1D5DC] my-4"></div>

        {/* Intro Section */}
        <div className="flex justify-between items-center mb-4">
          <h2 className="font-bold text-lg">Intro</h2>
          <button 
            className="text-black font-semibold active:scale-95 transition-transform"
            onClick={onNavigateToDetails}
          >
            Edit
          </button>
        </div>
        <div className="flex flex-col gap-3 mb-6">
            {works.map((work, idx) => (
                <div key={idx} className="flex items-center gap-3">
                    <Briefcase size={20} className="text-gray-600" />
                    <span className="text-sm text-gray-800">{work.position ? `${work.position} at ` : 'Works at '}<span className="font-semibold">{work.name}</span></span>
                </div>
            ))}
            {schools.map((school, idx) => (
                <div key={`school-${idx}`} className="flex items-center gap-3">
                    <GraduationCap size={20} className="text-gray-600" />
                    <span className="text-sm text-gray-800">{school.isGraduated ? 'Went to ' : 'Studies at '}<span className="font-semibold">{school.name}</span></span>
                </div>
            ))}
            {colleges.map((college, idx) => (
                <div key={`college-${idx}`} className="flex items-center gap-3">
                    <GraduationCap size={20} className="text-gray-600" />
                    <span className="text-sm text-gray-800">{college.isGraduated ? 'Studied at ' : 'Studies at '}<span className="font-semibold">{college.name}</span></span>
                </div>
            ))}
            {cities.map((city, idx) => (
                <div key={`city-${idx}`} className="flex items-center gap-3">
                    <Home size={20} className="text-gray-600" />
                    <span className="text-sm text-gray-800">Lives in <span className="font-semibold">{city.name}</span></span>
                </div>
            ))}
            {hometowns.map((ht, idx) => (
                <div key={`ht-${idx}`} className="flex items-center gap-3">
                    <MapPin size={20} className="text-gray-600" />
                    <span className="text-sm text-gray-800">From <span className="font-semibold">{ht.name}</span></span>
                </div>
            ))}
            {relationships.map((rel, idx) => (
                <div key={`rel-${idx}`} className="flex items-center gap-3">
                    <Heart size={20} className="text-gray-600" />
                    <span className="text-sm text-gray-800"><span className="font-semibold">{rel.name}</span></span>
                </div>
            ))}
            <div className="flex items-center gap-3">
                <Clock size={20} className="text-gray-600" />
                <span className="text-sm text-gray-800">Joined May 2026</span>
            </div>
        </div>

        <div className="border-b border-[#D1D5DC] my-4"></div>

        {/* Danger Zone */}
        <div className="mt-8 mb-6 text-center">
            <button 
                onClick={async () => {
                    const confirmed = window.confirm("Are you sure you want to permanently delete your account and all associated data? This action cannot be undone.");
                    if (!confirmed) return;
                    
                    try {
                      const uid = localStorage.getItem("uid");
                      if (!uid) return;
                      const { db, auth } = await import("../lib/firebase");
                      const { ref, remove, get } = await import("firebase/database");
                      const { deleteUser } = await import("firebase/auth");
                      
                      if (!auth.currentUser) {
                         alert("You must be signed in to delete your account. Please log in again.");
                         return;
                      }

                      // Try to delete their posts first
                      const postsSnap = await get(ref(db, 'posts'));
                      if (postsSnap.exists()) {
                          const posts = postsSnap.val();
                          for (const postId in posts) {
                              if (posts[postId].uid === uid) {
                                  await remove(ref(db, `posts/${postId}`));
                              }
                          }
                      }
                      
                      // Remove from users, status, etc
                      await remove(ref(db, `users/${uid}`));
                      await remove(ref(db, `status/${uid}`));
                      await remove(ref(db, `friends/${uid}`));
                      await remove(ref(db, `followers/${uid}`));
                      await remove(ref(db, `chats/${uid}`));
                      
                      // Delete Auth account
                      await deleteUser(auth.currentUser);
                      
                      localStorage.clear();
                      window.dispatchEvent(new CustomEvent("logout"));
                    } catch (e: any) {
                       if (e.code === 'auth/requires-recent-login') {
                           alert("This operation is sensitive and requires recent authentication. Please log out and log in again before trying this.");
                       } else {
                           console.error(e);
                           alert("Error deleting account: " + e.message);
                       }
                    }
                }}
                className="text-red-600 font-bold max-w-[200px] mx-auto active:scale-95 transition-transform"
            >
                Delete Account
            </button>
            <p className="text-xs text-gray-400 mt-2">Permanently deletes your real-time data</p>
        </div>

      </div>

      <input 
        type="file" 
        accept="image/*" 
        ref={profilePicInputRef} 
        onChange={handleProfilePicChange} 
        className="hidden" 
      />
      <input 
        type="file" 
        accept="image/*" 
        ref={coverPicInputRef} 
        onChange={handleCoverPicChange} 
        className="hidden" 
      />
    </div>
  );
}
