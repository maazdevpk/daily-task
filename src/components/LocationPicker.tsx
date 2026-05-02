import { useState } from 'react';
import { MapPin, Locate, Loader2, Navigation, Trash2 } from 'lucide-react';
import { cn } from '../lib/utils';

interface Location {
  latitude: number;
  longitude: number;
  radius: number;
  name: string;
}

interface Props {
  onLocationSet: (location: Location | null) => void;
  initialLocation?: Location | null;
}

export default function LocationPicker({ onLocationSet, initialLocation }: Props) {
  const [isLocating, setIsLocating] = useState(false);
  const [location, setLocation] = useState<Location | null>(initialLocation || null);
  const [name, setName] = useState(initialLocation?.name || '');

  const handleManualInput = (val: string) => {
    setName(val);
    if (val.trim()) {
      const newLoc = {
        latitude: location?.latitude || 0,
        longitude: location?.longitude || 0,
        radius: location?.radius || 200,
        name: val,
      };
      setLocation(newLoc);
      onLocationSet(newLoc);
    } else {
      setLocation(null);
      onLocationSet(null);
    }
  };

  const getCurrentLocation = () => {
    setIsLocating(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const newLoc = {
          latitude: pos.coords.latitude,
          longitude: pos.coords.longitude,
          radius: 200,
          name: name || "Current Location",
        };
        setLocation(newLoc);
        onLocationSet(newLoc);
        setIsLocating(false);
      },
      (err) => {
        console.error(err);
        setIsLocating(false);
        alert("Location nahi mil saki. Setup/Permissions check karein.");
      }
    );
  };

  const clearLocation = () => {
    setLocation(null);
    onLocationSet(null);
    setName('');
  };

  return (
    <div className="space-y-3 p-4 bg-emerald-50/50 rounded-2xl border border-emerald-100">
      <div className="flex items-center justify-between">
        <div className="flex items-center space-x-2 text-emerald-800">
          <MapPin size={18} />
          <span className="font-bold text-sm">Destination / Location</span>
        </div>
        {location && (
          <button onClick={clearLocation} className="text-red-500 p-1 hover:bg-red-50 rounded-lg">
            <Trash2 size={16} />
          </button>
        )}
      </div>

      <div className="space-y-3">
        <input
          type="text"
          placeholder="Enter destination (e.g. Home, Market, School)"
          value={name}
          onChange={(e) => handleManualInput(e.target.value)}
          className="w-full bg-white border-emerald-200 rounded-xl p-3 focus:ring-2 focus:ring-emerald-500/20 font-medium text-sm border"
        />
        
        <button
          onClick={getCurrentLocation}
          disabled={isLocating}
          className="w-full flex items-center justify-center space-x-2 bg-white border border-emerald-200 py-2 rounded-xl font-bold text-emerald-700 hover:bg-emerald-50 transition-colors text-xs"
        >
          {isLocating ? <Loader2 size={14} className="animate-spin" /> : <Locate size={14} />}
          <span>Or use current GPS location</span>
        </button>

        {location && location.latitude !== 0 && (
          <div className="flex items-center space-x-2 text-[10px] font-bold text-emerald-600 uppercase tracking-widest px-2">
            <Navigation size={12} />
            <span>{location.latitude.toFixed(4)}, {location.longitude.toFixed(4)}</span>
            <span className="text-gray-300 mx-2">|</span>
            <span>Radius: {location.radius}m</span>
          </div>
        )}
      </div>
    </div>
  );
}
