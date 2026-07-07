// User Types
export interface User {
  uid: string;
  name: string;
  email: string;
  photoURL: string;
  online: boolean;
  lastSeen: Date | null;
  createdAt: Date;
}

export interface UserProfile {
  displayName: string;
  photoURL: string;
  email: string;
}

// Message Types
export interface Message {
  id: string;
  conversationId: string;
  senderId: string;
  receiverId: string;
  text: string;
  imageURL: string | null;
  timestamp: Date;
  seen: boolean;
  edited: boolean;
  deleted: boolean;
  reactions?: Record<string, string[]>; // emoji -> userIds[]
}

// Conversation Types
export interface Conversation {
  id: string;
  participants: string[];
  lastMessage: string;
  lastMessageTimestamp: Date;
  lastMessageSenderId: string;
  unreadCount: Record<string, number>;
  updatedAt: Date;
}

export interface ConversationWithUser extends Conversation {
  otherUser: User;
  unreadForCurrentUser: number;
}

// Auth Types
export interface AuthContextType {
  currentUser: User | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<void>;
  register: (name: string, email: string, password: string, photoFile: File | null) => Promise<void>;
  logout: () => Promise<void>;
  googleSignIn: () => Promise<void>;
  resetPassword: (email: string) => Promise<void>;
  updateUserProfile: (data: Partial<UserProfile>) => Promise<void>;
}

// Chat Types
export interface ChatContextType {
  conversations: ConversationWithUser[];
  activeConversation: ConversationWithUser | null;
  messages: Message[];
  loading: boolean;
  sendMessage: (text: string, imageFile?: File | null) => Promise<void>;
  deleteMessage: (messageId: string) => Promise<void>;
  editMessage: (messageId: string, newText: string) => Promise<void>;
  reactToMessage: (messageId: string, emoji: string) => Promise<void>;
  setActiveConversation: (conversation: ConversationWithUser | null) => void;
  searchUsers: (query: string) => Promise<User[]>;
  startConversation: (userId: string) => Promise<string>;
  typingUsers: Record<string, boolean>;
  setTyping: (isTyping: boolean) => void;
  hasMoreMessages: boolean;
  loadMoreMessages: () => Promise<void>;
}

// Theme Types
export type Theme = 'light' | 'dark';

export interface ThemeContextType {
  theme: Theme;
  toggleTheme: () => void;
}

// Form Types
export interface LoginFormData {
  email: string;
  password: string;
}

export interface RegisterFormData {
  name: string;
  email: string;
  password: string;
  confirmPassword: string;
}

export interface ProfileFormData {
  displayName: string;
  photoFile: File | null;
}

// Notification Types
export interface NotificationData {
  title: string;
  body: string;
  icon?: string;
}

// Error Types
export interface AppError {
  code: string;
  message: string;
}
