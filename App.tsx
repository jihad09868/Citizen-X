/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useRef } from "react";
import Login from "./login/login";
import Create from "./login/create";
import Home from "./home/home";
import Profile from "./profile/profile";
import EditProfile from "./profile/edit-profile";
import EditBio from "./profile/edit-bio";
import EditDetails from "./profile/edit-details";
import SearchWork from "./profile/search-work";
import EditWorkplace from "./profile/edit-workplace";
import EditWorkplace1 from "./profile/edit-workplace1";
import PrivacySettings from "./profile/privacy-settings";
import EditSchool from "./profile/edit-school";
import SearchSchool from "./profile/search-school";
import EditCollege from "./profile/edit-college";
import SearchCollege from "./profile/search-college";
import SearchCity from "./profile/search-city";
import EditCity from "./profile/edit-city";
import SearchHometown from "./profile/search-hometown";
import EditHometown from "./profile/edit-hometown";
import EditRelationship from "./profile/edit-relationship";
import CreatePost from "./create-post";
import Massenger from "./Massenger/Massenger";
import Chat from "./chat/messages";
import SearchScreen from "./search/search";
import FriendScreen from "./friend/friend";
import FriendsList from "./profile/friends-list";
import Loading from "./components/Loading";
import Preview, { PreviewData } from "./home/imagepreview";
import PhotoList, { PhotoListData } from "./home/photo-list";

import { hasBeenLoaded, markAsLoaded, clearCache } from "./lib/Cache";

