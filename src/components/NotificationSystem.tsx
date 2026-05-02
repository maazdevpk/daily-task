import { useEffect, useRef, useState } from 'react';
import { db, auth } from '../lib/firebase';
import { collection, query, where, onSnapshot, doc, or } from 'firebase/firestore';

export default function NotificationSystem() {
  const notifiedTasks = useRef(new Set<string>());
  const [tasks, setTasks] = useState<any[]>([]);
  const [reminderMins, setReminderMins] = useState(15);

  useEffect(() => {
    if (!auth.currentUser) return;
    
    if ('Notification' in window && Notification.permission === 'default') {
      Notification.requestPermission();
    }

    const uid = auth.currentUser.uid;
    const unsubProfile = onSnapshot(doc(db, 'users', uid), (snap) => {
       const data = snap.data();
       if (data?.reminderMinutes) {
         setReminderMins(data.reminderMinutes);
       }
    });

    const q = query(
      collection(db, 'tasks'),
      or(
        where('userId', '==', uid),
        where('viewers', 'array-contains', uid)
      )
    );

    const unsubTasks = onSnapshot(q, (snapshot) => {
      const activeTasks = snapshot.docs
        .map(d => ({ id: d.id, ...d.data() }))
        .filter((t: any) => t.status === 'pending' && !!t.dueDate);
      setTasks(activeTasks);
    });

    return () => {
      unsubProfile();
      unsubTasks();
    };
  }, []);

  useEffect(() => {
    const timer = setInterval(() => {
      const now = new Date().getTime();
      tasks.forEach(task => {
        const due = new Date(task.dueDate).getTime();
        const diffMins = (due - now) / (1000 * 60);

        if (diffMins > 0 && diffMins <= reminderMins) {
          if (!notifiedTasks.current.has(task.id)) {
            notifiedTasks.current.add(task.id);
            if ('Notification' in window && Notification.permission === 'granted') {
              new Notification('Task Reminder', {
                body: `Upcoming task "${task.title}" is due in ${Math.round(diffMins)} minutes!`,
              });
            }
          }
        }
      });
    }, 60000); // Check every minute

    return () => clearInterval(timer);
  }, [tasks, reminderMins]);

  return null;
}
