import { updateDoc, doc, deleteDoc, query, collection, where, getDocs } from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../lib/firebase';
import { updateXP } from '../lib/points';
import { Task } from '../types';
import { motion } from 'motion/react';
import { CheckCircle2, Circle, MoreVertical, Clock, Tag, Trash2, MapPin, Share2, User, RefreshCw } from 'lucide-react';
import { cn, formatTime } from '../lib/utils';
import { useState, useEffect } from 'react';

export default function TaskCard({ task }: { task: Task }) {
  const [showActions, setShowActions] = useState(false);
  const [assignedUser, setAssignedUser] = useState<any>(null);
  const path = `tasks/${task.id}`;

  useEffect(() => {
    if (task.assignedTo) {
      const fetchAssignedUser = async () => {
        const userQ = query(collection(db, 'users'), where('uid', '==', task.assignedTo));
        const userSnap = await getDocs(userQ);
        if (!userSnap.empty) {
          setAssignedUser(userSnap.docs[0].data());
        }
      };
      fetchAssignedUser();
    }
  }, [task.assignedTo]);

  const shareToWhatsApp = () => {
    const text = `*Daily Task Reminder*%0A%0A*Task:* ${task.title}%0A*Category:* ${task.category}%0A*Priority:* ${task.priority.toUpperCase()}${task.dueDate ? `%0A*Due:* ${formatTime(new Date(task.dueDate))}` : ''}${task.location ? `%0A*Location:* ${task.location.name}` : ''}%0A%0A_Your Daily Tasks App_`;
    window.open(`https://wa.me/?text=${text}`, '_blank');
  };

  const toggleComplete = async () => {
    try {
      const taskRef = doc(db, 'tasks', task.id);
      
      if (task.status === 'pending' && task.recurrence && task.recurrence !== 'none') {
        // Recurring task: instead of completing, move to next date
        const currentDueDate = task.dueDate ? new Date(task.dueDate) : new Date();
        const nextDate = new Date(currentDueDate);
        
        if (task.recurrence === 'daily') nextDate.setDate(nextDate.getDate() + 1);
        if (task.recurrence === 'weekly') nextDate.setDate(nextDate.getDate() + 7);
        if (task.recurrence === 'monthly') nextDate.setMonth(nextDate.getMonth() + 1);

        await updateDoc(taskRef, {
          dueDate: nextDate.toISOString(),
          status: 'pending' // Stay pending
        });
      } else {
        const newStatus = task.status === 'completed' ? 'pending' : 'completed';
        await updateDoc(taskRef, {
          status: newStatus,
        });

        // Award points for completing task
        if (newStatus === 'completed') {
          await updateXP(5);
        } else {
          await updateXP(-5); // Penalize for undoing
        }
      }
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, path);
    }
  };

  const deleteTask = async () => {
    try {
      const taskRef = doc(db, 'tasks', task.id);
      if (task.status === 'completed') {
        // Remove points if deleted after completion to prevent farming
        await updateXP(-5);
      }
      await deleteDoc(taskRef);
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, path);
    }
  };

  const priorityColors = {
    low: 'bg-blue-100 text-blue-600',
    medium: 'bg-amber-100 text-amber-600',
    high: 'bg-red-100 text-red-600',
  };

  return (
    <motion.div
      layout
      className={cn(
        "group relative bg-white border border-gray-100 rounded-2xl p-4 shadow-sm hover:shadow-md transition-all duration-300",
        task.status === 'completed' && "opacity-75 grayscale-[0.5]"
      )}
    >
      <div className="flex items-start justify-between">
        <div className="flex items-start space-x-3 w-full">
          <button onClick={toggleComplete} className="mt-1 transition-transform active:scale-125">
            {task.status === 'completed' ? (
              <CheckCircle2 className="text-emerald-500 fill-emerald-50" size={24} />
            ) : (
              <Circle className="text-gray-300" size={24} />
            )}
          </button>
          <div className="space-y-1 flex-1">
            <h3 className={cn(
              "font-bold text-gray-800 leading-tight",
              task.status === 'completed' && "line-through text-gray-400"
            )}>
              {task.title}
            </h3>
            {task.description && (
              <p className="text-xs text-gray-500 line-clamp-2">{task.description}</p>
            )}
            <div className="flex flex-wrap gap-2 mt-2">
              <span className={cn("text-[10px] font-bold px-2 py-0.5 rounded-full uppercase tracking-wider", priorityColors[task.priority])}>
                {task.priority}
              </span>
              <span className="flex items-center text-[10px] font-bold text-gray-400 uppercase tracking-wider bg-gray-50 px-2 py-0.5 rounded-full">
                <Tag size={10} className="mr-1" />
                {task.category}
              </span>
              {task.recurrence && task.recurrence !== 'none' && (
                <span className="flex items-center text-[10px] font-bold text-amber-600 uppercase tracking-wider bg-amber-50 px-2 py-0.5 rounded-full">
                  <RefreshCw size={10} className="mr-1" />
                  {task.recurrence}
                </span>
              )}
              {task.dueDate && (
                <span className="flex items-center text-[10px] font-bold text-emerald-600 uppercase tracking-wider bg-emerald-50 px-2 py-0.5 rounded-full">
                  <Clock size={10} className="mr-1" />
                  {formatTime(new Date(task.dueDate))}
                </span>
              )}
              {task.location && (
                <span className="flex items-center text-[10px] font-bold text-blue-600 uppercase tracking-wider bg-blue-50 px-2 py-0.5 rounded-full">
                  <MapPin size={10} className="mr-1" />
                  {task.location.name}
                </span>
              )}
              {assignedUser && (
                <span className="flex items-center text-[10px] font-bold text-purple-600 uppercase tracking-wider bg-purple-50 px-2 py-0.5 rounded-full">
                  <User size={10} className="mr-1" />
                  Assigned: {assignedUser.displayName?.split(' ')[0]}
                </span>
              )}
            </div>
          </div>
        </div>
        
        <button onClick={() => setShowActions(!showActions)} className="p-1 hover:bg-gray-50 rounded-lg text-gray-400">
          <MoreVertical size={18} />
        </button>
      </div>

      {showActions && (
        <div className="absolute right-4 top-12 bg-white border border-gray-100 shadow-xl rounded-xl p-2 z-10 animate-in zoom-in-95 duration-200 min-w-[160px]">
          <button
            onClick={shareToWhatsApp}
            className="flex items-center space-x-2 w-full px-4 py-2 text-sm text-emerald-600 hover:bg-emerald-50 rounded-lg transition-colors font-medium mb-1"
          >
            <Share2 size={14} />
            <span>WhatsApp Share</span>
          </button>
          <button
            onClick={deleteTask}
            className="flex items-center space-x-2 w-full px-4 py-2 text-sm text-red-600 hover:bg-red-50 rounded-lg transition-colors font-medium"
          >
            <Trash2 size={14} />
            <span>Delete</span>
          </button>
        </div>
      )}
    </motion.div>
  );
}
