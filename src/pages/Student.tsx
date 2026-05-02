import { useState, useEffect } from 'react';
import React from 'react';
import { db, auth, handleFirestoreError, OperationType } from '../lib/firebase';
import { updateXP } from '../lib/points';
import { collection, query, where, onSnapshot, addDoc, updateDoc, doc, deleteDoc } from 'firebase/firestore';
import { motion, AnimatePresence } from 'motion/react';
import { GraduationCap, BookOpen, Clock, CheckCircle, Search, Plus, Calendar, Trash2, Share2, Award, Trophy } from 'lucide-react';
import { Task, UserProfile } from '../types';
import { cn } from '../lib/utils';

interface SyllabusItem {
  id?: string;
  subject: string;
  topic: string;
  completed: boolean;
}

export default function StudentMode() {
  const [tasks, setTasks] = useState<Task[]>([]);
  const [syllabus, setSyllabus] = useState<SyllabusItem[]>([]);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [showAdd, setShowAdd] = useState(false);
  const [showAddSyllabus, setShowAddSyllabus] = useState(false);
  const [title, setTitle] = useState('');
  const [subject, setSubject] = useState('');
  const [topic, setTopic] = useState('');

  useEffect(() => {
    if (!auth.currentUser) return;
    
    // Assignments
    const qTasks = query(
      collection(db, 'tasks'), 
      where('userId', '==', auth.currentUser.uid),
      where('category', '==', 'education')
    );
    const unsubscribeTasks = onSnapshot(qTasks, (snapshot) => {
      setTasks(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Task)));
    }, (error) => {
      handleFirestoreError(error, OperationType.LIST, 'tasks');
    });

    // Syllabus
    const qSyllabus = query(
      collection(db, 'syllabus'),
      where('userId', '==', auth.currentUser.uid)
    );
    const unsubscribeSyllabus = onSnapshot(qSyllabus, (snapshot) => {
      setSyllabus(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as SyllabusItem)));
    });

    // Listen to Profile for Points
    const profileRef = doc(db, 'users', auth.currentUser.uid);
    const unsubscribeProfile = onSnapshot(profileRef, (snap) => {
      if (snap.exists()) {
        setProfile({ uid: snap.id, ...snap.data() } as UserProfile);
      }
    });

    return () => {
      unsubscribeTasks();
      unsubscribeSyllabus();
      unsubscribeProfile();
    };
  }, []);

  const addAssignment = async () => {
    if (!title || !auth.currentUser) return;
    try {
      await addDoc(collection(db, 'tasks'), {
        title,
        category: 'education',
        priority: 'high',
        status: 'pending',
        userId: auth.currentUser.uid,
        createdAt: new Date().toISOString(),
      });
      setTitle('');
      setShowAdd(false);
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, 'tasks');
    }
  };

  const addSyllabusItem = async () => {
    if (!subject || !topic || !auth.currentUser) return;
    try {
      await addDoc(collection(db, 'syllabus'), {
        userId: auth.currentUser.uid,
        subject,
        topic,
        completed: false
      });
      setSubject('');
      setTopic('');
      setShowAddSyllabus(false);
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, 'syllabus');
    }
  };

  const toggleSyllabus = async (item: SyllabusItem) => {
    if (!item.id) return;
    try {
      const newStatus = !item.completed;
      await updateDoc(doc(db, 'syllabus', item.id), {
        completed: newStatus
      });
      
      if (newStatus) {
        await updateXP(10);
      } else {
        await updateXP(-10);
      }
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `syllabus/${item.id}`);
    }
  };

  const deleteSyllabus = async (e: React.MouseEvent, item: SyllabusItem) => {
    e.stopPropagation();
    try {
      if (item.completed) {
        await updateXP(-10);
      }
      await deleteDoc(doc(db, 'syllabus', item.id!));
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, `syllabus/${item.id}`);
    }
  };

  const deleteAssignment = async (e: React.MouseEvent, task: Task) => {
    e.stopPropagation();
    try {
      if (task.status === 'completed') {
        await updateXP(-5);
      }
      await deleteDoc(doc(db, 'tasks', task.id));
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, `tasks/${task.id}`);
    }
  };

  const shareSchedule = () => {
    const text = `Student Update from Daily Tasks App:\n\nActive Assignments: ${tasks.filter(t => t.status === 'pending').length}\nSyllabus Progress: ${syllabus.filter(s => s.completed).length}/${syllabus.length}\n\nKeep studying!`;
    window.open(`https://wa.me/?text=${encodeURIComponent(text)}`, '_blank');
  };

  return (
    <div className="p-6 space-y-8 pb-32">
      <header className="flex items-start justify-between">
        <div className="space-y-1">
          <div className="flex items-center space-x-2 text-blue-700">
            <GraduationCap size={20} />
            <span className="font-bold text-xs uppercase tracking-widest">Syllabus & Assignments</span>
          </div>
          <h1 className="text-3xl font-extrabold text-gray-900 tracking-tight">Student Hub</h1>
        </div>
        <div className="flex items-center space-x-2">
          <div className="bg-blue-50 border border-blue-100 p-2 px-4 rounded-2xl flex flex-col items-center">
            <Trophy size={18} className="text-blue-700 mb-1" />
            <span className="text-lg font-black text-blue-700 leading-none">{profile?.points || 0}</span>
            <span className="text-[8px] font-bold text-blue-500 uppercase">XP Points</span>
          </div>
          <button 
            onClick={shareSchedule}
            className="p-3 bg-blue-50 text-blue-700 rounded-2xl border border-blue-100 hover:bg-blue-100 transition-all self-start"
          >
            <Share2 size={20} />
          </button>
        </div>
      </header>

      <section className="grid grid-cols-2 gap-4">
        <div className="bg-blue-50 p-5 rounded-3xl border border-blue-100 shadow-sm">
          <BookOpen className="text-blue-600 mb-2" size={20} />
          <p className="text-[10px] font-bold text-blue-600 uppercase tracking-widest">Assignments</p>
          <p className="text-3xl font-black text-blue-900">{tasks.filter(t => t.status === 'pending').length}</p>
        </div>
        <div className="bg-emerald-50 p-5 rounded-3xl border border-emerald-100 shadow-sm">
          <Award className="text-emerald-600 mb-2" size={20} />
          <p className="text-[10px] font-bold text-emerald-600 uppercase tracking-widest">Progress</p>
          <p className="text-3xl font-black text-emerald-900">
            {syllabus.length > 0 ? Math.round((syllabus.filter(s => s.completed).length / syllabus.length) * 100) : 0}%
          </p>
        </div>
      </section>

      {/* Syllabus Tracker */}
      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-xl font-bold text-gray-800 flex items-center">
            <GraduationCap size={20} className="mr-2 text-blue-600" />
            Syllabus Tracker
          </h2>
          <button 
            onClick={() => setShowAddSyllabus(!showAddSyllabus)}
            className="p-2 bg-blue-50 text-blue-700 rounded-lg hover:bg-blue-100"
          >
            <Plus size={20} />
          </button>
        </div>

        <AnimatePresence>
          {showAddSyllabus && (
            <motion.div 
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: 'auto', opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              className="overflow-hidden"
            >
              <div className="bg-blue-50 p-5 rounded-3xl space-y-3 border border-blue-100 mb-4">
                <input 
                  type="text" 
                  placeholder="Subject (e.g. Maths, Physics)" 
                  className="w-full bg-white rounded-2xl p-4 border-none font-medium shadow-sm"
                  value={subject}
                  onChange={(e) => setSubject(e.target.value)}
                />
                <input 
                  type="text" 
                  placeholder="Topic (e.g. Calculus, Chapter 1)" 
                  className="w-full bg-white rounded-2xl p-4 border-none font-medium shadow-sm"
                  value={topic}
                  onChange={(e) => setTopic(e.target.value)}
                />
                <button 
                  onClick={addSyllabusItem}
                  className="w-full bg-blue-700 text-white font-bold py-4 rounded-2xl shadow-lg shadow-blue-200"
                >
                  Save
                </button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        <div className="space-y-3">
          {syllabus.map((item) => (
            <motion.div 
              layout
              key={item.id} 
              onClick={() => toggleSyllabus(item)}
              className={cn(
                "p-4 rounded-2xl flex items-center justify-between transition-all cursor-pointer border-2",
                item.completed ? "bg-emerald-50 border-emerald-100" : "bg-white border-gray-50 shadow-sm"
              )}
            >
              <div className="flex items-center space-x-3">
                <div className={cn("p-2 rounded-xl", item.completed ? "bg-emerald-200 text-emerald-700" : "bg-blue-50 text-blue-700")}>
                  <BookOpen size={18} />
                </div>
                <div>
                  <h3 className={cn("font-bold", item.completed ? "text-emerald-900" : "text-gray-800")}>{item.subject}</h3>
                  <p className="text-xs text-gray-500 font-medium">{item.topic}</p>
                </div>
              </div>
              <div className="flex items-center space-x-2">
                <button 
                  onClick={(e) => deleteSyllabus(e, item)}
                  className="p-2 text-gray-400 hover:text-red-500 hover:bg-red-50 rounded-lg transition-all"
                >
                  <Trash2 size={16} />
                </button>
                <div className={cn(
                  "w-6 h-6 rounded-lg border-2 flex items-center justify-center transition-all",
                  item.completed ? "bg-emerald-600 border-emerald-600 text-white" : "border-gray-200"
                )}>
                  {item.completed && <CheckCircle size={14} />}
                </div>
              </div>
            </motion.div>
          ))}
        </div>
      </section>

      {/* Study List */}
      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-xl font-bold text-gray-800 flex items-center">
            <Clock size={20} className="mr-2 text-blue-600" />
            Study Assignments
          </h2>
          <button 
            onClick={() => setShowAdd(!showAdd)}
            className="p-2 bg-blue-700 text-white rounded-lg shadow-lg"
          >
            <Plus size={20} />
          </button>
        </div>

        {showAdd && (
          <div className="bg-blue-50 p-5 rounded-3xl space-y-3 border border-blue-100">
            <input 
              type="text" 
              placeholder="Enter assignment or subject" 
              className="w-full bg-white rounded-2xl p-4 border-none font-medium shadow-sm"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
            />
            <button 
              onClick={addAssignment}
              className="w-full bg-blue-700 text-white font-bold py-4 rounded-2xl shadow-lg"
            >
              Add
            </button>
          </div>
        )}

        <div className="space-y-3">
          {tasks.map((task) => (
            <motion.div 
              layout
              key={task.id} 
              className="bg-white border border-gray-100 p-4 rounded-3xl flex items-center justify-between shadow-sm hover:border-blue-100"
            >
              <div className="flex items-center space-x-3 text-left">
                <div className="bg-blue-50 p-3 rounded-2xl text-blue-700">
                  <GraduationCap size={20} />
                </div>
                <div>
                  <h3 className="font-bold text-gray-800 leading-none mb-1">{task.title}</h3>
                  <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest">Homework / Assignment</p>
                </div>
              </div>
              <div className="flex items-center space-x-2">
                <button 
                  onClick={(e) => deleteAssignment(e, task)}
                  className="p-2 text-gray-400 hover:text-red-500 hover:bg-red-50 rounded-lg transition-all"
                >
                  <Trash2 size={16} />
                </button>
                <button onClick={async (e) => {
                  e.stopPropagation();
                  const newStatus = task.status === 'completed' ? 'pending' : 'completed';
                  try {
                    await updateDoc(doc(db, 'tasks', task.id), { status: newStatus });
                    if (newStatus === 'completed') await updateXP(5);
                    else await updateXP(-5);
                  } catch (e) { console.error(e); }
                }}>
                  <CheckCircle 
                    className={task.status === 'completed' ? "text-emerald-500" : "text-gray-200"} 
                    size={24} 
                  />
                </button>
              </div>
            </motion.div>
          ))}
          {tasks.length === 0 && (
            <div className="text-center py-8 text-gray-400 italic font-medium">No assignments. Enjoy the peace! 🕊️</div>
          )}
        </div>
      </section>

      <div className="bg-amber-50 p-6 rounded-[2rem] border border-amber-100 space-y-4">
        <div className="flex items-center space-x-2 text-amber-700">
          <Calendar size={18} />
          <h4 className="font-bold uppercase tracking-widest text-xs">Exam Notification</h4>
        </div>
        <p className="text-xs text-amber-900 font-bold leading-relaxed">
          Board exams are coming soon. Complete your syllabus and earn points!
        </p>
      </div>
    </div>
  );
}

