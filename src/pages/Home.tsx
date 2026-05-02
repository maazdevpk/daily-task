import { useState, useEffect } from 'react';
import { collection, query, where, onSnapshot, or, doc } from 'firebase/firestore';
import { db, auth, handleFirestoreError, OperationType } from '../lib/firebase';
import { Task, UserProfile } from '../types';
import VoiceTaskInput from '../components/VoiceTaskInput';
import TaskCard from '../components/TaskCard';
import PrayerTimesCard from '../components/PrayerTimesCard';
import BillScanner from '../components/BillScanner';
import SmartInsight from '../components/SmartInsight';
import FocusMode from '../components/FocusMode';
import MarketPrices from '../components/MarketPrices';
import LoadSheddingAlert from '../components/LoadSheddingAlert';
import LocationRemindersList from '../components/LocationRemindersList';
import { Search, Plus, ZapOff, ChevronDown, MapPin, Sparkles, Trophy } from 'lucide-react';
import { formatDate } from '../lib/utils';

export default function Home() {
  const [tasks, setTasks] = useState<Task[]>([]);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [search, setSearch] = useState('');
  const [showAdd, setShowAdd] = useState(false);
  const [showPlanning, setShowPlanning] = useState(false);

  useEffect(() => {
    if (!auth.currentUser) return;
    const uid = auth.currentUser.uid;
    const path = 'tasks';
    
    // Listen to Profile for Points
    const profileRef = doc(db, 'users', uid);
    const unsubscribeProfile = onSnapshot(profileRef, (snap) => {
      if (snap.exists()) {
        setProfile({ uid: snap.id, ...snap.data() } as UserProfile);
      }
    });

    // Using Filter.or to get tasks where user is owner OR a viewer (group tasks)
    const q = query(
      collection(db, path), 
      or(
        where('userId', '==', uid),
        where('viewers', 'array-contains', uid)
      )
    );

    const unsubscribe = onSnapshot(q, (snapshot) => {
      const taskData = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Task));
      setTasks(taskData.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()));
    }, (error) => {
      handleFirestoreError(error, OperationType.LIST, path);
    });
    return () => {
      unsubscribeProfile();
      unsubscribe();
    };
  }, []);

  const filteredTasks = tasks.filter(t => t.title.toLowerCase().includes(search.toLowerCase()));

  return (
    <div className="p-6 space-y-8 animate-in fade-in duration-500">
      <header className="flex items-start justify-between">
        <div className="space-y-1">
          <div className="flex items-center space-x-2">
            <div className="w-8 h-8 bg-emerald-700 rounded-lg flex items-center justify-center">
              <Sparkles size={16} className="text-white" fill="white" />
            </div>
            <span className="text-[10px] font-black uppercase tracking-[0.2em] text-emerald-800">Daily Tasks</span>
          </div>
          <h1 className="text-3xl font-extrabold text-gray-900 tracking-tight mt-2">Hello, {auth.currentUser?.displayName?.split(' ')[0]}!</h1>
          <p className="text-gray-400 font-bold text-xs uppercase tracking-widest">{formatDate(new Date())}</p>
        </div>
        <div className="bg-emerald-50 border border-emerald-100 p-2 px-4 rounded-2xl flex flex-col items-center">
          <Trophy size={18} className="text-emerald-700 mb-1" />
          <span className="text-lg font-black text-emerald-700 leading-none">{profile?.points || 0}</span>
          <span className="text-[8px] font-bold text-emerald-500 uppercase">XP Points</span>
        </div>
      </header>

      <LoadSheddingAlert />
      <SmartInsight />
      <LocationRemindersList />
      <PrayerTimesCard city="Gujranwala" />
      
      <div className="bg-emerald-700 rounded-3xl p-6 text-white shadow-xl transition-all duration-300">
        <div 
          onClick={() => setShowPlanning(!showPlanning)}
          className="flex items-center justify-between font-bold text-xs uppercase tracking-widest text-emerald-300 cursor-pointer select-none"
        >
          <span>Planning to go out?</span>
          <ChevronDown size={16} className={`transition-transform duration-300 ${showPlanning ? "rotate-180" : ""}`} />
        </div>
        {showPlanning && (
          <div className="space-y-4 pt-4 mt-4 border-t border-emerald-600/50 animate-in fade-in slide-in-from-top-2">
            <h2 className="text-2xl font-black">Market Rates & Locations</h2>
            <p className="text-emerald-100/80 text-xs">Find the best prices and locations for your errands.</p>
            <MarketPrices />
          </div>
        )}
      </div>

      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-xl font-bold text-gray-800">Today's Tasks</h2>
          <div className="flex space-x-2">
            <button className="p-2 bg-amber-50 text-amber-700 rounded-full">
              <ZapOff size={20} />
            </button>
            <button onClick={() => setShowAdd(!showAdd)} className="p-2 bg-emerald-50 text-emerald-700 rounded-full hover:bg-emerald-100 transition-colors">
              <Plus size={20} />
            </button>
          </div>
        </div>

        <div className="relative">
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
          <input
            type="text"
            placeholder="Search tasks..."
            className="w-full bg-gray-50 border-none rounded-2xl py-3 pl-12 pr-4 focus:ring-2 focus:ring-emerald-500/20 placeholder:text-gray-400 font-medium"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>

        {showAdd && <VoiceTaskInput onTaskAdded={() => setShowAdd(false)} />}

        <div className="space-y-3">
          {filteredTasks.length > 0 ? (
            filteredTasks.map((task: Task) => (
              // @ts-ignore
              <TaskCard key={task.id} task={task} />
            ))
          ) : (
            <div className="text-center py-12 space-y-4">
              <div className="w-16 h-16 bg-emerald-50 rounded-full mx-auto flex items-center justify-center">
                <Search className="text-emerald-200" size={32} />
              </div>
              <p className="text-gray-400 font-medium italic">No tasks yet. Let's create something new!</p>
            </div>
          )}
        </div>
      </section>

      <BillScanner />
    </div>
  );
}
