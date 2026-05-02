import { useState, useEffect } from 'react';
import { auth, db } from '../lib/firebase';
import { signOut } from 'firebase/auth';
import { doc, onSnapshot, updateDoc } from 'firebase/firestore';
import { motion } from 'motion/react';
import { User, LogOut, Settings, Bell, Shield, Languages, Globe, Info, Star, ZapOff, HelpCircle, Trophy, Phone } from 'lucide-react';
import { CITIES } from '../constants';
import { UserProfile } from '../types';
import { cn } from '../lib/utils';

export default function Profile() {
  const user = auth.currentUser;
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [isLoadShedding, setIsLoadShedding] = useState(() => localStorage.getItem('loadShedding') === 'true');

  useEffect(() => {
    if (!user) return;
    const unsubscribe = onSnapshot(doc(db, 'users', user.uid), (snap) => {
      if (snap.exists()) {
        setProfile({ uid: snap.id, ...snap.data() } as UserProfile);
      }
    });
    return () => unsubscribe();
  }, [user]);

  useEffect(() => {
    localStorage.setItem('loadShedding', isLoadShedding.toString());
    if (isLoadShedding) {
      document.documentElement.classList.add('dark-mode');
    } else {
      document.documentElement.classList.remove('dark-mode');
    }
  }, [isLoadShedding]);

  const getTier = (pts: number) => {
    if (pts > 2000) return { label: 'Gold Member', color: 'bg-amber-400' };
    if (pts > 1000) return { label: 'Silver Member', color: 'bg-gray-400' };
    return { label: 'Bronze Member', color: 'bg-orange-400' };
  };

  const tier = getTier(profile?.points || 0);

  const handleLogout = () => signOut(auth);

  const updateReminderTime = async () => {
    const mins = window.prompt("Enter reminder time in minutes before tasks:", profile?.reminderMinutes?.toString() || '15');
    if (mins !== null && user) {
      const parsed = parseInt(mins, 10);
      if (!isNaN(parsed) && parsed > 0) {
        await updateDoc(doc(db, 'users', user.uid), {
          reminderMinutes: parsed
        });
      }
    }
  };

  const updateWhatsApp = async () => {
    const num = window.prompt("Enter your WhatsApp number (e.g. 923001234567):", profile?.whatsappNumber || '');
    if (num !== null && user) {
      const cleanNum = num.replace(/\D/g, '');
      await updateDoc(doc(db, 'users', user.uid), {
        whatsappNumber: cleanNum
      });
    }
  };

  const sections = [
    { icon: Bell, label: 'Task Reminder Time', value: profile?.reminderMinutes ? `${profile.reminderMinutes} mins` : '15 mins', onClick: updateReminderTime },
    { icon: Globe, label: 'Default City', value: 'Gujranwala' },
    { icon: Phone, label: 'WhatsApp', value: profile?.whatsappNumber || 'Not set', onClick: updateWhatsApp },
    { icon: Languages, label: 'App Language', value: 'English' },
    { icon: Shield, label: 'Privacy & Data', value: '' },
    { icon: HelpCircle, label: 'Emergency Helpline', value: '1122' },
    { icon: Info, label: 'About App', value: 'v1.0.1' },
  ];

  return (
    <div className="p-6 space-y-8 pb-32">
      <header className="space-y-4 text-center py-6">
        {/* Profile Card */}
        <div className="bg-emerald-900 rounded-[3rem] p-8 text-white relative overflow-hidden shadow-2xl mb-8">
            <div className="absolute top-0 right-0 p-8 opacity-10">
                <Star size={100} />
            </div>
            <div className="relative z-10 space-y-4">
                <div className="w-20 h-20 bg-white/20 rounded-full mx-auto p-1 backdrop-blur-sm border-2 border-white/30">
                    {user?.photoURL ? (
                        <img src={user.photoURL} alt="" className="w-full h-full rounded-full object-cover" />
                    ) : (
                        <div className="w-full h-full rounded-full flex items-center justify-center text-white text-2xl font-bold uppercase">
                            {user?.displayName?.[0]}
                        </div>
                    )}
                </div>
                <div className="space-y-1">
                    <h1 className="text-xl font-black">{user?.displayName}</h1>
                    <div className="flex items-center justify-center space-x-2">
                        <span className={cn("px-3 py-1 rounded-full text-[10px] font-bold uppercase tracking-widest text-white", tier.color)}>
                          {tier.label}
                        </span>
                        <span className="bg-emerald-500 px-3 py-1 rounded-full text-[10px] font-bold uppercase tracking-widest flex items-center">
                            <Star size={10} className="mr-1 fill-white" />
                            {profile?.points || 0} Points
                        </span>
                    </div>
                </div>
            </div>
        </div>
      </header>

      <section className="bg-white rounded-3xl border border-gray-100 overflow-hidden shadow-sm">
        <button
          onClick={() => setIsLoadShedding(!isLoadShedding)}
          className="w-full flex items-center justify-between p-5 hover:bg-gray-50 transition-colors border-b border-gray-50"
        >
          <div className="flex items-center space-x-4">
            <div className={`p-2 rounded-xl ${isLoadShedding ? 'bg-amber-100 text-amber-600' : 'bg-emerald-50 text-emerald-700'}`}>
              <ZapOff size={20} />
            </div>
            <span className="font-bold text-gray-700">Dark Mode</span>
          </div>
          <div className={`w-10 h-6 rounded-full transition-colors relative ${isLoadShedding ? 'bg-emerald-600' : 'bg-gray-200'}`}>
             <div className={`absolute top-1 w-4 h-4 bg-white rounded-full transition-all ${isLoadShedding ? 'left-5' : 'left-1'}`} />
          </div>
        </button>
        {sections.map((item, idx) => (
          <button
            key={idx}
            onClick={item.onClick}
            className="w-full flex items-center justify-between p-5 hover:bg-gray-50 transition-colors border-b border-gray-50 last:border-0"
          >
            <div className="flex items-center space-x-4">
              <div className="p-2 bg-emerald-50 text-emerald-700 rounded-xl">
                <item.icon size={20} />
              </div>
              <span className="font-bold text-gray-700">{item.label}</span>
            </div>
            <span className="text-xs font-bold text-gray-400 bg-gray-100 px-3 py-1 rounded-full">{item.value}</span>
          </button>
        ))}
      </section>

      <div className="space-y-4">
        <div className="bg-emerald-50 p-6 rounded-3xl border border-emerald-100 text-center">
          <p className="text-emerald-900 font-bold text-sm leading-relaxed lowercase italic">
            "Consistent effort, great rewards. Complete your daily tasks with excellence."
          </p>
        </div>
        <button
          onClick={handleLogout}
          className="w-full flex items-center justify-center space-x-2 text-red-600 font-bold py-4 rounded-2xl bg-red-50 hover:bg-red-100 transition-colors"
        >
          <LogOut size={20} />
          <span>Logout</span>
        </button>
      </div>

      <p className="text-center text-[10px] text-gray-400 font-bold uppercase tracking-widest pb-4">
        Design & Developed for Punjab, Pakistan 🇵🇰
      </p>
    </div>
  );
}
