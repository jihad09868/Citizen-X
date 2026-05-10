import { initializeApp } from "firebase/app";
import { getAnalytics } from "firebase/analytics";
import { getAuth } from "firebase/auth";
import { getDatabase } from "firebase/database";

const firebaseConfig = {
  apiKey: "AIzaSyAAC4l_1bRkyeuP0z30yrdCsBv9DzmlUCQ",
  authDomain: "citizen---x.firebaseapp.com",
  databaseURL: "https://citizen---x-default-rtdb.firebaseio.com",
  projectId: "citizen---x",
  storageBucket: "citizen---x.firebasestorage.app",
  messagingSenderId: "302087267673",
  appId: "1:302087267673:web:1b72befdca9cf12e739848",
  measurementId: "G-4FZNEP3N9Z"
};

export const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const db = getDatabase(app);
