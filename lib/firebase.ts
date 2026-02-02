// Import the functions you need from the SDKs you need
import { initializeApp } from "firebase/app";
import { getAnalytics } from "firebase/analytics";
import { getAuth } from "firebase/auth";
import { getFirestore } from "firebase/firestore";
import { getStorage } from "firebase/storage";

// Your web app's Firebase configuration
const firebaseConfig = {
  apiKey: "AIzaSyB-6krX2lAR--BKhVbr2LyCPQ_qZD4RQ8U",
  authDomain: "troubleshooting-bb246.firebaseapp.com",
  projectId: "troubleshooting-bb246",
  storageBucket: "troubleshooting-bb246.firebasestorage.app",
  messagingSenderId: "645581001532",
  appId: "1:645581001532:web:d60ec780410f725de84439",
  measurementId: "G-E98K4BCDBX"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);

// Initialize Firebase services
export const auth = getAuth(app);
export const db = getFirestore(app);
export const storage = getStorage(app);

// Initialize Analytics only in browser
let analytics;
if (typeof window !== 'undefined') {
  analytics = getAnalytics(app);
}

export { analytics };
export default app;
