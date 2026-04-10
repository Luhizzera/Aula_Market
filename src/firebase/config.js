import { initializeApp } from "firebase/app";
import { getAuth } from "firebase/auth";
import { getFirestore } from "firebase/firestore";

// Your web app's Firebase configuration
const firebaseConfig = {
  apiKey: "AIzaSyCz-LbiIlc13ktMcLOtrifvqZYFdwqRbAE",
  authDomain: "vueproj-6fe86.firebaseapp.com",
  projectId: "vueproj-6fe86",
  storageBucket: "vueproj-6fe86.firebasestorage.app",
  messagingSenderId: "1019785815003",
  appId: "1:1019785815003:web:d669eb570f6ad8c8f47dfe",
  measurementId: "G-YEKPT9X35C"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);

const auth = getAuth(app);
const db = getFirestore(app);

export { auth, db };