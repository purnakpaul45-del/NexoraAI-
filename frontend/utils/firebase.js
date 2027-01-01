
// Import the functions you need from the SDKs you need
import { initializeApp } from "firebase/app";
import {getAuth, GoogleAuthProvider} from "firebase/auth"
// TODO: Add SDKs for Firebase products that you want to use
// https://firebase.google.com/docs/web/setup#available-libraries

// Your web app's Firebase configuration
const firebaseConfig = {
  apiKey: "AIzaSyBUK0JWeuER_P6E1rdNecAnQHhS8VxN8js",
  authDomain: "nexoraai-2b5c8.firebaseapp.com",
  projectId: "nexoraai-2b5c8",
  storageBucket: "nexoraai-2b5c8.firebasestorage.app",
  messagingSenderId: "856275505381",
  appId: "1:856275505381:web:f3a76bded1dd545822440c",
  measurementId: "G-FE81EWWJ2K"
};


// Initialize Firebase
const app = initializeApp(firebaseConfig);
export const auth=getAuth(app)
 export const googleProvider=new GoogleAuthProvider()