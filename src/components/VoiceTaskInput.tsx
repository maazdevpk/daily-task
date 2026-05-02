import { useState, useEffect, useRef } from 'react';
import { Mic, MicOff, Send, Loader2, Sparkles, Calendar, Clock } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { ai, MODELS } from '../lib/gemini';
import { db, auth, handleFirestoreError, OperationType } from '../lib/firebase';
import { collection, addDoc, query, where, onSnapshot, getDocs } from 'firebase/firestore';
import { Type } from '@google/genai';
import { cn } from '../lib/utils';
import LocationPicker from './LocationPicker';

interface Props {
  onTaskAdded?: () => void;
}

export default function VoiceTaskInput({ onTaskAdded }: Props) {
  const [isRecording, setIsRecording] = useState(false);
  const [transcript, setTranscript] = useState('');
  const [isProcessing, setIsProcessing] = useState(false);
  const [location, setLocation] = useState<any>(null);
  const [selectedDate, setSelectedDate] = useState<string>('');
  const [selectedTime, setSelectedTime] = useState<string>('');
  const [groups, setGroups] = useState<any[]>([]);
  const [selectedGroupId, setSelectedGroupId] = useState<string>('');
  const [groupMembers, setGroupMembers] = useState<any[]>([]);
  const [selectedMemberId, setSelectedMemberId] = useState<string>('');
  const [isLoadingMembers, setIsLoadingMembers] = useState(false);
  const recognitionRef = useRef<any>(null);

  useEffect(() => {
    if (!selectedGroupId) {
      setGroupMembers([]);
      setSelectedMemberId('');
      return;
    }

    const fetchMembers = async () => {
      setIsLoadingMembers(true);
      const group = groups.find(g => g.id === selectedGroupId);
      if (group && group.members) {
        const memberData = [];
        for (const uid of group.members) {
          const userSnap = await getDocs(query(collection(db, 'users'), where('uid', '==', uid)));
          if (!userSnap.empty) {
            memberData.push(userSnap.docs[0].data());
          }
        }
        setGroupMembers(memberData);
      }
      setIsLoadingMembers(false);
    };

    fetchMembers();
  }, [selectedGroupId, groups]);

  useEffect(() => {
    if (!auth.currentUser) return;
    const q = query(
      collection(db, 'groups'),
      where('members', 'array-contains', auth.currentUser.uid)
    );
    const unsubscribe = onSnapshot(q, (snapshot) => {
      setGroups(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })));
    });
    return () => unsubscribe();
  }, []);

  const startRecording = () => {
    const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SpeechRecognition) {
      alert("Your browser does not support voice recognition. Please use Chrome.");
      return;
    }

    recognitionRef.current = new SpeechRecognition();
    recognitionRef.current.continuous = true;
    recognitionRef.current.interimResults = true;
    recognitionRef.current.lang = 'en-US'; // We'll handle mixed Urdu/English via Gemini

    recognitionRef.current.onresult = (event: any) => {
      let currentTranscript = '';
      for (let i = event.resultIndex; i < event.results.length; ++i) {
        currentTranscript += event.results[i][0].transcript;
      }
      setTranscript(currentTranscript);
    };

    recognitionRef.current.start();
    setIsRecording(true);
  };

  const stopRecording = () => {
    if (recognitionRef.current) {
      recognitionRef.current.stop();
    }
    setIsRecording(false);
  };

  const processWithAI = async () => {
    if (!transcript.trim()) return;
    setIsProcessing(true);

    try {
      const response = await ai.models.generateContent({
        model: MODELS.text,
        contents: `Convert this clinical/casual voice note into a LIST of multiple tasks: "${transcript}". 
        Split them clearly. For each task, identify category, priority, due date (YYYY-MM-DD HH:mm), and recurrence (daily, weekly, monthly, or none). 
        Note: If I say "Every day at 8 I want to exercise", that's recurring.
        If I say "Buy milk, yogurt and eggs from market", those are separate shopping items.
        Always return task titles and descriptions in English.`,
        config: {
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                title: { type: Type.STRING },
                description: { type: Type.STRING },
                category: { type: Type.STRING },
                priority: { type: Type.STRING },
                dueDate: { type: Type.STRING },
                recurrence: { type: Type.STRING, enum: ["daily", "weekly", "monthly", "none"] },
              },
              required: ["title", "category", "priority"]
            }
          }
        }
      });

      const tasksToAdd = JSON.parse(response.text || '[]');
      
      if (Array.isArray(tasksToAdd) && auth.currentUser) {
        const batch = tasksToAdd.map(t => {
          const uid = auth.currentUser!.uid;
          
          let finalDueDate = t.dueDate;
          if (selectedDate) {
            try {
              const dateObj = new Date(`${selectedDate}T${selectedTime || '12:00'}`);
              finalDueDate = dateObj.toISOString();
            } catch (e) {
               console.warn("Date override failed", e);
            }
          }

          const taskData: any = {
            ...t,
            dueDate: finalDueDate,
            userId: uid,
            status: 'pending',
            isVoice: true,
            createdAt: new Date().toISOString(),
            viewers: [uid], // Default viewer is creator
          };
          
          // Add location if set
          if (location) {
            taskData.location = location;
          }

          // Add group if selected
          if (selectedGroupId) {
            taskData.groupId = selectedGroupId;
            if (selectedMemberId) {
              taskData.assignedTo = selectedMemberId;
              taskData.viewers = Array.from(new Set([uid, selectedMemberId]));
            } else {
              const group = groups.find(g => g.id === selectedGroupId);
              if (group) {
                taskData.viewers = Array.from(new Set([...group.members, uid]));
              }
            }
          }

          if (taskData.priority) taskData.priority = taskData.priority.toLowerCase();
          return addDoc(collection(db, 'tasks'), taskData);
        });

        await Promise.all(batch);
        setTranscript('');
        setLocation(null);
        setSelectedDate('');
        setSelectedTime('');
        onTaskAdded?.();
      }
    } catch (err) {
      console.error(err);
    } finally {
      setIsProcessing(false);
    }
  };

  return (
    <div className="bg-white rounded-3xl p-4 border-2 border-emerald-100 shadow-sm space-y-4">
      <div className="flex items-center space-x-3">
        <div className="relative flex-1">
          <textarea
            value={transcript}
            onChange={(e) => setTranscript(e.target.value)}
            placeholder="Say or write something... (e.g. Buy groceries)"
            className="w-full bg-emerald-50/30 border-none rounded-2xl p-4 pr-12 focus:ring-2 focus:ring-emerald-500/20 min-h-[100px] resize-none font-medium placeholder:text-gray-400"
          />
          <button
            onClick={isRecording ? stopRecording : startRecording}
            className={cn(
              "absolute right-3 bottom-3 p-3 rounded-full transition-all duration-300",
              isRecording ? "bg-red-500 text-white animate-pulse" : "bg-emerald-700 text-white hover:bg-emerald-800"
            )}
          >
            {isRecording ? <MicOff size={20} /> : <Mic size={20} />}
          </button>
        </div>
      </div>

      <div className="space-y-3 p-4 bg-emerald-50/50 rounded-2xl border border-emerald-100">
        <div className="flex items-center space-x-2 text-emerald-800">
          <Calendar size={18} />
          <span className="font-bold text-sm">Schedule Date & Time (Optional)</span>
        </div>
        <div className="flex space-x-2">
          <input 
            type="date"
            value={selectedDate}
            onChange={(e) => setSelectedDate(e.target.value)}
            className="flex-1 bg-white border-emerald-200 rounded-xl p-3 focus:ring-2 focus:ring-emerald-500/20 font-medium text-xs border text-gray-700"
          />
          <input 
            type="time"
            value={selectedTime}
            onChange={(e) => setSelectedTime(e.target.value)}
            className="flex-1 bg-white border-emerald-200 rounded-xl p-3 focus:ring-2 focus:ring-emerald-500/20 font-medium text-xs border text-gray-700"
          />
        </div>
      </div>

      <LocationPicker onLocationSet={setLocation} />

      {groups.length > 0 && (
        <div className="px-1 space-y-4">
          <div className="space-y-2">
            <p className="text-[10px] text-gray-400 font-bold uppercase tracking-widest px-1">Assign to a Family Group?</p>
            <div className="flex space-x-2 overflow-x-auto pb-2 scrollbar-none">
              <button
                onClick={() => setSelectedGroupId('')}
                className={cn(
                  "px-4 py-2 rounded-xl text-xs font-bold whitespace-nowrap transition-all border",
                  !selectedGroupId ? "bg-emerald-700 text-white border-emerald-700" : "bg-white text-gray-500 border-gray-100"
                )}
              >
                Just for me
              </button>
              {groups.map(group => (
                <button
                  key={group.id}
                  onClick={() => setSelectedGroupId(group.id)}
                  className={cn(
                    "px-4 py-2 rounded-xl text-xs font-bold whitespace-nowrap transition-all border",
                    selectedGroupId === group.id ? "bg-emerald-700 text-white border-emerald-700" : "bg-white text-gray-500 border-gray-100"
                  )}
                >
                  {group.name}
                </button>
              ))}
            </div>
          </div>

          {selectedGroupId && groupMembers.length > 0 && (
            <motion.div 
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: 'auto', opacity: 1 }}
              className="space-y-2"
            >
              <p className="text-[10px] text-gray-400 font-bold uppercase tracking-widest px-1">Who should it be assigned to?</p>
              <div className="flex space-x-2 overflow-x-auto pb-2 scrollbar-none">
                <button
                  onClick={() => setSelectedMemberId('')}
                  className={cn(
                    "px-4 py-2 rounded-xl text-xs font-bold whitespace-nowrap transition-all border",
                    !selectedMemberId ? "bg-emerald-100 text-emerald-800 border-emerald-200" : "bg-white text-gray-500 border-gray-100"
                  )}
                >
                  Everyone (Group)
                </button>
                {groupMembers.map(member => (
                  <button
                    key={member.uid}
                    onClick={() => setSelectedMemberId(member.uid)}
                    className={cn(
                      "px-4 py-2 rounded-xl text-xs font-bold whitespace-nowrap transition-all border flex items-center space-x-2",
                      selectedMemberId === member.uid ? "bg-emerald-100 text-emerald-800 border-emerald-200" : "bg-white text-gray-500 border-gray-100"
                    )}
                  >
                    <img src={member.photoURL} alt="" className="w-4 h-4 rounded-full" referrerPolicy="no-referrer" />
                    <span>{member.displayName?.split(' ')[0]}</span>
                  </button>
                ))}
              </div>
            </motion.div>
          )}
          
          {isLoadingMembers && (
            <div className="flex items-center space-x-2 px-1">
              <Loader2 size={12} className="animate-spin text-emerald-500" />
              <span className="text-[10px] font-bold text-emerald-500 uppercase">Looking for members...</span>
            </div>
          )}
        </div>
      )}

      <div className="flex justify-between items-center px-1">
        <p className="text-[10px] text-gray-400 font-bold uppercase tracking-widest flex items-center">
          <Sparkles size={12} className="mr-1 text-emerald-500" />
          AI Powered Processing
        </p>
        <button
          onClick={processWithAI}
          disabled={!transcript.trim() || isProcessing}
          className="flex items-center space-x-2 bg-emerald-700 text-white px-6 py-2 rounded-xl font-bold disabled:opacity-50 transition-all hover:bg-emerald-800 active:scale-95"
        >
          {isProcessing ? <Loader2 size={18} className="animate-spin" /> : <Send size={18} />}
          <span>Add Task</span>
        </button>
      </div>

      <AnimatePresence>
        {isRecording && (
          <motion.div
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.9 }}
            className="flex justify-center items-center space-x-1"
          >
            {[1, 2, 3, 4, 5].map((i) => (
              <motion.div
                key={i}
                animate={{ height: [8, 16, 8] }}
                transition={{ repeat: Infinity, duration: 0.5, delay: i * 0.1 }}
                className="w-1 bg-red-500 rounded-full"
              />
            ))}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
