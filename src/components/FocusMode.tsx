import { useState, useEffect } from 'react';
import { Play, Pause, RotateCcw, Brain, Quote } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { cn } from '../lib/utils';

const QUOTES = [
  "Waqt ki pabandi hi kamyabi ki kunji hai.",
  "Aaj ka kaam kal par mat choro.",
  "Sabr aur mehnat se har mushkil asaan ho jati hai.",
  "Musalman wo hai jis ke hath aur zaban se dosre mehfooz rahein.",
  "Ilm hasil karna har musalman par farz hai.",
  "Irada mazboot ho to raste khud-ba-khud ban jate hain."
];

export default function FocusMode() {
  const [timeLeft, setTimeLeft] = useState(25 * 60);
  const [isActive, setIsActive] = useState(false);
  const [quote, setQuote] = useState(QUOTES[0]);

  useEffect(() => {
    let interval: any = null;
    if (isActive && timeLeft > 0) {
      interval = setInterval(() => {
        setTimeLeft((prev) => prev - 1);
      }, 1000);
    } else if (timeLeft === 0) {
      setIsActive(false);
      // alert("Time's up! Brake le lein.");
    }
    return () => clearInterval(interval);
  }, [isActive, timeLeft]);

  useEffect(() => {
    if (isActive) {
      const randomQuote = QUOTES[Math.floor(Math.random() * QUOTES.length)];
      setQuote(randomQuote);
    }
  }, [isActive]);

  const toggleTimer = () => setIsActive(!isActive);
  const resetTimer = () => {
    setIsActive(false);
    setTimeLeft(25 * 60);
  };

  const formatTime = (seconds: number) => {
    const min = Math.floor(seconds / 60);
    const sec = seconds % 60;
    return `${min.toString().padStart(2, '0')}:${sec.toString().padStart(2, '0')}`;
  };

  return (
    <div className="bg-white border border-emerald-100 rounded-[2.5rem] p-8 shadow-sm flex flex-col items-center text-center space-y-6">
      <div className="bg-emerald-50 p-4 rounded-3xl">
        <Brain className="text-emerald-600" size={32} />
      </div>
      
      <div className="space-y-1">
        <h2 className="text-2xl font-black text-gray-800 tracking-tight">Focus Mode</h2>
        <p className="text-xs font-bold text-emerald-600 uppercase tracking-widest leading-none">Concentration Timer</p>
      </div>

      <div className="text-6xl font-black text-gray-900 font-mono tracking-tighter">
        {formatTime(timeLeft)}
      </div>

      <div className="flex items-center space-x-4">
        <button
          onClick={toggleTimer}
          className={cn(
            "w-16 h-16 rounded-full flex items-center justify-center transition-all shadow-lg active:scale-95",
            isActive ? "bg-amber-100 text-amber-600" : "bg-emerald-600 text-white"
          )}
        >
          {isActive ? <Pause size={28} /> : <Play size={28} className="ml-1" />}
        </button>
        <button
          onClick={resetTimer}
          className="w-12 h-12 bg-gray-100 text-gray-500 rounded-full flex items-center justify-center hover:bg-gray-200 transition-colors"
        >
          <RotateCcw size={20} />
        </button>
      </div>

      <AnimatePresence mode="wait">
        {isActive && (
          <motion.div
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.9 }}
            className="bg-emerald-50/50 p-4 rounded-2xl border border-emerald-100 italic text-emerald-800 text-sm flex items-start space-x-2"
          >
            <Quote size={14} className="mt-1 flex-shrink-0 opacity-40" />
            <p>{quote}</p>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
