import { 
  doc, 
  setDoc, 
  updateDoc, 
  serverTimestamp, 
  Timestamp,
  DocumentData,
  QueryDocumentSnapshot
} from 'firebase/firestore';
import { db } from '@/firebase/firebaseConfig';
import { User, Message, Conversation } from '@/types';

export const createUserDocument = async (userId: string, userData: Partial<User>): Promise<void> => {
  const userRef = doc(db, 'users', userId);
  await setDoc(userRef, {
    ...userData,
    online: true,
    lastSeen: serverTimestamp(),
    createdAt: serverTimestamp(),
  }, { merge: true });
};

export const updateUserOnlineStatus = async (userId: string, online: boolean): Promise<void> => {
  const userRef = doc(db, 'users', userId);
  await updateDoc(userRef, {
    online,
    lastSeen: serverTimestamp(),
  });
};

export const convertTimestamp = (timestamp: Timestamp | null): Date | null => {
  if (!timestamp) return null;
  return timestamp.toDate();
};

export const userFromDoc = (doc: QueryDocumentSnapshot<DocumentData>): User => {
  const data = doc.data();
  return {
    uid: doc.id,
    name: data.name || '',
    email: data.email || '',
    photoURL: data.photoURL || '',
    online: data.online || false,
    lastSeen: convertTimestamp(data.lastSeen),
    createdAt: convertTimestamp(data.createdAt) || new Date(),
  };
};

export const messageFromDoc = (doc: QueryDocumentSnapshot<DocumentData>): Message => {
  const data = doc.data();
  return {
    id: doc.id,
    conversationId: data.conversationId || '',
    senderId: data.senderId || '',
    receiverId: data.receiverId || '',
    text: data.text || '',
    imageURL: data.imageURL || null,
    timestamp: convertTimestamp(data.timestamp) || new Date(),
    seen: data.seen || false,
    edited: data.edited || false,
    deleted: data.deleted || false,
    reactions: data.reactions || {},
  };
};

export const conversationFromDoc = (doc: QueryDocumentSnapshot<DocumentData>): Conversation => {
  const data = doc.data();
  return {
    id: doc.id,
    participants: data.participants || [],
    lastMessage: data.lastMessage || '',
    lastMessageTimestamp: convertTimestamp(data.lastMessageTimestamp) || new Date(),
    lastMessageSenderId: data.lastMessageSenderId || '',
    unreadCount: data.unreadCount || {},
    updatedAt: convertTimestamp(data.updatedAt) || new Date(),
  };
};

export const generateConversationId = (userId1: string, userId2: string): string => {
  return [userId1, userId2].sort().join('_');
};
