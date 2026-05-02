import { useState, useEffect } from 'react';
import { collection, query, where, getDocs, limit } from 'firebase/firestore';
import { db, auth } from '../lib/firebase';
import { ai, MODELS } from '../lib/gemini';
import { Sparkles, Bell, AlertCircle, Loader2 } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

export default function SmartInsight() {
  const [tasks, setTasks] = useState<any[]>([]);
  const [quotes, setQuotes] = useState<string[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [currentSlide, setCurrentSlide] = useState(0);

  useEffect(() => {
    const fetchInsights = async () => {
      if (!auth.currentUser) return;
      setIsLoading(true);
      
      try {
        const q = query(
          collection(db, 'tasks'),
          where('userId', '==', auth.currentUser.uid),
          where('status', '==', 'pending'),
          limit(10)
        );
        const snapshot = await getDocs(q);
        const activeTasks = snapshot.docs.map(d => d.data());
        setTasks(activeTasks);
        
        const count = Math.max(activeTasks.length, 1);
        const prompt = `Give me exactly ${count} short, 1-sentence quotes or good sayings to motivate the user for the day. Be encouraging and culturally relevant. Return the result strictly as a valid JSON array of strings, without formatting block around it. Example: ["Quote 1", "Quote 2"]`;

        const response = await ai.models.generateContent({
          model: MODELS.text,
          contents: prompt,
        });

        let fetchedQuotes: string[] = [];
        try {
          const text = response.text || "[]";
          const parsed = JSON.parse(text.replace(/```json/g, '').replace(/```/g, '').trim());
          if (Array.isArray(parsed) && parsed.length > 0) {
            fetchedQuotes = parsed;
          }
        } catch(e) {
          console.error("Failed to parse AI quotes:", e);
        }

        if (fetchedQuotes.length === 0) {
          fetchedQuotes = ["Every small step brings you closer to your goal."];
        }

        setQuotes(fetchedQuotes);
      } catch (err) {
        console.error(err);
        setQuotes(["Have a wonderful, productive day ahead!"]);
      } finally {
        setIsLoading(false);
      }
    };

    fetchInsights();
  }, [auth.currentUser]);

  const totalSlides = Math.max(tasks.length, 1);

  useEffect(() => {
    if (isLoading || totalSlides <= 1) return;
    const timer = setInterval(() => {
      setCurrentSlide(s => (s + 1) % totalSlides);
    }, 4000);
    return () => clearInterval(timer);
  }, [isLoading, totalSlides]);

  if (isLoading) {
    return (
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        className="bg-gradient-to-br from-emerald-600 to-teal-700 text-white p-5 rounded-[2rem] shadow-lg relative overflow-hidden"
      >
        <div className="absolute top-0 right-0 p-4 opacity-10">
          <Sparkles size={60} />
        </div>
        <div className="flex items-center space-x-2 mb-3">
          <div className="bg-white/20 p-1.5 rounded-lg">
            <Bell size={16} />
          </div>
          <span className="text-[10px] font-bold uppercase tracking-[0.2em] opacity-80">Reminders</span>
        </div>
        <div className="flex items-center space-x-2 py-2">
          <Loader2 size={16} className="animate-spin" />
          <span className="text-sm font-medium">Loading summary...</span>
        </div>
      </motion.div>
    );
  }

  // Current content
  const currentTask = tasks.length > 0 ? tasks[currentSlide] : null;
  const currentQuote = quotes[currentSlide % quotes.length] || quotes[0] || "Every small step brings you closer to your goal.";

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      className="bg-gradient-to-br from-emerald-600 to-teal-700 text-white p-5 rounded-[2rem] shadow-lg relative overflow-hidden"
    >
      <div className="absolute top-0 right-0 p-4 opacity-10">
        <Sparkles size={60} />
      </div>
      
      <div className="flex items-center space-x-2 mb-3">
        <div className="bg-white/20 p-1.5 rounded-lg">
          <Bell size={16} />
        </div>
        <span className="text-[10px] font-bold uppercase tracking-[0.2em] opacity-80">Reminders</span>
      </div>

      <div className="min-h-[3rem] pr-8 relative">
        <AnimatePresence mode="wait">
          <motion.div
            key={currentSlide}
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -20 }}
            className="flex flex-col space-y-1"
          >
            {currentTask ? (
              <>
                <p className="text-sm font-bold leading-relaxed line-clamp-2">
                  Reminder: You have a pending task "{currentTask.title}".
                </p>
                <p className="text-[10px] italic text-emerald-100/90 line-clamp-2">
                  "{currentQuote}"
                </p>
              </>
            ) : (
              <p className="text-sm font-bold leading-relaxed line-clamp-3">
                "{currentQuote}"
              </p>
            )}
          </motion.div>
        </AnimatePresence>
      </div>

      {totalSlides > 1 && (
         <div className="flex space-x-1 mt-4">
           {Array.from({ length: totalSlides }).map((_, idx) => (
              <div 
                key={idx} 
                className={`h-1.5 rounded-full transition-all duration-300 ${idx === currentSlide ? 'w-4 bg-white' : 'w-1.5 bg-white/40'}`} 
              />
           ))}
         </div>
      )}
    </motion.div>
  );
}
