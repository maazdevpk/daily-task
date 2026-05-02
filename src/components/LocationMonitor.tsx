import { useState, useEffect } from 'react';
import { collection, query, where, onSnapshot, updateDoc, doc } from 'firebase/firestore';
import { db, auth, handleFirestoreError, OperationType } from '../lib/firebase';
import { Task } from '../types';
import { MapPin, BellRing } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

export default function LocationMonitor() {
  const [tasks, setTasks] = useState<Task[]>([]);
  const [currentLocation, setCurrentLocation] = useState<GeolocationCoordinates | null>(null);
  const [notifiedTasks, setNotifiedTasks] = useState<string[]>([]);
  const [activeTrigger, setActiveTrigger] = useState<Task | null>(null);
  const [insideTaskIds, setInsideTaskIds] = useState<string[]>([]);

  useEffect(() => {
    if (!auth.currentUser) return;
    const q = query(
      collection(db, 'tasks'), 
      where('userId', '==', auth.currentUser.uid),
      where('status', '==', 'pending')
    );
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const taskData = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Task));
      setTasks(taskData.filter(t => !!t.location));
    }, (error) => {
      handleFirestoreError(error, OperationType.LIST, 'tasks');
    });
    return () => unsubscribe();
  }, [auth.currentUser]);

  useEffect(() => {
    if (!navigator.geolocation) return;

    const watchId = navigator.geolocation.watchPosition(
      (position) => {
        setCurrentLocation(position.coords);
      },
      (error) => console.error("Geolocation error:", error),
      { enableHighAccuracy: true, timeout: 5000, maximumAge: 0 }
    );

    return () => navigator.geolocation.clearWatch(watchId);
  }, []);

  useEffect(() => {
    if (!currentLocation || tasks.length === 0) return;

    const nextInsideIds: string[] = [];

    tasks.forEach(task => {
      if (!task.location) return;

      const distance = calculateDistance(
        currentLocation.latitude,
        currentLocation.longitude,
        task.location.latitude,
        task.location.longitude
      );

      const isInsideNow = distance <= task.location.radius;
      const wasInside = insideTaskIds.includes(task.id);

      if (isInsideNow) {
        nextInsideIds.push(task.id);
        
        // Arrival Trigger
        if (!wasInside && !notifiedTasks.includes(`${task.id}_arrival`)) {
          setActiveTrigger({ ...task, title: `Arrived: ${task.title}` } as any);
          setNotifiedTasks(prev => [...prev, `${task.id}_arrival`]);
          
          if ("Notification" in window && Notification.permission === "granted") {
            new Notification(`Arrived: ${task.title}`, {
              body: `You have arrived at ${task.location.name}!`,
            });
          }
        }
      } else {
        // Leave Trigger
        if (wasInside && !notifiedTasks.includes(`${task.id}_leave`)) {
          setActiveTrigger({ ...task, title: `Left: ${task.title}` } as any);
          setNotifiedTasks(prev => [...prev, `${task.id}_leave`]);
          
          if ("Notification" in window && Notification.permission === "granted") {
            new Notification(`Left: ${task.title}`, {
              body: `You have left ${task.location.name}!`,
            });
          }
        }
      }
    });

    if (JSON.stringify(nextInsideIds) !== JSON.stringify(insideTaskIds)) {
      setInsideTaskIds(nextInsideIds);
    }
  }, [currentLocation, tasks, insideTaskIds, notifiedTasks]);

  // Haversine formula
  function calculateDistance(lat1: number, lon1: number, lat2: number, lon2: number) {
    const R = 6371e3; // metres
    const φ1 = lat1 * Math.PI/180;
    const φ2 = lat2 * Math.PI/180;
    const Δφ = (lat2-lat1) * Math.PI/180;
    const Δλ = (lon2-lon1) * Math.PI/180;

    const a = Math.sin(Δφ/2) * Math.sin(Δφ/2) +
              Math.cos(φ1) * Math.cos(φ2) *
              Math.sin(Δλ/2) * Math.sin(Δλ/2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));

    return R * c;
  }

  const dismissTrigger = () => setActiveTrigger(null);

  if (!activeTrigger) return null;

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0, y: 50 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: 50 }}
        className="fixed bottom-24 left-6 right-6 z-[60] bg-emerald-900 text-white p-6 rounded-[2rem] shadow-2xl space-y-4 border-2 border-emerald-500/30"
      >
        <div className="flex items-start justify-between">
          <div className="bg-emerald-500/20 p-3 rounded-2xl">
            <BellRing className="text-emerald-400 animate-bounce" />
          </div>
          <button onClick={dismissTrigger} className="text-white/40 hover:text-white">
            Dismiss
          </button>
        </div>
        
        <div className="space-y-1">
          <h3 className="text-xs font-bold text-emerald-300 uppercase tracking-widest">Location Trigger</h3>
          <p className="text-xl font-black">{activeTrigger.title}</p>
          <p className="text-sm opacity-80 flex items-center">
            <MapPin size={14} className="mr-1" />
            You are near {activeTrigger.location?.name}
          </p>
        </div>

        <button 
          onClick={dismissTrigger}
          className="w-full bg-white text-emerald-900 font-bold py-3 rounded-xl shadow-lg transition-transform active:scale-95"
        >
          Thanks for the reminder!
        </button>
      </motion.div>
    </AnimatePresence>
  );
}
