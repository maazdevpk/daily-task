export type Priority = 'low' | 'medium' | 'high';
export type TaskStatus = 'pending' | 'completed' | 'snoozed';

export interface Task {
  id: string;
  userId: string;
  title: string;
  description?: string;
  status: TaskStatus;
  priority: Priority;
  dueDate: string;
  category: string;
  isVoice: boolean;
  groupId?: string;
  assignedTo?: string;
  viewers?: string[];
  recurrence?: 'daily' | 'weekly' | 'monthly' | 'none';
  location?: {
    latitude: number;
    longitude: number;
    radius: number;
    name: string;
  };
  createdAt: string;
}

export interface Habit {
  id: string;
  userId: string;
  name: string;
  type: 'namaz' | 'water' | 'exercise' | 'custom';
  streak: number;
  lastCompleted?: string;
  pointsValue?: number;
  completedDays?: string[];
  color?: string;
  createdAt?: string;
}

export interface UserProfile {
  uid: string;
  email: string;
  displayName: string;
  city: string;
  language: 'en' | 'ur' | 'roman-urdu';
  points: number;
  whatsappNumber?: string;
  photoURL?: string;
  preferences: {
    notifications: boolean;
    loadSheddingMode: boolean;
  };
}

export interface Group {
  id: string;
  name: string;
  members: string[];
  memberNames?: { [uid: string]: string };
  whatsappNumbers?: { [uid: string]: string };
  createdBy: string;
  createdAt: string;
}

export interface PrayerTime {
  name: string;
  time: string;
}
