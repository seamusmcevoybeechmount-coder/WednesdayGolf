export type Role = 'admin' | 'superuser' | 'guest';
export type View = 'home' | 'admin' | 'competition' | 'scoring' | 'leaderboard' | 'live_leaderboard' | 'players' | 'courses' | 'old_rounds';

export interface User {
  id: string;
  name: string;
  email: string;
  role: Role;
  handicap_index: number;
  gender: 'male' | 'female';
}

export interface Hole {
  hole: number;
  par: number;
  index: number;
  dist: number;
}

export interface Course {
  id: string;
  name: string;
  slope: number;
  rating: number;
  holes: Hole[];
}

export interface Competition {
  id: string;
  name: string;
  second_name?: string;
  course_id: string;
  course_name?: string;
  date: string;
  time?: string;
  format: 'stableford' | 'stroke' | 'vpar';
  allowance?: number;
  created_at?: string;
}

export interface Score {
  competition_id: string;
  player_id: string;
  hole_number: number;
  shots: number;
}
