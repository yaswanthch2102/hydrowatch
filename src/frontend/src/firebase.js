import { initializeApp } from "firebase/app";
import { getAuth } from "firebase/auth";
import { getDatabase } from "firebase/database";

const firebaseConfig = {
  apiKey: "AIzaSyD9KZw8YRJOkzOxAX7LmVXyiiuOqksZA6w",
  authDomain: "waterquality-2a69c.firebaseapp.com",
  databaseURL:
    "https://waterquality-2a69c-default-rtdb.asia-southeast1.firebasedatabase.app",
  projectId: "waterquality-2a69c",
  storageBucket: "waterquality-2a69c.firebasestorage.app",
  messagingSenderId: "928464161494",
  appId: "1:928464161494:web:e063f5d8b4bd16e0545777",
  measurementId: "G-25C2M2HFTQ",
};

const app = initializeApp(firebaseConfig);
export const database = getDatabase(app);
export const auth = getAuth(app);
