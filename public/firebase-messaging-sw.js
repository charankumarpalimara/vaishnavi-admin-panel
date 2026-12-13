importScripts("https://www.gstatic.com/firebasejs/11.0.0/firebase-app-compat.js");
importScripts("https://www.gstatic.com/firebasejs/11.0.0/firebase-messaging-compat.js");

firebase.initializeApp({
  apiKey: "AIzaSyDNY0VnZE87VUsZYpzYuQE-M97mcSsOeE0",
  authDomain: "vaishnavi-beauty-services.firebaseapp.com",
  projectId: "vaishnavi-beauty-services",
  storageBucket: "vaishnavi-beauty-services.firebasestorage.app",
  messagingSenderId: "384520268942",
  appId: "1:384520268942:web:a9ceceaa1f1b9a4d792ddf",
});

const messaging = firebase.messaging();

messaging.onBackgroundMessage((payload) => {
  const title = payload.notification?.title || "Vaishnavi Beauty Services";
  const options = {
    body: payload.notification?.body || "",
    icon: "/logo.png",
  };
  self.registration.showNotification(title, options);
});
