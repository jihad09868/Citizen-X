# Firebase Logic Implementation Guidelines

This document provides answers to the requested Firebase functionality in Node.js, React, and Security Rules. 

## 1. Firebase Cloud Function (Node.js) bounds Firebase Realtime Database Posts
**Goal:** A Cloud Function that triggers whenever a new post is added to `/posts` and truncates the total count to a maximum of 100 to prevent exceeding the 1GB free tier limit. 

```javascript
const functions = require('firebase-functions');
const admin = require('firebase-admin');

admin.initializeApp();

exports.truncatePosts = functions.database.ref('/posts/{postId}')
  .onCreate(async (snapshot, context) => {
    const parentRef = snapshot.ref.parent;

    // Fetch all posts ordered by timestamp
    const query = parentRef.orderByChild('timestamp');
    const postsSnapshot = await query.get();

    // Check if total count exceeds 100
    if (postsSnapshot.numChildren() > 100) {
      let childCount = 0;
      const updates = {};
      const numToDelete = postsSnapshot.numChildren() - 100;

      // Identify the oldest posts (assuming chronological order results in earliest returned first)
      postsSnapshot.forEach((child) => {
        if (childCount < numToDelete) {
          updates[child.key] = null; // Mark for deletion
        }
        childCount++;
      });

      // Execute deletion safely
      return parentRef.update(updates);
    }
    return null;
});
```

## 2. React.js client-side bound for Messages in Firebase Realtime Database
**Goal:** Write a React.js function using Firebase Realtime Database SDK v9+ that adds a new message to a chat room at `/chats/{roomId}/messages` and deletes the oldest messages if there are over 50.

```javascript
import { ref, push, set, get, query, orderByChild, limitToFirst, remove } from "firebase/database";
import { db } from "../lib/firebase"; // Assuming the initialized db is here

export const sendMessage = async (roomId, messageData) => {
  const roomMessagesRef = ref(db, `chats/${roomId}/messages`);
  const newMsgRef = push(roomMessagesRef);
  
  // 1. Add the new message
  await set(newMsgRef, {
    ...messageData,
    timestamp: Date.now()
  });

  // 2. Query all messages to prune old ones
  const messagesQuery = query(roomMessagesRef, orderByChild('timestamp'));
  const snapshot = await get(messagesQuery);

  if (snapshot.exists() && snapshot.size > 50) {
    const numToDelete = snapshot.size - 50;
    // 3. Query explicitly the oldest to delete
    const oldestQuery = query(roomMessagesRef, orderByChild('timestamp'), limitToFirst(numToDelete));
    const oldSnap = await get(oldestQuery);
    
    // 4. Delete the target messages sequentially or concurrently
    const deletePromises = [];
    oldSnap.forEach(child => {
      deletePromises.push(remove(child.ref));
    });
    
    await Promise.all(deletePromises);
  }
};
```

## 3. Delete Post and Associated Image from Storage
**Goal:** Create logic for a web app where deleting a post from DB automatically deletes the image from storage (SDK v10).

```javascript
import { getDatabase, ref as dbRef, remove, get } from "firebase/database";
import { getStorage, ref as storageRef, deleteObject } from "firebase/storage";

const db = getDatabase();
const storage = getStorage();

export const deletePostWithImage = async (postId) => {
  const postRef = dbRef(db, `posts/${postId}`);
  
  try {
    const snapshot = await get(postRef);
    if (snapshot.exists()) {
      const postData = snapshot.val();
      
      // Assume the post metadata saved the image path as 'imageStoragePath'
      // Example: 'posts/images/my-image-123.jpg'
      if (postData.imageStoragePath) {
        const imageRef = storageRef(storage, postData.imageStoragePath);
        await deleteObject(imageRef);
        console.log("Image deleted from Storage successfully");
      }
      
      // Once image is deleted, delete the database record
      await remove(postRef);
      console.log("Post deleted from Database successfully");
    }
  } catch (error) {
    console.error("Error removing post and image: ", error);
  }
};
```

## 4. Firebase Realtime Database Security Rules
**Goal:** A rule set for a social media app where:
- Anyone can read posts.
- Only authenticated users can write/create posts.
- A user can only delete or edit their own posts.

```json
{
  "rules": {
    "posts": {
      // Anyone can read posts
      ".read": true,
      
      "$postId": {
        // Must be signed in to create, edit, or delete
        ".write": "auth != null && ( 
          // If it's a new post (doesn't exist yet)
          !data.exists() || 
          // If the post already exists, ensure the current user owns it
          data.child('authorId').val() === auth.uid 
        )",
        
        // Ensure new posts set the authorId to the current user's UID to prevent spoofing
        "authorId": {
          ".validate": "newData.val() === auth.uid"
        }
      }
    }
## 5. Add Post and Prune to Max 100 Entries (Optimized)
**Goal:** JavaScript function to add a new post and delete the oldest if the count exceeds 100, handling "Permission Denied".

```javascript
import { ref, push, set, get, query, orderByChild, limitToFirst, remove } from "firebase/database";
import { db } from "../lib/firebase";

export const addPostAndPrune = async (postData) => {
  const postsRef = ref(db, 'posts');
  
  try {
    // 1. Add the new post
    const newPostRef = push(postsRef);
    await set(newPostRef, {
      ...postData,
      timestamp: Date.now()
    });

    // 2. Fetch the total count to see if we exceed 100
    // Querying without requesting the full payload is tricky in RTDB. 
    // We can do a shallow query or just count children. For optimized scale, 
    // it is usually better to use a Cloud Function, but on client side:
    const allPostsQuery = query(postsRef, orderByChild('timestamp'));
    const snapshot = await get(allPostsQuery);
    
    if (snapshot.exists() && snapshot.size > 100) {
      const numToDelete = snapshot.size - 100;
      
      // 3. Delete the oldest nodes explicitly
      const oldestQuery = query(postsRef, orderByChild('timestamp'), limitToFirst(numToDelete));
      const oldestSnap = await get(oldestQuery);
      
      const deletePromises = [];
      oldestSnap.forEach((child) => {
         deletePromises.push(remove(child.ref));
      });
      await Promise.all(deletePromises);
    }
  } catch (error) {
    if (error.code === 'PERMISSION_DENIED') {
      console.error("Permission Denied: You do not have access to create or delete posts.");
    } else {
      console.error("Failed to add post or prune old posts:", error.message);
    }
  }
};
```
