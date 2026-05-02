import { useState, useEffect } from 'react';
import { Coordinates, CalculationMethod, PrayerTimes, SunnahTimes } from 'adhan';
import { formatTime } from '../lib/utils';
import { Moon, Sun, Cloud, MoonStar, Star } from 'lucide-react';
import { motion } from 'motion/react';

interface Props {
  city: string;
}

export default function PrayerTimesCard({ city }: Props) {
  const [prayerTimes, setPrayerTimes] = useState<any>(null);
  const [now, setNow] = useState(new Date());

  useEffect(() => {
    const timer = setInterval(() => {
      setNow(new Date());
    }, 60000); // update every minute
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    let lat = 32.1617;
    let lng = 74.1883;

    switch (city) {
      case "Lahore": lat = 31.5204; lng = 74.3587; break;
      case "Karachi": lat = 24.8607; lng = 67.0011; break;
      case "Islamabad": lat = 33.6844; lng = 73.0479; break;
      case "Faisalabad": lat = 31.4187; lng = 73.0791; break;
      case "Multan": lat = 30.1575; lng = 71.5249; break;
      case "Peshawar": lat = 34.0151; lng = 71.5249; break;
      case "Quetta": lat = 30.1798; lng = 66.9750; break;
      case "Sialkot": lat = 32.4945; lng = 74.5229; break;
    }

    const coords = new Coordinates(lat, lng);
    const params = CalculationMethod.Karachi();
    const date = new Date();
    const times = new PrayerTimes(coords, date, params);
    
    setPrayerTimes({
      Fajr: times.fajr,
      Dhuhr: times.dhuhr,
      Asr: times.asr,
      Maghrib: times.maghrib,
      Isha: times.isha,
    });
  }, [city, now.getDate()]); // re-calculate if day changes or city changes

  if (!prayerTimes) return null;

  const prayers = [
    { name: 'Fajr', time: prayerTimes.Fajr, icon: Cloud },
    { name: 'Dhuhr', time: prayerTimes.Dhuhr, icon: Sun },
    { name: 'Asr', time: prayerTimes.Asr, icon: Sun },
    { name: 'Maghrib', time: prayerTimes.Maghrib, icon: MoonStar },
    { name: 'Isha', time: prayerTimes.Isha, icon: Moon },
  ];

  const nextPrayer = prayers.find(p => p.time > now) || prayers[0];

  return (
    <div className="bg-emerald-900 rounded-3xl p-6 text-white shadow-2xl relative overflow-hidden group">
      <div className="absolute top-0 right-0 p-8 opacity-10 group-hover:scale-110 transition-transform duration-500">
        <Moon size={120} />
      </div>
      <div className="relative z-10 space-y-4">
        <div className="flex justify-between items-center">
          <div>
            <h3 className="text-emerald-100 font-bold text-xs uppercase tracking-widest">{city} Timings</h3>
            <p className="text-2xl font-black">{nextPrayer.name} Prayer</p>
          </div>
          <div className="bg-white/10 p-3 rounded-2xl backdrop-blur-md">
            <nextPrayer.icon size={28} />
          </div>
        </div>
        
        <div className="flex justify-between items-end">
          <div>
            <p className="text-emerald-200 text-[10px] font-bold uppercase tracking-widest italic">Starts At</p>
            <p className="text-4xl font-black tabular-nums">{formatTime(nextPrayer.time)}</p>
          </div>
          <motion.div 
            animate={{ scale: [1, 1.05, 1] }} 
            transition={{ repeat: Infinity, duration: 2 }}
            className="bg-emerald-700/50 px-4 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider"
          >
            {(() => {
              const diffMins = Math.round((nextPrayer.time.getTime() - now.getTime()) / 60000);
              if (diffMins < 0) return 'Just now';
              const hours = Math.floor(diffMins / 60);
              const mins = diffMins % 60;
              if (hours > 0) {
                return `In ${hours} ${hours === 1 ? 'hour' : 'hours'}${mins > 0 ? ` and ${mins} ${mins === 1 ? 'minute' : 'minutes'}` : ''}`;
              }
              return `In ${mins} minutes`;
            })()}
          </motion.div>
        </div>

        <div className="grid grid-cols-5 gap-2 pt-4 border-t border-white/10">
          {prayers.map((p) => (
            <div key={p.name} className={cn(
              "flex flex-col items-center space-y-1 py-2 rounded-xl transition-colors",
              p.name === nextPrayer.name ? "bg-white/10" : "opacity-60"
            )}>
              <span className="text-[8px] font-bold uppercase tracking-tight">{p.name}</span>
              <span className="text-[10px] font-black">{formatTime(p.time)}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

// Helper to keep types happy in create_file
const cn = (...classes: any[]) => classes.filter(Boolean).join(' ');
