import React, { useState, useEffect } from 'react';
import { db, auth, handleFirestoreError, OperationType } from '../lib/firebase';
import { collection, query, where, onSnapshot, addDoc, updateDoc, doc, deleteDoc, getDoc, setDoc } from 'firebase/firestore';
import { updateXP } from '../lib/points';
import { Habit, UserProfile } from '../types';
import { motion, AnimatePresence } from 'motion/react';
import { Star, Plus, Flame, Droplets, Moon, Dumbbell, Trophy, Trash2, Edit2, Check, X, Sparkles, Award } from 'lucide-react';
import FocusMode from '../components/FocusMode';
import { cn } from '../lib/utils';
import { HABIT_ICONS } from '../constants';

const ICON_MAP = {
  Moon: Moon,
  Droplets: Droplets,
  Dumbbell: Dumbbell,
  Star: Star,
};

export default function Habits() {
  const [habits, setHabits] = useState<Habit[]>([]);
  const [tasbeeh, setTasbeeh] = useState(0);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [editingHabit, setEditingHabit] = useState<string | null>(null);
  const [deletingHabit, setDeletingHabit] = useState<string | null>(null);
  const [editName, setEditName] = useState('');

  useEffect(() => {
    if (!auth.currentUser) return;

    // Fetch Habits
    const q = query(collection(db, 'habits'), where('userId', '==', auth.currentUser.uid));
    const unsubscribeHabits = onSnapshot(q, (snapshot) => {
      setHabits(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Habit)));
    }, (error) => {
      handleFirestoreError(error, OperationType.LIST, 'habits');
    });

    // Fetch Profile for Points
    const profileRef = doc(db, 'users', auth.currentUser.uid);
    const unsubscribeProfile = onSnapshot(profileRef, (docSnap) => {
      if (docSnap.exists()) {
        setProfile({ uid: docSnap.id, ...docSnap.data() } as UserProfile);
      }
    });

    return () => {
      unsubscribeHabits();
      unsubscribeProfile();
    };
  }, []);

  const completeHabit = async (habit: Habit) => {
    if (editingHabit) return;
    
    const habitRef = doc(db, 'habits', habit.id);
    const today = new Date().toISOString().split('T')[0];
    const yesterday = new Date(Date.now() - 86400000).toISOString().split('T')[0];
    
    try {
      if (habit.lastCompleted !== today) {
        let newStreak = habit.streak || 0;
        if (habit.lastCompleted === yesterday) {
          newStreak += 1;
        } else {
          newStreak = 1;
        }

        await updateDoc(habitRef, {
          streak: newStreak,
          lastCompleted: today,
          completedDays: [...(habit.completedDays || []), today]
        });
        
        // Bonus points for streaks
        let bonus = 10;
        if (newStreak % 7 === 0) bonus += 50; // Weekly bonus
        if (newStreak % 30 === 0) bonus += 200; // Monthly bonus
        
        await updateXP(bonus);
      } else {
        // Toggle off for today (undo)
        if (!habit.completedDays) return;
        const newCompletedDays = habit.completedDays.filter(d => d !== today);
        
        await updateDoc(habitRef, {
          streak: Math.max(0, (habit.streak || 1) - 1),
          lastCompleted: habit.completedDays[habit.completedDays.length - 2] || '',
          completedDays: newCompletedDays
        });
        
        // Remove points (including any bonus that was granted today)
        let pointsToRemove = 10;
        if (habit.streak && habit.streak % 7 === 0) pointsToRemove += 50;
        if (habit.streak && habit.streak % 30 === 0) pointsToRemove += 200;
        await updateXP(-pointsToRemove);
      }
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `habits/${habit.id}`);
    }
  };

  const addHabit = async (type: Habit['type'], name: string) => {
    if (!auth.currentUser) return;
    try {
      await addDoc(collection(db, 'habits'), {
        userId: auth.currentUser.uid,
        name,
        type,
        streak: 0,
        createdAt: new Date().toISOString(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, 'habits');
    }
  };

  const deleteHabit = async (e: React.MouseEvent, id: string) => {
    e.stopPropagation();
    if (deletingHabit !== id) {
      setDeletingHabit(id);
      setTimeout(() => setDeletingHabit(null), 3000);
      return;
    }
    
    try {
      await deleteDoc(doc(db, 'habits', id));
      setDeletingHabit(null);
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, `habits/${id}`);
    }
  };

  const startEditing = (e: React.MouseEvent, habit: Habit) => {
    e.stopPropagation();
    setEditingHabit(habit.id);
    setEditName(habit.name);
  };

  const saveEdit = async (e: React.MouseEvent, id: string) => {
    e.stopPropagation();
    if (!editName.trim()) return;
    try {
      await updateDoc(doc(db, 'habits', id), { name: editName });
      setEditingHabit(null);
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `habits/${id}`);
    }
  };

  return (
    <div className="p-6 space-y-8 pb-32">
      <header className="flex items-start justify-between">
        <div className="space-y-1">
          <div className="flex items-center space-x-2">
            <div className="w-8 h-8 bg-emerald-700 rounded-lg flex items-center justify-center">
              <Sparkles size={16} className="text-white" fill="white" />
            </div>
            <span className="text-[10px] font-black uppercase tracking-[0.2em] text-emerald-800">Daily Tasks</span>
          </div>
          <h1 className="text-3xl font-extrabold text-gray-900 tracking-tight mt-2">Habit Tracker</h1>
          <p className="text-gray-400 font-bold text-xs uppercase tracking-widest italic">Work first, rest later</p>
        </div>
        <div className="bg-emerald-50 border border-emerald-100 p-2 px-4 rounded-2xl flex flex-col items-center">
          <Trophy size={18} className="text-emerald-700 mb-1" />
          <span className="text-lg font-black text-emerald-700 leading-none">{profile?.points || 0}</span>
          <span className="text-[8px] font-bold text-emerald-500 uppercase">XP Points</span>
        </div>
      </header>

      {/* Tasbeeh Section */}
      <section className="bg-emerald-900 rounded-3xl p-8 text-white text-center space-y-6 shadow-2xl relative overflow-hidden">
        <div className="absolute inset-0 opacity-5 pointer-events-none">
          <Star className="absolute top-10 left-10" />
          <Moon className="absolute bottom-10 right-10" />
        </div>
        <div className="space-y-2">
          <h2 className="text-emerald-100 font-bold text-xs uppercase tracking-widest">Prayer Counter</h2>
          <p className="text-6xl font-black tabular-nums">{tasbeeh}</p>
        </div>
        <button
          onClick={() => setTasbeeh(tasbeeh + 1)}
          className="w-32 h-32 bg-white/10 hover:bg-white/20 rounded-full mx-auto flex items-center justify-center border-4 border-white/20 transition-all active:scale-90"
        >
          <div className="w-24 h-24 bg-white/20 rounded-full flex items-center justify-center font-bold text-xl">Tap</div>
        </button>
        <button onClick={() => setTasbeeh(0)} className="text-[10px] uppercase font-bold text-emerald-300 opacity-60 hover:opacity-100">Reset Counter</button>
      </section>

      <FocusMode />

      {/* Habits Grid */}
      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-xl font-bold text-gray-800">Daily Habits</h2>
          <button 
            onClick={() => {
              addHabit('custom', 'New Habit');
            }}
            className="p-2 bg-emerald-50 text-emerald-700 rounded-lg hover:bg-emerald-100"
          >
            <Plus size={18} />
          </button>
        </div>
        <div className="grid grid-cols-1 gap-4">
          {habits.map((habit) => {
            const Icon = (ICON_MAP as any)[(HABIT_ICONS as any)[habit.type]] || Star;
            const today = new Date().toISOString().split('T')[0];
            const isCompletedToday = habit.lastCompleted === today;
            const streak = habit.streak || 0;

            return (
              <motion.div
                key={habit.id}
                layout
                whileTap={{ scale: 0.98 }}
                onClick={() => completeHabit(habit)}
                className={cn(
                  "group relative flex items-center justify-between p-5 rounded-3xl border-2 transition-all duration-300 cursor-pointer",
                  isCompletedToday 
                    ? "bg-emerald-50 border-emerald-200 text-emerald-900" 
                    : "bg-white border-gray-100 text-gray-800 hover:border-emerald-100 shadow-sm"
                )}
              >
                <div className="flex items-center space-x-4 flex-1">
                  <div className={cn(
                    "p-3 rounded-2xl transition-colors duration-500",
                    isCompletedToday ? "bg-emerald-200 shadow-inner" : "bg-gray-50"
                  )}>
                    <Icon size={24} className={cn(isCompletedToday ? "text-emerald-700" : "text-gray-400")} />
                  </div>
                  <div className="flex-1">
                    {editingHabit === habit.id ? (
                      <div className="flex items-center space-x-2" onClick={e => e.stopPropagation()}>
                        <input
                          autoFocus
                          value={editName}
                          onChange={e => setEditName(e.target.value)}
                          className="bg-white border text-sm font-bold p-2 rounded-lg w-full focus:ring-2 focus:ring-emerald-500"
                        />
                        <button onClick={e => saveEdit(e, habit.id)} className="p-2 text-emerald-600 bg-emerald-100 rounded-lg shadow-sm"><Check size={16} /></button>
                        <button onClick={e => { e.stopPropagation(); setEditingHabit(null); }} className="p-2 text-red-600 bg-red-50 rounded-lg"><X size={16} /></button>
                      </div>
                    ) : (
                      <>
                        <h3 className={cn("font-bold transition-all", isCompletedToday && "text-emerald-900")}>{habit.name}</h3>
                        <div className="flex items-center space-x-2 mt-0.5">
                          <div className={cn(
                            "flex items-center text-[10px] font-black uppercase tracking-widest px-2 py-0.5 rounded-full",
                            streak >= 30 ? "bg-purple-100 text-purple-700" : 
                            streak >= 7 ? "bg-amber-100 text-amber-700" : 
                            "text-emerald-600"
                          )}>
                            <Flame size={12} className={cn("mr-1", streak > 0 ? "fill-current" : "fill-none")} />
                            {streak} Days
                          </div>
                          {streak >= 7 && (
                            <div className="flex items-center text-[8px] font-black text-amber-600 uppercase">
                              <Award size={10} className="mr-1" />
                              Week Pro
                            </div>
                          )}
                          {streak >= 30 && (
                            <div className="flex items-center text-[8px] font-black text-purple-600 uppercase">
                              <Trophy size={10} className="mr-1" />
                              Master
                            </div>
                          )}
                        </div>
                      </>
                    )}
                  </div>
                </div>

                <div className="flex items-center space-x-2">
                  <div className="flex items-center space-x-1 pr-2">
                    <button 
                      onClick={(e) => startEditing(e, habit)}
                      className="p-2 text-gray-400 hover:text-emerald-600 hover:bg-emerald-50 rounded-xl transition-all active:scale-95"
                    >
                      <Edit2 size={16} />
                    </button>
                    <button 
                      onClick={(e) => deleteHabit(e, habit.id)}
                      className={cn(
                        "p-2 rounded-xl transition-all active:scale-95 flex items-center space-x-1",
                        deletingHabit === habit.id ? "bg-red-600 text-white" : "text-gray-400 hover:text-red-500 hover:bg-red-50"
                      )}
                    >
                      {deletingHabit === habit.id ? <span className="text-[8px] font-bold uppercase px-1">Confirm?</span> : <Trash2 size={16} />}
                    </button>
                  </div>

                  {isCompletedToday ? (
                    <motion.div 
                      initial={{ scale: 0 }}
                      animate={{ scale: 1 }}
                      className="bg-emerald-700 text-white p-2 rounded-full shadow-lg shadow-emerald-200"
                    >
                      <Trophy size={20} />
                    </motion.div>
                  ) : (
                    <div className="w-8 h-8 rounded-full border-2 border-gray-200 hover:border-emerald-200 transition-colors flex items-center justify-center">
                      <p className="text-[8px] font-bold text-gray-300 group-hover:text-emerald-400">+10</p>
                    </div>
                  )}
                </div>
              </motion.div>
            );
          })}
        </div>
      </section>

      {habits.length === 0 && (
        <div className="space-y-4">
          <button
            onClick={() => addHabit('namaz', '5 Daily Prayers')}
            className="w-full py-4 rounded-2xl border-2 border-dashed border-gray-200 text-gray-400 font-bold hover:border-emerald-200 hover:text-emerald-700 transition-all flex items-center justify-center space-x-2"
          >
            <Plus size={20} />
            <span>Track Prayers</span>
          </button>
          <button
            onClick={() => addHabit('water', 'Water Intake')}
            className="w-full py-4 rounded-2xl border-2 border-dashed border-gray-200 text-gray-400 font-bold hover:border-emerald-200 hover:text-emerald-700 transition-all flex items-center justify-center space-x-2"
          >
            <Plus size={20} />
            <span>Track Water</span>
          </button>
        </div>
      )}
    </div>
  );
}
