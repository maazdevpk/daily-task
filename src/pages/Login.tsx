import { signInWithPopup, GoogleAuthProvider } from 'firebase/auth';
import { auth } from '../lib/firebase';
import { motion } from 'motion/react';
import { LogIn, Sparkles } from 'lucide-react';

export default function Login() {
  const handleLogin = async () => {
    const provider = new GoogleAuthProvider();
    try {
      await signInWithPopup(auth, provider);
    } catch (err) {
      console.error(err);
    }
  };

  return (
    <div className="flex flex-col items-center justify-center min-h-screen p-8 text-center bg-gradient-to-b from-[#FDFCF8] to-white">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="w-full max-w-xs space-y-8"
      >
        <div className="space-y-4">
          <div className="w-20 h-20 bg-emerald-700 rounded-[2rem] mx-auto flex items-center justify-center shadow-2xl shadow-emerald-700/20">
            <Sparkles size={40} className="text-white" fill="white" />
          </div>
          <h1 className="text-4xl font-black text-gray-900 tracking-tight">Daily Tasks</h1>
          <p className="text-gray-500 font-bold text-xs uppercase tracking-[0.2em]">Your Digital Assistant</p>
        </div>

        <div className="bg-emerald-50 p-6 rounded-2xl border border-emerald-100 space-y-4">
          <p className="text-emerald-900 font-medium leading-relaxed">
            "Work first, rest later. Let's plan your day!"
          </p>
        </div>

        <button
          onClick={handleLogin}
          className="w-full bg-emerald-700 text-white font-bold py-4 rounded-2xl flex items-center justify-center space-x-3 shadow-xl hover:bg-emerald-800 transition-colors active:scale-95"
        >
          <LogIn size={20} />
          <span>Login with Google</span>
        </button>

        <p className="text-xs text-gray-400">
          Made with ❤️ for Pakistan
        </p>
      </motion.div>
    </div>
  );
}
