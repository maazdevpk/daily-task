import { useState, ChangeEvent } from 'react';
import { Camera, FileText, Loader2, Sparkles, X } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { ai, MODELS } from '../lib/gemini';
import { Type } from '@google/genai';
import { db, auth } from '../lib/firebase';
import { collection, addDoc } from 'firebase/firestore';

export default function BillScanner() {
  const [isOpen, setIsOpen] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [image, setImage] = useState<string | null>(null);

  const handleCapture = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setImage(reader.result as string);
        processBill(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const processBill = async (base64Image: string) => {
    setIsProcessing(true);
    try {
      const cleanBase64 = base64Image.split(',')[1];
      const response = await ai.models.generateContent({
        model: MODELS.vision,
        contents: [
          { text: "This is a Pakistani utility bill or document. Extract the following details: due date, amount, bill type (electricity, gas, water, etc.), and consumer ID." },
          { inlineData: { data: cleanBase64, mimeType: "image/jpeg" } }
        ],
        config: {
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              billType: { type: Type.STRING },
              amount: { type: Type.STRING },
              dueDate: { type: Type.STRING },
              consumerId: { type: Type.STRING },
            },
            required: ["billType", "amount", "dueDate"]
          }
        }
      });

      const result = JSON.parse(response.text || '{}');
      if (result.billType && auth.currentUser) {
        await addDoc(collection(db, 'tasks'), {
          title: `${result.billType} Bill - ${result.amount}`,
          description: `Consumer ID: ${result.consumerId || 'N/A'}. Amount: ${result.amount}`,
          dueDate: result.dueDate,
          category: 'bills',
          priority: 'high',
          userId: auth.currentUser.uid,
          status: 'pending',
          createdAt: new Date().toISOString()
        });
        setImage(null);
        setIsOpen(false);
        alert("Bill details saved as task!");
      }
    } catch (err) {
      console.error(err);
      alert("Error processing bill. Please try again.");
    } finally {
      setIsProcessing(false);
    }
  };

  return (
    <>
      <button
        onClick={() => setIsOpen(true)}
        className="fixed bottom-24 right-6 w-16 h-16 bg-emerald-700 text-white rounded-full flex items-center justify-center shadow-2xl z-40 hover:bg-emerald-800 transition-all active:scale-90"
      >
        <Camera size={28} />
      </button>

      <AnimatePresence>
        {isOpen && (
          <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/60 backdrop-blur-sm p-4">
            <motion.div
              initial={{ y: "100%" }}
              animate={{ y: 0 }}
              exit={{ y: "100%" }}
              className="bg-white w-full max-w-md rounded-t-[40px] p-8 space-y-6"
            >
              <div className="flex justify-between items-center">
                <div className="space-y-1">
                  <h2 className="text-2xl font-black text-gray-900 leading-tight">Bill Scanner</h2>
                  <p className="text-gray-500 font-medium text-sm italic">AI due date extract karega</p>
                </div>
                <button onClick={() => setIsOpen(false)} className="p-2 hover:bg-gray-100 rounded-full">
                  <X />
                </button>
              </div>

              {isProcessing ? (
                <div className="py-12 text-center space-y-4">
                  <Loader2 className="mx-auto text-emerald-700 animate-spin" size={48} />
                  <div className="space-y-2">
                    <p className="text-lg font-bold text-gray-800">Bill Scan Ho Raha Hai...</p>
                    <p className="text-xs text-gray-400 uppercase tracking-widest font-bold">Powered by Gemini AI</p>
                  </div>
                </div>
              ) : (
                <div className="grid grid-cols-1 gap-4">
                  <label className="flex flex-col items-center justify-center border-4 border-dashed border-emerald-50 bg-emerald-50/50 rounded-3xl p-12 cursor-pointer hover:bg-emerald-50 transition-colors">
                    <div className="bg-emerald-700 p-4 rounded-2xl text-white shadow-lg mb-4">
                      <Camera size={32} />
                    </div>
                    <span className="font-bold text-emerald-900">Photo Kheenchein</span>
                    <span className="text-xs text-emerald-600 mt-1 uppercase font-bold tracking-wider">Ya Gallery se select karein</span>
                    <input type="file" accept="image/*" capture="environment" className="hidden" onChange={handleCapture} />
                  </label>
                  
                  <div className="bg-gray-50 p-4 rounded-2xl flex items-center space-x-3">
                    <div className="bg-emerald-100 p-2 rounded-lg text-emerald-700">
                      <Sparkles size={20} />
                    </div>
                    <p className="text-[10px] font-bold text-gray-500 leading-normal uppercase">
                      TIP: Bill ki clear photo lein taakay AI due date aur amount sahi se parh sakay.
                    </p>
                  </div>
                </div>
              )}
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </>
  );
}
