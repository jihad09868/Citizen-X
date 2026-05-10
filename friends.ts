import { ref, set, remove, get } from "firebase/database";
import { db } from "./firebase";

export const sendFriendRequest = async (senderId: string, receiverId: string) => {
   await set(ref(db, `friendRequests/${receiverId}/${senderId}`), Date.now());
   await set(ref(db, `sentRequests/${senderId}/${receiverId}`), Date.now());
};

export const cancelFriendRequest = async (senderId: string, receiverId: string) => {
   await remove(ref(db, `friendRequests/${receiverId}/${senderId}`));
   await remove(ref(db, `sentRequests/${senderId}/${receiverId}`));
};

export const rejectFriendRequest = async (receiverId: string, senderId: string) => {
   await remove(ref(db, `friendRequests/${receiverId}/${senderId}`));
   await remove(ref(db, `sentRequests/${senderId}/${receiverId}`));
};

export const acceptFriendRequest = async (receiverId: string, senderId: string) => {
   await remove(ref(db, `friendRequests/${receiverId}/${senderId}`));
   await remove(ref(db, `sentRequests/${senderId}/${receiverId}`));
   await set(ref(db, `friends/${receiverId}/${senderId}`), Date.now());
   await set(ref(db, `friends/${senderId}/${receiverId}`), Date.now());
};

export const removeFriend = async (uid1: string, uid2: string) => {
   await remove(ref(db, `friends/${uid1}/${uid2}`));
   await remove(ref(db, `friends/${uid2}/${uid1}`));
};
