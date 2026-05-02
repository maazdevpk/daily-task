/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { useState, useEffect } from 'react';
import { onAuthStateChanged, User } from 'firebase/auth';
import { auth, db } from './lib/firebase';
import { doc, getDoc, setDoc } from 'firebase/firestore';
import Home from './pages/Home';
import Planner from './pages/Planner';
import Habits from './pages/Habits';
import Groups from './pages/Groups';
import Profile from './pages/Profile';
import Student from './pages/Student';
import Navigation from './components/layout/Navigation';
import Login from './pages/Login';
import { motion, AnimatePresence } from 'motion/react';
import LocationMonitor from './components/LocationMonitor';
import NotificationSystem from './components/NotificationSystem';

import SplashScreen from './components/SplashScreen';

export default function App() {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (u) => {
      setUser(u);
      
      if (u) {
        // Initialize user profile document if it doesn't exist
        const profileRef = doc(db, "users", u.uid);
        const snap = await getDoc(profileRef);
        if (!snap.exists()) {
          await setDoc(profileRef, {
            uid: u.uid,
            email: u.email,
            displayName: u.displayName || "User",
            photoURL: u.photoURL,
            points: 0,
            language: "en",
            createdAt: new Date().toISOString()
          }).catch(err => console.error("Error creating profile:", err));
        }
      }

      // Slight delay for better UX branding
      setTimeout(() => setLoading(false), 2000);
    });
    return () => unsubscribe();
  }, []);

  if (loading) {
    return <SplashScreen />;
  }

  return (
    <Router>
      <div className="min-h-screen bg-[#FDFCF8] text-[#1D1D1D] font-sans pb-20 selection:bg-emerald-100">
        <main className="max-w-md mx-auto min-h-screen relative shadow-xl bg-white border-x border-gray-100">
          <AnimatePresence mode="wait">
            <Routes>
              <Route path="/login" element={!user ? <Login /> : <Navigate to="/" />} />
              <Route path="/" element={user ? <Home /> : <Navigate to="/login" />} />
              <Route path="/planner" element={user ? <Planner /> : <Navigate to="/login" />} />
              <Route path="/habits" element={user ? <Habits /> : <Navigate to="/login" />} />
              <Route path="/student" element={user ? <Student /> : <Navigate to="/login" />} />
              <Route path="/groups" element={user ? <Groups /> : <Navigate to="/login" />} />
              <Route path="/profile" element={user ? <Profile /> : <Navigate to="/login" />} />
            </Routes>
          </AnimatePresence>
          {user && <Navigation />}
          <LocationMonitor />
          <NotificationSystem />
        </main>
      </div>
    </Router>
  );
}

