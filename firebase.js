// Import the functions you need from the SDKs you need
import { initializeApp } from "https://www.gstatic.com/firebasejs/11.6.1/firebase-app.js";
import { getAnalytics } from "https://www.gstatic.com/firebasejs/11.6.1/firebase-analytics.js";
  // TODO: Add SDKs for Firebase products that you want to use
  // https://firebase.google.com/docs/web/setup#available-libraries

  // Your web app's Firebase configuration
  // For Firebase JS SDK v7.20.0 and later, measurementId is optional
const firebaseConfig = {
  apiKey: "AIzaSyD8HGuYh2SdnjsVzgAqtxJ9Jn2aP2CEWMk",
  authDomain: "tup-service-marketplace-system.firebaseapp.com",
  projectId: "tup-service-marketplace-system",
  storageBucket: "tup-service-marketplace-system.firebasestorage.app",
  messagingSenderId: "452700163871",
  appId: "1:452700163871:web:7632697d5f8454dd44ea2a",
  measurementId: "G-49ZRSGXY70"
};

  // Initialize Firebase
const app = initializeApp(firebaseConfig);
const analytics = getAnalytics(app);
