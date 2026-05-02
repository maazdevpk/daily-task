import { motion } from 'motion/react';
import { Sparkles } from 'lucide-react';

export default function SplashScreen() {
  return (
    <div className="fixed inset-0 z-[100] flex flex-col items-center justify-center bg-white">
      <motion.div
        initial={{ opacity: 0, scale: 0.8 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ 
          duration: 0.8,
          ease: [0.16, 1, 0.3, 1]
        }}
        className="relative"
      >
        <div className="w-24 h-24 bg-emerald-700 rounded-[2.5rem] flex items-center justify-center shadow-2xl shadow-emerald-700/30 relative z-10">
          <motion.div
            animate={{ 
              rotate: [0, 15, -15, 0],
              scale: [1, 1.1, 1]
            }}
            transition={{ 
              repeat: Infinity, 
              duration: 3,
              ease: "easeInOut"
            }}
          >
            <Sparkles size={48} className="text-white" fill="white" />
          </motion.div>
        </div>
        
        {/* Decorative Rings */}
        <motion.div 
          animate={{ scale: [1, 1.5], opacity: [0.3, 0] }}
          transition={{ repeat: Infinity, duration: 2 }}
          className="absolute inset-0 rounded-[2.5rem] bg-emerald-700/20 -z-10"
        />
      </motion.div>

      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.4, duration: 0.8 }}
        className="mt-8 text-center"
      >
        <h1 className="text-3xl font-black text-gray-900 tracking-tighter">Daily Tasks</h1>
        <p className="text-xs font-bold text-emerald-600 uppercase tracking-[0.2em] mt-2">AI-Powered Daily Planner</p>
      </motion.div>

      <div className="absolute bottom-12">
        <motion.div 
          animate={{ opacity: [0.2, 1, 0.2] }}
          transition={{ repeat: Infinity, duration: 1.5 }}
          className="flex space-x-1"
        >
          <div className="w-1.5 h-1.5 rounded-full bg-emerald-700" />
          <div className="w-1.5 h-1.5 rounded-full bg-emerald-700" />
          <div className="w-1.5 h-1.5 rounded-full bg-emerald-700" />
        </motion.div>
      </div>
    </div>
  );
}
