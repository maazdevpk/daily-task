import { useState, useEffect } from 'react';
import { ZapOff, Clock, Info } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

export default function LoadSheddingAlert() {
  const [isVisible, setIsVisible] = useState(true);
  const hour = new Date().getHours();
  
  // Simulated load shedding schedule logic for local feel
  const isLighOffTime = (hour >= 14 && hour < 15) || (hour >= 20 && hour < 21);

  if (!isLighOffTime) return null;

  return (
    <AnimatePresence>
      {isVisible && (
        <motion.div 
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.95 }}
          className="bg-amber-600 p-4 rounded-3xl text-white shadow-lg shadow-amber-200/50 flex items-center justify-between space-x-3"
        >
          <div className="flex items-center space-x-3">
            <div className="bg-white/20 p-2 rounded-2xl">
              <ZapOff size={20} className="text-amber-100" />
            </div>
            <div>
              <h4 className="font-bold text-sm leading-tight">Power Cut Warning!</h4>
              <p className="text-[10px] text-amber-100 font-bold uppercase tracking-widest">Load Shedding Alert (2:00 PM - 3:00 PM)</p>
            </div>
          </div>
          <button 
            onClick={() => setIsVisible(false)}
            className="p-1 px-3 bg-white/20 hover:bg-white/30 rounded-xl text-[10px] font-black uppercase"
          >
            Got it
          </button>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
