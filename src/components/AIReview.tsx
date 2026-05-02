import { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { AreaChart, Brain, Sparkles, X, TrendingUp, AlertTriangle, CheckCircle } from 'lucide-react';
import { ai, MODELS } from '../lib/gemini';
import { db, auth } from '../lib/firebase';
import { collection, query, where, getDocs } from 'firebase/firestore';
import { Task } from '../types';

export default function AIReview() {
  const [isOpen, setIsOpen] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [report, setReport] = useState<any>(null);

  const generateReview = async () => {
    if (!auth.currentUser) return;
    setIsProcessing(true);
    
    try {
      // Get last 7 days tasks
      const q = query(collection(db, 'tasks'), where('userId', '==', auth.currentUser.uid));
      const snapshot = await getDocs(q);
      const tasks = snapshot.docs.map(doc => doc.data() as Task);
      
      const completed = tasks.filter(t => t.status === 'completed').length;
      const total = tasks.length;

      const response = await ai.models.generateContent({
        model: MODELS.text,
        contents: `I have completed ${completed} out of ${total} tasks this week. 
        Tasks data: ${JSON.stringify(tasks.slice(0, 20))}.
        Provide a weekly review report in Roman Urdu. 
        Structure: 
        1. Summary (Aap ne is hafte kya kiya)
        2. Improvement Tips (Kahan behtari ho sakti hai)
        3. Motivational closing line.`,
      });

      setReport(response.text);
    } catch (err) {
      console.error(err);
    } finally {
      setIsProcessing(false);
    }
  };

  return (
    <>
      <button 
        onClick={() => { setIsOpen(true); generateReview(); }}
        className="w-full bg-blue-50 border border-blue-100 p-4 rounded-2xl flex items-center justify-between group hover:bg-blue-100 transition-colors"
      >
        <div className="flex items-center space-x-3">
          <div className="bg-blue-700 p-2 rounded-xl text-white">
            <AreaChart size={20} />
          </div>
          <span className="font-bold text-blue-900">Weekly AI Report</span>
        </div>
        <TrendingUp size={18} className="text-blue-300 group-hover:translate-y-[-2px] transition-transform" />
      </button>

      <AnimatePresence>
        {isOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-md p-6">
            <motion.div 
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              className="bg-white w-full max-w-sm rounded-[2.5rem] p-8 shadow-2xl relative overflow-hidden"
            >
              <button 
                onClick={() => setIsOpen(false)} 
                className="absolute top-6 right-6 p-2 hover:bg-gray-100 rounded-full"
              >
                <X size={20} />
              </button>

              <div className="space-y-6">
                <div className="flex items-center space-x-3 text-blue-700">
                  <Brain className="animate-pulse" />
                  <h2 className="text-xl font-black uppercase tracking-tight">AI Progress Review</h2>
                </div>

                {isProcessing ? (
                  <div className="py-12 flex flex-col items-center space-y-4">
                    <div className="w-12 h-12 border-4 border-blue-100 border-t-blue-700 rounded-full animate-spin" />
                    <p className="font-bold text-gray-400 text-sm animate-pulse">AI is analyzing your week...</p>
                  </div>
                ) : (
                  <div className="space-y-6">
                    <div className="bg-gray-50 p-4 rounded-2xl border border-gray-100 whitespace-pre-wrap leading-relaxed italic text-gray-700 text-sm">
                      {report}
                    </div>
                    
                    <button 
                      onClick={() => setIsOpen(false)}
                      className="w-full bg-blue-700 text-white font-bold py-4 rounded-2xl shadow-lg active:scale-95 transition-transform"
                    >
                      Samajh gaya, Shukriya!
                    </button>
                  </div>
                )}
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </>
  );
}
