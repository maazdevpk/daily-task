import { Link, useLocation } from 'react-router-dom';
import { Home, Calendar, Star, Users, User, GraduationCap } from 'lucide-react';
import { cn } from '../../lib/utils';

export default function Navigation() {
  const location = useLocation();

  const navItems = [
    { path: '/', icon: Home, label: 'Home' },
    { path: '/groups', icon: Users, label: 'Groups' },
    { path: '/planner', icon: Calendar, label: 'Planner' },
    { path: '/habits', icon: Star, label: 'Habits' },
    { path: '/student', icon: GraduationCap, label: 'Student' },
    { path: '/profile', icon: User, label: 'Profile' },
  ];

  return (
    <nav className="fixed bottom-0 left-0 right-0 bg-white border-t border-gray-100 px-6 py-2 z-50 max-w-md mx-auto">
      <div className="flex justify-between items-center">
        {navItems.map((item) => {
          const isActive = location.pathname === item.path;
          return (
            <Link
              key={item.path}
              to={item.path}
              className={cn(
                "flex flex-col items-center justify-center p-2 rounded-xl transition-all duration-200",
                isActive ? "text-emerald-700 font-medium" : "text-gray-400 hover:text-gray-600"
              )}
            >
              <item.icon size={24} className={isActive ? "scale-110" : ""} />
              <span className="text-[10px] mt-1 uppercase tracking-wider">{item.label}</span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
