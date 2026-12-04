import { ToastPosition } from 'react-toastify'

/* metrics */
export interface RdbMetrics {
  currentReviewCount: number
  currentUsersCount: number
  currentRequestsCount: number
  targetReviewCount: number
  targetUsersCount: number
  targetRequestsCount: number
}
export interface MetricsObject {
  totalReviews: string;
  totalUsers: string;
  totalRequests: string;
}
export interface MetricsDisplayProps {
  reviewCount: number
  userCount: number
}

/* getting rdb user info */
export interface Badge {
  name: string;
  icon: string;
  redirectURL: string;
  type: number;
  description: string;
}
export interface GetUser {
  ID: number;
  discordID: string;
  username: string;
  profilePhoto: string;
  clientMods: string[];
  warningCount: number;
  badges: Badge[];
  banInfo: null | Date;
  lastReviewID: number;
  type: number;
}

/* getting reviews */
export interface Sender {
  id: number;
  discordID: string;
  username: string;
  profilePhoto: string;
  badges: Badge[];
}

export interface Review {
  id: number;
  sender: Sender;
  comment: string;
  type: number;
  timestamp: number;
  query?: string; // not part of the api response, added when needed
  score?: number; // upvote score for review
  missing?: boolean;
}
/* api envelope */
export interface ApiResult {
  success: boolean;
  message: string;
}

export interface GetReviews extends ApiResult {
  reviews: Review[];
  reviewCount?: number;
  review_count?: number;
}

/* public profile */
export interface UserProfile {
  discordID: string;
  username: string;
  profilePhoto: string;
  badges: Badge[];
  type: number;
  optedOut: boolean;
}

/* adding reviews */
export interface AddReview extends ApiResult {
  updated: boolean;
}

/* deleting reviews */
export type DeleteReview = ApiResult

/* reporting reviews */
export type ReportReview = ApiResult

/* dashboard input value props */
export interface InputValueState {
  inputValue: string
  handleChange?: (event: React.ChangeEvent<HTMLInputElement>) => void // eslint-disable-line no-unused-vars
}

/* toggle props */
export interface ToggleProps {
  checked?: boolean;
  onChange?: (isChecked: boolean) => void; // eslint-disable-line no-unused-vars
  label?: string;
  className?: string;
}

/* notify props */
export interface ToastOptions {
  type?: 'info' | 'success' | 'warning' | 'error';
  message?: string;
  position?: ToastPosition;
  autoClose?: number | false;
  hideProgressBar?: boolean;
  closeOnClick?: boolean;
  pauseOnHover?: boolean;
  draggable?: boolean;
  progress?: number | undefined;
  theme?: 'dark' | 'light' | 'colored';
}

/* rdb user settings */
export interface Settings {
  DiscordID: string | null;
  opt: boolean;
}

export interface LeaderboardUser {
  username: string;
  discord_id : string;
  review_count: number;
  avatar_url: string;
}
