import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export const PENDING_SCORES_KEY = 'golf_pending_scores';
export const PENDING_USERS_KEY = 'golf_pending_users';
export const CURRENT_USER_KEY = 'golf_current_user';