export default function App() {
  const [screen, setScreen] = useState<
    | "login"
    | "create"
    | "home"
    | "loading"
    | "profile"
    | "edit-profile"
    | "edit-bio"
    | "edit-details"
    | "search-work"
    | "edit-workplace"
    | "edit-workplace1"
    | "privacy-settings"
    | "search-school"
    | "edit-school"
    | "search-college"
    | "edit-college"
    | "search-city"
    | "edit-city"
    | "search-hometown"
    | "edit-hometown"
    | "edit-relationship"
    | "create-post"
    | "massenger"
    | "chat"
    | "search"
    | "friends"
    | "friendsList"
  >("loading");
  const [viewUid, setViewUid] = useState<string | null>(null);
  const [viewProfileData, setViewProfileData] = useState<any>(null);
  const [prefill, setPrefill] = useState({ emailOrMobile: "", password: "" });
  const [workplaceName, setWorkplaceName] = useState("");
  const [editingWorkId, setEditingWorkId] = useState("");
  const [schoolName, setSchoolName] = useState("");
  const [collegeName, setCollegeName] = useState("");
  const [cityName, setCityName] = useState("");
  const [hometownName, setHometownName] = useState("");
  const [editingSchoolId, setEditingSchoolId] = useState("");
  const [editingCollegeId, setEditingCollegeId] = useState("");
  const [editingCityId, setEditingCityId] = useState("");
  const [editingHometownId, setEditingHometownId] = useState("");
  const [editingRelationshipId, setEditingRelationshipId] = useState("");
  const [privacyOption, setPrivacyOption] = useState("Public");
  const [previewData, setPreviewData] = useState<PreviewData | null>(null);
  const [photoListData, setPhotoListData] = useState<PhotoListData | null>(null);

  const [initialChatUid, setInitialChatUid] = useState<string | null>(null);
  const [navStack, setNavStack] = useState<{screen: any, viewUid: string | null, viewProfileData: any}[]>([]);
  
  const stateRef = useRef({ screen, viewUid, viewProfileData });
  useEffect(() => {
     stateRef.current = { screen, viewUid, viewProfileData };
  }, [screen, viewUid, viewProfileData]);

  // Prevent UI scaling/resizing when virtual keyboard opens (Mobile fix)
  useEffect(() => {
     let initialHeight = window.innerHeight;
     const setAppHeight = () => {
        if (Math.abs(window.innerHeight - initialHeight) < 100) {
           initialHeight = window.innerHeight; 
        }
        document.documentElement.style.setProperty('--app-height', `${initialHeight}px`);
     };
     setAppHeight();
     window.addEventListener('resize', setAppHeight);
     const style = document.createElement('style');
     style.innerHTML = `
        html, body, #root {
           height: var(--app-height, 100vh) !important;
           overflow: hidden;
           position: relative;
        }
        * {
           -webkit-tap-highlight-color: transparent;
        }
     `;
     document.head.appendChild(style);
     return () => {
        window.removeEventListener('resize', setAppHeight);
        document.head.removeChild(style);
     };
  }, []);

  const handleScreenChange = (newScreen: any) => {
     setNavStack([]);
     setScreen(newScreen);
  };

  const handleProfileBack = () => {
     if (navStack.length > 0) {
        const last = navStack[navStack.length - 1];
        setNavStack(prev => prev.slice(0, -1));
        setViewUid(last.viewUid);
        setViewProfileData(last.viewProfileData);
        setScreen(last.screen);
     } else {
        handleScreenChange("home");
     }
  };

  useEffect(() => {
    const isLoggedIn = localStorage.getItem("isLoggedIn");
    if (isLoggedIn === "true") {
      setTimeout(() => handleScreenChange("home"), 100);
    } else {
      setTimeout(() => handleScreenChange("login"), 100);
    }

    const handleOpenPreview = (e: any) => {
      setPreviewData(e.detail);
    };
    
    const handleOpenPhotoList = (e: any) => {
      setPhotoListData(e.detail);
    };

    const handleOpenProfile = (e: any) => {
      const { screen: s, viewUid: u, viewProfileData: pd } = stateRef.current;
      setNavStack(prev => [...prev, { screen: s, viewUid: u, viewProfileData: pd }]);
      
      if (e.detail && typeof e.detail === 'object') {
        setViewProfileData(e.detail);
        setViewUid(e.detail.uid);
      } else {
        setViewProfileData(null);
        setViewUid(e.detail);
      }
      setScreen("profile");
    };

    const handleOpenFriendsList = (e: any) => {
      const { screen: s, viewUid: u, viewProfileData: pd } = stateRef.current;
      setNavStack(prev => [...prev, { screen: s, viewUid: u, viewProfileData: pd }]);
      if (e.detail && typeof e.detail === 'object') {
         setViewUid(e.detail.uid);
      }
      setScreen("friendsList");
    };
    
    const handleLogoutEvent = () => {
      handleScreenChange("login");
    };

    let presenceUnsubs: Array<() => void> = [];
    let isIdle = false;
    let idleTimeout: any = null;
    let currentAuthUser: any = null;
    let rtdb: any = null;
    let dbRef: any = null;
    let dbSet: any = null;

    import("./lib/firebase").then(({ db, auth }) => {
      rtdb = db;
      import("firebase/auth").then(({ onAuthStateChanged }) => {
        import("firebase/database").then(({ ref, onValue, onDisconnect, set }) => {
          dbRef = ref;
          dbSet = set;
          const authUnsub = onAuthStateChanged(auth, (user) => {
            currentAuthUser = user;
            if (user) {
              const connectedRef = ref(db, ".info/connected");
              const userStatusRef = ref(db, `status/${user.uid}`);
              const snapUnsub = onValue(connectedRef, (snap) => {
                if (snap.val() === true) {
                  onDisconnect(userStatusRef).set({ state: "offline", last_changed: Date.now() }).then(() => {
                    if (!isIdle) {
                       set(userStatusRef, { state: "online", last_changed: Date.now() });
                    }
                  });
                }
              });
              presenceUnsubs.push(() => snapUnsub());
            } else {
              // Optionally handle offline if user deletes account from auth, or log out
            }
          });
          presenceUnsubs.push(authUnsub);
        });
      });
    });

    const goIdle = () => {
       if (!isIdle && currentAuthUser && rtdb && dbRef && dbSet) {
          isIdle = true;
          dbSet(dbRef(rtdb, `status/${currentAuthUser.uid}`), { state: "offline", last_changed: Date.now() });
       }
    };

    let lastDbUpdateTime = 0;
    const goActive = () => {
       if (currentAuthUser && rtdb && dbRef && dbSet) {
          const now = Date.now();
          if (isIdle || now - lastDbUpdateTime > 60000) {
             isIdle = false;
             lastDbUpdateTime = now;
             dbSet(dbRef(rtdb, `status/${currentAuthUser.uid}`), { state: "online", last_changed: now });
          }
       }
       if (idleTimeout) clearTimeout(idleTimeout);
       idleTimeout = setTimeout(goIdle, 5 * 60 * 1000); // 5 minutes
    };

    const events = ['mousedown', 'keydown', 'scroll', 'touchstart'];
    events.forEach(e => window.addEventListener(e, goActive, { passive: true }));
    document.addEventListener("visibilitychange", () => {
       if (document.hidden) goIdle();
       else goActive();
    });
    goActive();

    const handleOpenChat = (e: any) => {
      setInitialChatUid(e.detail);
      setScreen("massenger");
    };

    const handleSetActiveChat = (e: any) => {
      setInitialChatUid(e.detail);
    };

    window.addEventListener("openPreview", handleOpenPreview);
    window.addEventListener("openPhotoList", handleOpenPhotoList);
    window.addEventListener("openProfile", handleOpenProfile);
    window.addEventListener("openFriendsList", handleOpenFriendsList);
    window.addEventListener("openChat", handleOpenChat);
    window.addEventListener("setActiveChat", handleSetActiveChat);
    window.addEventListener("logout", handleLogoutEvent);

    return () => {
      window.removeEventListener("openPreview", handleOpenPreview);
      window.removeEventListener("openPhotoList", handleOpenPhotoList);
      window.removeEventListener("openProfile", handleOpenProfile);
      window.removeEventListener("openFriendsList", handleOpenFriendsList);
      window.removeEventListener("openChat", handleOpenChat);
      window.removeEventListener("setActiveChat", handleSetActiveChat);
      window.removeEventListener("logout", handleLogoutEvent);
      presenceUnsubs.forEach(unsub => unsub());
    };
  }, []);

  const handleAccountCreated = (emailOrMobile: string, pass: string) => {
    setPrefill({ emailOrMobile, password: pass });
    setScreen("login");
  };

  const handleLoginSuccess = () => {
    localStorage.setItem("isLoggedIn", "true");
    setScreen("home");
  };

  return (
    <>
      {screen === "loading" ? (
        <Loading />
      ) : screen === "login" ? (
        <Login
          onNavigateToCreate={() => setScreen("create")}
          prefill={prefill}
          onLoginSuccess={handleLoginSuccess}
        />
      ) : screen === "create" ? (
        <Create
          onBack={() => setScreen("login")}
          onAccountCreated={handleAccountCreated}
        />
      ) : screen === "profile" ? (
        <Profile
          onBack={handleProfileBack}
          onNavigateToSearch={() => setScreen("search")}
          onNavigateToEdit={() => setScreen("edit-profile")}
          onNavigateToCreatePost={() => setScreen("create-post")}
          onMessage={(uid) => { setInitialChatUid(uid); setScreen("massenger"); }}
          viewUid={viewUid}
          initialData={viewProfileData}
        />
      ) : screen === "edit-profile" ? (
        <EditProfile
          onBack={() => setScreen("profile")}
          onNavigateToBio={() => setScreen("edit-bio")}
          onNavigateToDetails={() => setScreen("edit-details")}
        />
      ) : screen === "edit-bio" ? (
        <EditBio onBack={() => setScreen("edit-profile")} />
      ) : screen === "edit-details" ? (
        <EditDetails
          onBack={() => setScreen("edit-profile")}
          onNavigateToSearchWork={() => setScreen("search-work")}
          onEditWork={(id) => {
            setEditingWorkId(id);
            setScreen("edit-workplace1");
          }}
          onNavigateToSearchSchool={() => setScreen("search-school")}
          onNavigateToSearchCollege={() => setScreen("search-college")}
          onEditSchool={(id) => {
            setEditingSchoolId(id);
            setScreen("edit-school");
          }}
          onEditCollege={(id) => {
            setEditingCollegeId(id);
            setScreen("edit-college");
          }}
          onNavigateToSearchCity={() => setScreen("search-city")}
          onNavigateToSearchHometown={() => setScreen("search-hometown")}
          onEditCity={(id) => {
            setEditingCityId(id);
            setScreen("edit-city");
          }}
          onEditHometown={(id) => {
            setEditingHometownId(id);
            setScreen("edit-hometown");
          }}
          onNavigateToRelationship={() => setScreen("edit-relationship")}
          onEditRelationship={(id) => {
            setEditingRelationshipId(id);
            setScreen("edit-relationship");
          }}
        />
      ) : screen === "search-work" ? (
        <SearchWork
          onBack={() => setScreen("edit-details")}
          onNavigateToEditWorkplace={(name) => {
            setWorkplaceName(name);
            setScreen("edit-workplace");
          }}
        />
      ) : screen === "search-school" ? (
        <SearchSchool
          onBack={() => setScreen("edit-details")}
          onNavigateToEditSchool={(name) => {
            setSchoolName(name);
            setEditingSchoolId("");
            setScreen("edit-school");
          }}
        />
      ) : screen === "search-college" ? (
        <SearchCollege
          onBack={() => setScreen("edit-details")}
          onNavigateToEditCollege={(name) => {
            setCollegeName(name);
            setEditingCollegeId("");
            setScreen("edit-college");
          }}
        />
      ) : screen === "edit-workplace" ? (
        <EditWorkplace
          name={workplaceName}
          onBack={() => setScreen("search-work")}
          onNavigateToPrivacy={() => setScreen("privacy-settings")}
          onSave={() => setScreen("edit-details")}
        />
      ) : screen === "edit-school" ? (
        <EditSchool
          name={schoolName}
          schoolId={editingSchoolId}
          onBack={() =>
            setScreen(editingSchoolId ? "edit-details" : "search-school")
          }
          onNavigateToPrivacy={() => setScreen("privacy-settings")}
          onSave={() => setScreen("edit-details")}
          onDelete={() => setScreen("edit-details")}
        />
      ) : screen === "edit-college" ? (
        <EditCollege
          name={collegeName}
          collegeId={editingCollegeId}
          onBack={() =>
            setScreen(editingCollegeId ? "edit-details" : "search-college")
          }
          onNavigateToPrivacy={() => setScreen("privacy-settings")}
          onSave={() => setScreen("edit-details")}
          onDelete={() => setScreen("edit-details")}
        />
      ) : screen === "search-city" ? (
        <SearchCity
          onBack={() => setScreen("edit-details")}
          onNavigateToEditCity={(name) => {
            setCityName(name);
            setEditingCityId("");
            setScreen("edit-city");
          }}
        />
      ) : screen === "edit-city" ? (
        <EditCity
          name={cityName}
          cityId={editingCityId}
          onBack={() =>
            setScreen(editingCityId ? "edit-details" : "search-city")
          }
          onNavigateToPrivacy={() => setScreen("privacy-settings")}
          onSave={() => setScreen("edit-details")}
          onDelete={() => setScreen("edit-details")}
        />
      ) : screen === "search-hometown" ? (
        <SearchHometown
          onBack={() => setScreen("edit-details")}
          onNavigateToEditHometown={(name) => {
            setHometownName(name);
            setEditingHometownId("");
            setScreen("edit-hometown");
          }}
        />
      ) : screen === "edit-hometown" ? (
        <EditHometown
          name={hometownName}
          hometownId={editingHometownId}
          onBack={() =>
            setScreen(editingHometownId ? "edit-details" : "search-hometown")
          }
          onNavigateToPrivacy={() => setScreen("privacy-settings")}
          onSave={() => setScreen("edit-details")}
          onDelete={() => setScreen("edit-details")}
        />
      ) : screen === "edit-relationship" ? (
        <EditRelationship
          relationshipId={editingRelationshipId}
          onBack={() => setScreen("edit-details")}
          onSave={() => setScreen("edit-details")}
          onDelete={() => setScreen("edit-details")}
        />
      ) : screen === "edit-workplace1" ? (
        <EditWorkplace1
          workId={editingWorkId}
          onBack={() => setScreen("edit-details")}
          onNavigateToPrivacy={() => setScreen("privacy-settings")}
          onSave={() => setScreen("edit-details")}
          onDelete={() => setScreen("edit-details")}
        />
      ) : screen === "privacy-settings" ? (
        <PrivacySettings
          onBack={() => setScreen("edit-workplace")}
          onDone={(opt) => {
            setPrivacyOption(opt);
            setScreen("edit-workplace");
          }}
        />
      ) : screen === "create-post" ? (
        <CreatePost onBack={() => setScreen("home")} />
      ) : screen === "massenger" ? (
        <Massenger onBack={() => setScreen("home")} initialChatUid={initialChatUid} />
      ) : screen === "chat" ? (
        <Chat onBack={() => setScreen("home")} />
      ) : screen === "search" ? (
        <SearchScreen 
          onBack={() => setScreen("home")} 
          onSelectUser={(id) => {
             setViewUid(id);
             setScreen("profile");
          }} 
        />
      ) : screen === "friendsList" ? (
        <FriendsList viewUid={viewUid} onBack={() => { setScreen("profile"); }} />
      ) : screen === "friends" ? (
        <FriendScreen onBack={() => setScreen("home")} />
      ) : (
        <Home
          onNavigateToProfile={() => {
            setViewUid(localStorage.getItem("uid"));
            setScreen("profile");
          }}
          onNavigateToCreatePost={() => setScreen("create-post")}
          onNavigateToChat={() => {
            const bar = document.createElement("div");
            bar.className = "fixed top-0 left-0 h-[3px] bg-black z-[100] transition-all duration-300 ease-out";
            bar.style.width = "0%";
            document.body.appendChild(bar);
            
            setTimeout(() => { bar.style.width = "40%"; }, 10);
            setTimeout(() => { bar.style.width = "80%"; }, 150);
            setTimeout(() => { bar.style.width = "100%"; }, 300);
            setTimeout(() => { 
                bar.style.opacity = "0"; 
                setInitialChatUid(null); 
                setScreen("massenger"); 
            }, 400);
            setTimeout(() => { bar.remove(); }, 600);
          }}
          onNavigateToSearch={() => {
            const bar = document.createElement("div");
            bar.className = "fixed top-0 left-0 h-[3px] bg-black z-[100] transition-all duration-300 ease-out";
            bar.style.width = "0%";
            document.body.appendChild(bar);
            
            setTimeout(() => { bar.style.width = "40%"; }, 10);
            setTimeout(() => { bar.style.width = "80%"; }, 150);
            setTimeout(() => { bar.style.width = "100%"; }, 300);
            setTimeout(() => { bar.style.opacity = "0"; setScreen("search"); }, 400);
            setTimeout(() => { bar.remove(); }, 600);
          }}
          onNavigateToFriends={() => {
            const bar = document.createElement("div");
            bar.className = "fixed top-0 left-0 h-[3px] bg-black z-[100] transition-all duration-300 ease-out";
            bar.style.width = "0%";
            document.body.appendChild(bar);
            
            setTimeout(() => { bar.style.width = "40%"; }, 10);
            setTimeout(() => { bar.style.width = "80%"; }, 150);
            setTimeout(() => { bar.style.width = "100%"; }, 300);
            setTimeout(() => { bar.style.opacity = "0"; setScreen("friends"); }, 400);
            setTimeout(() => { bar.remove(); }, 600);
          }}
        />
      )}
      {previewData && (
        <Preview data={previewData} onClose={() => setPreviewData(null)} />
      )}
      {photoListData && (
        <PhotoList data={photoListData} onClose={() => setPhotoListData(null)} />
      )}
    </>
  );
}
