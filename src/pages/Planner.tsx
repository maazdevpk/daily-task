import { useState, useRef } from 'react';
import { motion } from 'motion/react';
import { Sparkles, Brain, Clock, AlertCircle, Calendar, RefreshCw, Mic, MicOff } from 'lucide-react';
import { ai, MODELS } from '../lib/gemini';
import { Type } from '@google/genai';
import { db, auth } from '../lib/firebase';
import { collection, addDoc } from 'firebase/firestore';

import { cn } from '../lib/utils';

export default function Planner() {
  const [isProcessing, setIsProcessing] = useState(false);
  const [isListening, setIsListening] = useState(false);
  const [userInput, setUserInput] = useState('');
  const [plan, setPlan] = useState<any[]>([]);
  const recognitionRef = useRef<any>(null);

  const toggleListening = () => {
    if (isListening) {
      recognitionRef.current?.stop();
      setIsListening(false);
      return;
    }

    // @ts-ignore
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognition) {
      alert("Your browser does not support voice recognition.");
      return;
    }

    const recognition = new SpeechRecognition();
    recognition.lang = 'en-US'; 
    recognition.continuous = true;
    recognition.interimResults = true;

    recognition.onstart = () => setIsListening(true);
    recognition.onend = () => setIsListening(false);
    
    recognition.onresult = (event: any) => {
      let interimTranscript = '';
      for (let i = event.resultIndex; i < event.results.length; ++i) {
        if (event.results[i].isFinal) {
          setUserInput(prev => prev + ' ' + event.results[i][0].transcript);
        }
      }
    };

    recognition.start();
    recognitionRef.current = recognition;
  };

  const recurringTasks = [
    { day: "Weekly", task: "Itwar Bazaar (Shopping)" },
    { day: "Monthly", task: "Bijli ka Bill" },
    { day: "Daily", task: "Quran Tilawat" },
  ];

  const generatePlan = async () => {
    if (!userInput.trim()) return;
    setIsProcessing(true);

    try {
      const response = await ai.models.generateContent({
        model: MODELS.text,
        contents: `I am a user in Pakistan. Here is my day's description: "${userInput}". 
        Current time: ${new Date().toLocaleTimeString()}.
        Create a smart time-blocked schedule.
        Include 'conflict' boolean if tasks overlap.
        Include 'recurrence' string ("daily", "weekly", "monthly", "none") if user implies it's a routine.
        Consider local context (prayer times breaks - Dhuhr, Asr, Maghrib, Isha, typical bazaar hours, traffic in Gujranwala/Lahore).
        Use English for activity names and descriptions.`,
        config: {
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                time: { type: Type.STRING },
                activity: { type: Type.STRING },
                type: { type: Type.STRING, enum: ["meeting", "errand", "break", "religion", "meal", "work"] },
                description: { type: Type.STRING },
                trafficWarning: { type: Type.STRING },
                conflict: { type: Type.BOOLEAN },
                duration: { type: Type.STRING },
                recurrence: { type: Type.STRING, enum: ["daily", "weekly", "monthly", "none"] }
              },
              required: ["time", "activity", "type"]
            }
          }
        }
      });

      const result = JSON.parse(response.text || '[]');
      setPlan(result);
    } catch (err) {
      console.error(err);
    } finally {
      setIsProcessing(false);
    }
  };

  const saveToTasks = async () => {
    if (!plan.length || !auth.currentUser) return;
    setIsProcessing(true);
    try {
      const today = new Date().toISOString().split('T')[0];
      const batch = plan.map(item => {
        // Try to parse '09:00 AM' or '14:30' into a full date string
        let isoDueDate = item.time;
        try {
          const [time, modifier] = item.time.split(' ');
          let [hours, minutes] = time.split(':');
          if (modifier === 'PM' && hours !== '12') hours = String(Number(hours) + 12);
          if (modifier === 'AM' && hours === '12') hours = '00';
          isoDueDate = `${today}T${hours.padStart(2, '0')}:${minutes.padStart(2, '0')}:00Z`;
        } catch (e) {
          console.warn("Could not parse time strictly:", item.time);
        }

        return {
          userId: auth.currentUser!.uid,
          title: item.activity,
          description: item.description || '',
          category: item.type,
          status: 'pending',
          priority: 'medium',
          isVoice: false,
          createdAt: new Date().toISOString(),
          dueDate: isoDueDate,
          recurrence: item.recurrence || 'none',
          viewers: [auth.currentUser!.uid]
        };
      });

      for (const task of batch) {
        await addDoc(collection(db, 'tasks'), task);
      }
      
      setPlan([]);
      setUserInput('');
      // Using a temporary success state instead of alert
      setSuccessMessage("Schedule saved to your tasks!");
      setTimeout(() => setSuccessMessage(''), 3000);
    } catch (error) {
      console.error("Failed to save schedule:", error);
    } finally {
      setIsProcessing(false);
    }
  };

  const [successMessage, setSuccessMessage] = useState('');

  return (
    <div className="p-6 space-y-8 pb-32">
      <header className="space-y-1">
        <div className="flex items-center space-x-2 text-emerald-700">
          <Brain size={20} />
          <span className="font-bold text-xs uppercase tracking-widest">AI Smart Planner</span>
        </div>
        <h1 className="text-3xl font-extrabold text-gray-900 tracking-tight">Today's Schedule</h1>
      </header>

      <section className="bg-emerald-50 rounded-3xl p-6 border-2 border-emerald-100 space-y-4">
        <div className="flex items-center justify-between">
          <p className="text-emerald-900 font-bold text-sm">Tell us about your day:</p>
          <button 
            onClick={toggleListening}
            className={cn(
              "p-3 rounded-full transition-all duration-300",
              isListening ? "bg-red-100 text-red-600 animate-pulse" : "bg-white text-emerald-600 shadow-sm"
            )}
          >
            {isListening ? <MicOff size={18} /> : <Mic size={18} />}
          </button>
        </div>
        <textarea
          value={userInput}
          onChange={(e) => setUserInput(e.target.value)}
          placeholder="I have office in the morning, then grocery shopping, and meeting a friend in the evening..."
          className="w-full bg-white/50 border-none rounded-2xl p-4 focus:ring-2 focus:ring-emerald-500/20 min-h-[120px] resize-none font-medium placeholder:text-emerald-300/60"
        />
        <button
          onClick={generatePlan}
          disabled={isProcessing || !userInput}
          className="w-full bg-emerald-700 text-white font-bold py-4 rounded-2xl flex items-center justify-center space-x-2 disabled:opacity-50 transition-all hover:bg-emerald-800"
        >
          {isProcessing ? (
            <Sparkles className="animate-spin" size={20} />
          ) : (
            <Sparkles size={20} />
          )}
          <span>Create Plan (AI)</span>
        </button>
      </section>

      <section className="space-y-4">
        <h2 className="text-lg font-bold text-gray-800 flex items-center">
          <RefreshCw size={18} className="mr-2 text-emerald-600" />
          Recurring Tasks
        </h2>
        <div className="flex space-x-3 overflow-x-auto pb-2 scrollbar-none">
          {recurringTasks.map((rt, idx) => (
            <div key={idx} className="flex-shrink-0 bg-white border border-gray-100 p-4 rounded-2xl w-40 space-y-2 shadow-sm">
              <span className="text-[10px] font-bold text-emerald-600 uppercase tracking-widest">{rt.day}</span>
              <p className="font-bold text-xs text-gray-800 line-clamp-1">{rt.task}</p>
            </div>
          ))}
        </div>
      </section>

      <div className="space-y-6">
        {plan.length > 0 ? (
          <div className="space-y-4">
            <h2 className="text-lg font-bold text-gray-800 flex items-center">
              <Calendar size={18} className="mr-2 text-emerald-600" />
              Suggested Schedule
            </h2>
            <div className="relative border-l-2 border-emerald-100 ml-3 pl-6 space-y-8">
              {plan.map((item, idx) => (
                <motion.div
                  key={idx}
                  initial={{ opacity: 0, x: -10 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: idx * 0.1 }}
                  className="relative"
                >
                  <div className={cn(
                    "absolute -left-[31px] top-0 w-4 h-4 rounded-full border-4 border-white ring-2",
                    item.conflict ? "bg-red-500 ring-red-100" : "bg-emerald-500 ring-emerald-100"
                  )} />
                  <div className="space-y-2">
                    <div className="flex items-center space-x-2">
                      <span className="text-sm font-black text-emerald-700 tabular-nums">{item.time}</span>
                      {item.conflict && (
                        <span className="text-[8px] font-bold bg-red-100 text-red-600 px-2 py-0.5 rounded-full uppercase tracking-widest">Conflict!</span>
                      )}
                    </div>
                    <div className={cn(
                      "bg-white border rounded-2xl p-4 shadow-sm space-y-2",
                      item.conflict ? "border-red-200" : "border-gray-100"
                    )}>
                      <h3 className="font-bold text-gray-900">{item.activity}</h3>
                      {item.description && <p className="text-xs text-gray-500">{item.description}</p>}
                      {item.trafficWarning && (
                        <div className="flex items-center space-x-2 text-amber-600 bg-amber-50 p-2 rounded-lg text-[10px] font-bold uppercase tracking-tight">
                          <AlertCircle size={14} />
                          <span>Warning: {item.trafficWarning}</span>
                        </div>
                      )}
                    </div>
                  </div>
                </motion.div>
              ))}
            </div>
            
            <button
              onClick={saveToTasks}
              disabled={isProcessing}
              className="w-full bg-emerald-600 text-white font-bold py-4 rounded-2xl shadow-lg shadow-emerald-200 transition-all hover:bg-emerald-700 active:scale-95"
            >
              Save Schedule to Tasks
            </button>
            {successMessage && (
              <motion.div 
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                className="text-center text-emerald-600 font-bold text-sm"
              >
                {successMessage}
              </motion.div>
            )}
          </div>
        ) : (
          <div className="text-center py-12 space-y-4">
            <div className="w-16 h-16 bg-emerald-50 rounded-full mx-auto flex items-center justify-center">
              <Brain className="text-emerald-100" size={32} />
            </div>
            <p className="text-gray-400 font-medium italic">No plan generated yet.</p>
          </div>
        )}
      </div>
    </div>
  );
}
