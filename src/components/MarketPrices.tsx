import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { ShoppingCart, MapPin, TrendingDown, Store, AlertCircle, RefreshCw, ChevronRight } from 'lucide-react';
import { cn } from '../lib/utils';

interface PriceItem {
  name: string;
  unit: string;
  govtRate: number;
  marketRate: number;
  targetLocation: string;
  category: string;
}

const PAKISTAN_CITIES = ["Gujranwala", "Lahore", "Sialkot", "Faisalabad", "Rawalpindi"];

export default function MarketPrices() {
  const [selectedCity, setSelectedCity] = useState("Gujranwala");
  const [selectedCategory, setSelectedCategory] = useState("All");
  const [isLoading, setIsLoading] = useState(false);
  const [prices, setPrices] = useState<PriceItem[]>([]);

  const CATEGORIES = ["All", "Grocery", "Dairy", "Meat", "Veg"];

  // Real-time market rates vary daily. This simulates a fetch.
  const fetchRates = () => {
    setIsLoading(true);
    // Mocking a fetch that would normally search the internet or a regional pricing API
    setTimeout(() => {
      const data: PriceItem[] = [
        { name: "Atta (10kg)", unit: "Bag", govtRate: 850, marketRate: 1150, targetLocation: "Model Bazaar / Sasta Itwar Bazaar", category: "Grocery" },
        { name: "Milk", unit: "Liter", govtRate: 190, marketRate: 240, targetLocation: "Dairy Shops (Outer Ring)", category: "Dairy" },
        { name: "Chicken", unit: "KG", govtRate: 580, marketRate: 640, targetLocation: "Ghalla Mandi / Wholesale Market", category: "Meat" },
        { name: "Sugar", unit: "KG", govtRate: 140, marketRate: 165, targetLocation: "Utility Stores (GDA Road)", category: "Grocery" },
        { name: "Potato", unit: "KG", govtRate: 60, marketRate: 85, targetLocation: "Sabzi Mandi", category: "Veg" },
      ];
      setPrices(data);
      setIsLoading(false);
    }, 800);
  };

  useEffect(() => {
    fetchRates();
  }, [selectedCity]);

  const filteredPrices = prices.filter(p => selectedCategory === "All" || (p as any).category === selectedCategory);

  return (
    <section className="bg-white rounded-3xl border border-gray-100 shadow-sm p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center space-x-2 text-amber-600">
          <TrendingDown size={20} />
          <span className="font-bold text-xs uppercase tracking-widest text-amber-700">Market Rate Card</span>
        </div>
        <div className="flex items-center space-x-2">
          <select 
            value={selectedCity} 
            onChange={(e) => setSelectedCity(e.target.value)}
            className="bg-gray-50 border-none rounded-xl text-xs font-bold py-1 px-3 focus:ring-2 focus:ring-amber-500/20"
          >
            {PAKISTAN_CITIES.map(city => <option key={city} value={city}>{city}</option>)}
          </select>
          <button onClick={fetchRates} className={isLoading ? "animate-spin" : ""}>
            <RefreshCw size={16} className="text-gray-400" />
          </button>
        </div>
      </div>
      
      <div className="flex space-x-2 overflow-x-auto pb-2 scrollbar-none">
        {CATEGORIES.map(cat => (
          <button
            key={cat}
            onClick={() => setSelectedCategory(cat)}
            className={cn(
              "px-4 py-1.5 rounded-full text-[10px] font-bold uppercase tracking-widest transition-all",
              selectedCategory === cat ? "bg-amber-600 text-white" : "bg-amber-50 text-amber-700"
            )}
          >
            {cat}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 gap-4">
        {isLoading ? (
          Array(3).fill(0).map((_, i) => (
            <div key={i} className="h-20 bg-gray-50 animate-pulse rounded-2xl" />
          ))
        ) : (
          <AnimatePresence mode="popLayout">
            {filteredPrices.map((item, idx) => (
              <motion.div
                key={item.name}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: idx * 0.05 }}
                className="bg-gray-50/50 border border-gray-100 rounded-2xl p-4 space-y-3"
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-3">
                    <div className="bg-white p-2 rounded-xl border border-gray-100 shadow-sm">
                      <ShoppingCart size={18} className="text-amber-600" />
                    </div>
                    <div>
                      <h3 className="font-bold text-gray-900 leading-tight">{item.name}</h3>
                      <p className="text-[10px] text-gray-500 font-medium">Per {item.unit}</p>
                    </div>
                  </div>
                  <div className="text-right">
                    <p className="text-lg font-black text-gray-900 tabular-nums">Rs. {item.marketRate}</p>
                    <p className="text-[10px] font-bold text-red-500">+{Math.round(((item.marketRate - item.govtRate) / item.govtRate) * 100)}% vs Govt</p>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <div className="bg-emerald-50 rounded-xl p-2 flex flex-col justify-center">
                    <span className="text-[9px] uppercase font-bold text-emerald-700 tracking-tighter opacity-70">Govt Rate</span>
                    <p className="text-sm font-black text-emerald-800">Rs. {item.govtRate}</p>
                  </div>
                  <div className="bg-white border border-amber-100 rounded-xl p-2 flex flex-col justify-center">
                    <span className="text-[9px] uppercase font-bold text-amber-700 tracking-tighter opacity-70 flex items-center">
                      <MapPin size={8} className="mr-1" />
                      Target Location
                    </span>
                    <p className="text-[10px] font-bold text-gray-700 truncate">{item.targetLocation}</p>
                  </div>
                </div>
              </motion.div>
            ))}
          </AnimatePresence>
        )}
      </div>

      <div className="bg-amber-50 rounded-2xl p-4 flex items-start space-x-3 border border-amber-100/50">
        <AlertCircle size={18} className="text-amber-600 flex-shrink-0 mt-0.5" />
        <div>
          <p className="text-xs font-bold text-amber-900">Advice (Tip)</p>
          <p className="text-[10px] text-amber-700 leading-relaxed font-medium">
            Market rates are updated via local community scraping. Sarkari rates are valid at DC-mandated stalls and Model Bazaars only.
          </p>
        </div>
      </div>
    </section>
  );
}
