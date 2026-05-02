import { useState, useEffect } from 'react';
import { collection, query, where, onSnapshot, doc, deleteDoc } from 'firebase/firestore';
import { db, auth, handleFirestoreError, OperationType } from '../lib/firebase';
import { Task } from '../types';
import { MapPin, Trash2, Navigation, BellRing } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { cn } from '../lib/utils';

export default function LocationRemindersList() {
  const [tasks, setTasks] = useState<Task[]>([]);
  const [isOpen, setIsOpen] = useState(false);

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

  const deleteTask = async (id: string) => {
    try {
      await deleteDoc(doc(db, 'tasks', id));
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, `tasks/${id}`);
    }
  };

  if (tasks.length === 0) return null;

  return (
    <div className="space-y-4">
      <button 
        onClick={() => setIsOpen(!isOpen)}
        className="w-full flex items-center justify-between p-4 bg-blue-50 border border-blue-100 rounded-3xl text-blue-700 hover:bg-blue-100 transition-all"
      >
        <div className="flex items-center space-x-3">
          <div className="bg-blue-600 text-white p-2 rounded-xl">
            <BellRing size={16} />
          </div>
          <span className="font-bold text-sm">Location Reminders ({tasks.length})</span>
        </div>
        <Navigation size={16} className={cn("transition-transform", isOpen && "rotate-90")} />
      </button>

      <AnimatePresence>
        {isOpen && (
          <motion.div 
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            className="overflow-hidden"
          >
            <div className="space-y-2 pt-2">
              {tasks.map(task => (
                <div key={task.id} className="bg-white border border-gray-100 p-4 rounded-2xl flex items-center justify-between group shadow-sm">
                  <div className="flex items-center space-x-3">
                    <div className="bg-blue-50 text-blue-600 p-2 rounded-lg">
                      <MapPin size={16} />
                    </div>
                    <div>
                      <h4 className="font-bold text-sm text-gray-900">{task.title}</h4>
                      <p className="text-[10px] font-bold text-blue-500 uppercase tracking-widest">{task.location?.name}</p>
                    </div>
                  </div>
                  <button 
                    onClick={() => deleteTask(task.id)}
                    className="p-2 text-gray-300 hover:text-red-500 hover:bg-red-50 rounded-lg transition-all"
                  >
                    <Trash2 size={16} />
                  </button>
                </div>
              ))}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
