import React, { useState, useEffect } from "react";
import {
  Home,
  MapPin,
  Clock,
  MoreVertical,
  Briefcase,
  GraduationCap,
  Heart,
} from "lucide-react";
import Bubble from "../home/bubble";
import { ref, onValue, get } from "firebase/database";
import { db } from "../lib/firebase";
import Comments from "../home/comments";
import { AnimatePresence } from "motion/react";
import { resolveMediaUrls } from "../lib/telegram";

export default function Posts({
  onNavigateToCreatePost,
  viewUid
}: {
  onNavigateToCreatePost?: () => void;
  viewUid?: string | null;
}) {
  const [profilePic, setProfilePic] = useState<string | null>(null);
  const [works, setWorks] = useState<any[]>([]);
  const [schools, setSchools] = useState<any[]>([]);
  const [colleges, setColleges] = useState<any[]>([]);
  const [cities, setCities] = useState<any[]>([]);
  const [hometowns, setHometowns] = useState<any[]>([]);
  const [relationships, setRelationships] = useState<any[]>([]);
  const [posts, setPosts] = useState<any[]>([]);
  const [activeCommentPost, setActiveCommentPost] = useState<any>(null);
  
  const [friendsList, setFriendsList] = useState<any[]>([]);
  const [friendsCount, setFriendsCount] = useState(0);

  const currentUid = localStorage.getItem("uid");
  const isCurrentUser = !viewUid || viewUid === currentUid;

  const loadData = async () => {
    if (isCurrentUser) {
      setProfilePic(localStorage.getItem("profilePic"));
      setWorks(JSON.parse(localStorage.getItem("profileWorks") || "[]"));
      setSchools(JSON.parse(localStorage.getItem("profileSchools") || "[]"));
      setColleges(JSON.parse(localStorage.getItem("profileColleges") || "[]"));
      setCities(JSON.parse(localStorage.getItem("profileCities") || "[]"));
      setHometowns(JSON.parse(localStorage.getItem("profileHometowns") || "[]"));
      setRelationships(
        JSON.parse(localStorage.getItem("profileRelationship") || "[]"),
      );
    } else if (viewUid) {
      try {
        const userRef = ref(db, `users/${viewUid}`);
        const snap = await get(userRef);
        if (snap.exists()) {
           const data = snap.val();
           setProfilePic(data.profilePic || null);
           setWorks(data.works || []);
           setSchools(data.schools || []);
           setColleges(data.colleges || []);
           setCities(data.cities || []);
           setHometowns(data.hometowns || []);
           setRelationships(data.relationships || []);
        }
      } catch(e) { }
    }
  };

  useEffect(() => {
    loadData();
    if (isCurrentUser) {
      window.addEventListener("profileUpdated", loadData);
    }
    
    // Load matching posts from firebase
    const targetUid = viewUid || currentUid || "unknown";
    
    const unsubscribe = onValue(ref(db, 'posts'), async (snapshot) => {
      const data = snapshot.val();
      if (data) {
        let postsList = Object.keys(data).map(key => ({
          ...data[key],
          id: key
        }))
        // Filter by authorId locally to avoid Firebase Index warning
        .filter(post => post.authorId === targetUid)
        .sort((a, b) => b.timestamp - a.timestamp); // Sort descending
        
        // Resolve telegram_file_id URLs if any exist
        for (let post of postsList) {
           if (post.mediaFiles) {
              post.mediaFiles = await resolveMediaUrls(post.mediaFiles);
           }
        }

        setPosts(postsList);
      } else {
        setPosts([]);
      }
    });

    const fUnzub = onValue(ref(db, `friends/${targetUid}`), async (snap) => {
        if (!snap.exists()) {
           setFriendsList([]);
           setFriendsCount(0);
           return;
        }
        const data = snap.val();
        const friendIds = Object.keys(data);
        setFriendsCount(friendIds.length);
        
        // Get details of up to 6 friends
        const max6 = friendIds.slice(0, 6);
        const resolved: any[] = [];
        for (const uid of max6) {
           try {
              const uSnap = await get(ref(db, `users/${uid}`));
              if (uSnap.exists()) {
                 resolved.push({ id: uid, ...uSnap.val() });
              }
           } catch(e) {}
        }
        setFriendsList(resolved);
    });

    return () => {
      if (isCurrentUser) {
        window.removeEventListener("profileUpdated", loadData);
      }
      unsubscribe();
      fUnzub();
    };
  }, [viewUid, isCurrentUser]);

  const infoItems = [
    { icon: Clock, label: "Joined May 2026" },
    { icon: MoreVertical, label: "More" },
  ];


  return (
    <div className="px-4 py-2 [&::-webkit-scrollbar]:hidden overflow-y-auto">
      {/* Info Section */}
      <div className="flex flex-col gap-3 mb-4">
        {works.map((work, idx) => (
          <div key={`work-${idx}`} className="flex items-center gap-3">
            <Briefcase size={20} className="text-gray-600" />
            <span className="text-sm text-gray-800">
              {work.position ? `${work.position} at ` : "Works at "}
              <span className="font-semibold">{work.name}</span>
            </span>
          </div>
        ))}
        {schools.map((school, idx) => (
          <div key={`school-${idx}`} className="flex items-center gap-3">
            <GraduationCap size={20} className="text-gray-600" />
            <span className="text-sm text-gray-800">
              {school.isGraduated ? "Went to " : "Studies at "}
              <span className="font-semibold">{school.name}</span>
            </span>
          </div>
        ))}
        {colleges.map((college, idx) => (
          <div key={`college-${idx}`} className="flex items-center gap-3">
            <GraduationCap size={20} className="text-gray-600" />
            <span className="text-sm text-gray-800">
              {college.isGraduated ? "Studied at " : "Studies at "}
              <span className="font-semibold">{college.name}</span>
            </span>
          </div>
        ))}
        {cities.map((city, idx) => (
          <div key={`city-${idx}`} className="flex items-center gap-3">
            <Home size={20} className="text-gray-600" />
            <span className="text-sm text-gray-800">
              Lives in <span className="font-semibold">{city.name}</span>
            </span>
          </div>
        ))}
        {hometowns.map((ht, idx) => (
          <div key={`ht-${idx}`} className="flex items-center gap-3">
            <MapPin size={20} className="text-gray-600" />
            <span className="text-sm text-gray-800">
              From <span className="font-semibold">{ht.name}</span>
            </span>
          </div>
        ))}
        {relationships.map((rel, idx) => (
          <div key={`rel-${idx}`} className="flex items-center gap-3">
            <Heart size={20} className="text-gray-600" />
            <span className="text-sm text-gray-800">
              <span className="font-semibold">{rel.name}</span>
            </span>
          </div>
        ))}
        {infoItems
          .filter((item) => item.label !== "More")
          .map((item, idx) => (
            <div key={idx} className="flex items-center gap-3">
              <item.icon size={20} className="text-gray-600" />
              <span className="text-sm text-gray-800">{item.label}</span>
            </div>
          ))}
      </div>
      <div className="border-b-[6px] border-[#D1D5DC] my-4 -mx-4"></div>

      {/* Friends Section */}
      <div className="flex justify-between items-center mb-3">
        <div>
          <h3 className="font-bold text-lg">Friends</h3>
          <p className="text-sm text-gray-500">{friendsCount} {friendsCount === 1 ? 'friend' : 'friends'}</p>
        </div>
        <button className="text-black font-semibold active:opacity-70 transition-opacity" onClick={() => window.dispatchEvent(new CustomEvent("openFriendsList", { detail: { uid: viewUid || currentUid } }))}>See all</button>
      </div>
      <div className="grid grid-cols-3 gap-2 mb-4">
        {friendsList.map((friend) => (
          <div key={friend.id} className="flex flex-col cursor-pointer active:scale-95 transition-transform" onClick={() => window.dispatchEvent(new CustomEvent("openProfile", { detail: {uid: friend.id, name: friend.name, pic: friend.profilePic} }))}>
            <div className="aspect-square bg-gray-200 rounded-lg overflow-hidden border border-gray-100 shadow-sm relative">
               {friend.profilePic && friend.profilePic !== "null" ? (
                  <img src={friend.profilePic || undefined} className="w-full h-full object-cover" />
               ) : (
                  <div className="w-full h-full flex items-center justify-center text-4xl text-black font-bold">
                     {friend.name?.charAt(0).toUpperCase() || ''}
                  </div>
               )}
            </div>
            <span className="text-[13px] font-semibold mt-1.5 leading-tight truncate px-1 text-gray-900 capitalize w-full">{friend.name || ""}</span>
          </div>
        ))}
      </div>
      <div className="border-b-[6px] border-[#D1D5DC] my-4 -mx-4"></div>

      {/* Create Post Section */}
      <h3 className="font-bold text-lg mb-3">Posts</h3>
      <div className="bg-white py-3 flex items-center gap-3">
        <div className="w-10 h-10 rounded-full bg-gray-300 overflow-hidden flex items-center justify-center">
          {profilePic && (
            <img
              src={profilePic || undefined}
              alt="Profile"
              className="w-full h-full object-cover"
            />
          )}
        </div>
        <button
          className="flex-1 bg-gray-100 rounded-full p-2 text-sm text-gray-500 text-left active:scale-[0.98] transition-transform focus:outline-none"
          onClick={onNavigateToCreatePost}
        >
          What's on your mind?
        </button>
      </div>
      <div className="border-b-[6px] border-[#D1D5DC] mt-4 -mx-4"></div>

      {/* Feed */}
      <div className="mt-4 -mx-4 border-t border-gray-100">
        {posts.map((post) => (
           <Bubble key={post.id} post={post} onCommentClick={() => setActiveCommentPost(post)} />
        ))}
        {posts.length === 0 && (
           <div className="flex flex-col gap-4 p-4">
              {[1,2].map(i => (
                <div key={i} className="animate-pulse bg-gray-200 rounded-lg h-[200px] w-full border border-[#C0C0C0]"></div>
              ))}
           </div>
        )}
      </div>
      <AnimatePresence>
        {activeCommentPost && (
          <Comments
            post={activeCommentPost}
            onClose={() => setActiveCommentPost(null)}
            profilePic={localStorage.getItem("profilePic")} // Current user's pic
          />
        )}
      </AnimatePresence>
    </div>
  );
}
