import React, { createContext, useContext, useState, useEffect, useCallback, useRef } from 'react';
import {
  collection,
  doc,
  query as firestoreQuery,
  where,
  orderBy,
  limit,
  addDoc,
  updateDoc,
  deleteDoc,
  onSnapshot,
  getDocs,
  getDoc,
  serverTimestamp,
  Timestamp,
  writeBatch,
  startAfter,
  QueryDocumentSnapshot,
  DocumentData,
  setDoc,
} from 'firebase/firestore';
import { ref, uploadBytes, getDownloadURL } from 'firebase/storage';
import { db, storage } from '@/firebase/firebaseConfig';
import { useAuth } from './AuthContext';
import { ChatContextType, Conversation, ConversationWithUser, Message, User } from '@/types';
import {
  conversationFromDoc,
  messageFromDoc,
  userFromDoc,
  generateConversationId,
  convertTimestamp,
} from '@/utils/firebaseHelpers';
import { showNotification } from '@/utils/notifications';
import toast from 'react-hot-toast';

const ChatContext = createContext<ChatContextType | undefined>(undefined);

export const useChat = (): ChatContextType => {
  const context = useContext(ChatContext);
  if (!context) {
    throw new Error('useChat must be used within a ChatProvider');
  }
  return context;
};

const MESSAGES_PER_PAGE = 30;

export const ChatProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { currentUser } = useAuth();
  const [conversations, setConversations] = useState<ConversationWithUser[]>([]);
  const [activeConversation, setActiveConversation] = useState<ConversationWithUser | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [loading, setLoading] = useState(false);
  const [typingUsers, setTypingUsers] = useState<Record<string, boolean>>({});
  const [hasMoreMessages, setHasMoreMessages] = useState(true);

  const messagesEndRef = useRef<HTMLDivElement | null>(null);
  const lastMessageDoc = useRef<QueryDocumentSnapshot<DocumentData> | null>(null);
  const typingTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const unsubscribeConversations = useRef<(() => void) | null>(null);
  const unsubscribeMessages = useRef<(() => void) | null>(null);
  const unsubscribeTyping = useRef<(() => void) | null>(null);

  // Fetch conversations with real-time updates
  useEffect(() => {
    if (!currentUser) {
      setConversations([]);
      return;
    }

    const conversationsQuery = firestoreQuery(
      collection(db, 'conversations'),
      where('participants', 'array-contains', currentUser.uid),
      orderBy('updatedAt', 'desc')
    );

    unsubscribeConversations.current = onSnapshot(conversationsQuery, async (snapshot) => {
      const conversationsData: ConversationWithUser[] = [];

      for (const docSnapshot of snapshot.docs) {
        const conv = conversationFromDoc(docSnapshot);
        const otherUserId = conv.participants.find((id) => id !== currentUser.uid);

        if (otherUserId) {
          const userDoc = await getDoc(doc(db, 'users', otherUserId));
          if (userDoc.exists()) {
            const otherUser = userFromDoc(userDoc);
            conversationsData.push({
              ...conv,
              otherUser,
              unreadForCurrentUser: conv.unreadCount[currentUser.uid] || 0,
            });
          }
        }
      }

      setConversations(conversationsData);
    });

    return () => {
      if (unsubscribeConversations.current) {
        unsubscribeConversations.current();
      }
    };
  }, [currentUser]);

  // Fetch messages for active conversation
  useEffect(() => {
    if (!currentUser || !activeConversation) {
      setMessages([]);
      setHasMoreMessages(true);
      lastMessageDoc.current = null;
      return;
    }

    const messagesQuery = firestoreQuery(
      collection(db, 'messages'),
      where('conversationId', '==', activeConversation.id),
      orderBy('timestamp', 'desc'),
      limit(MESSAGES_PER_PAGE)
    );

    unsubscribeMessages.current = onSnapshot(messagesQuery, (snapshot) => {
      const messagesData = snapshot.docs.map(messageFromDoc).reverse();
      setMessages(messagesData);

      if (snapshot.docs.length > 0) {
        lastMessageDoc.current = snapshot.docs[snapshot.docs.length - 1];
      }

      setHasMoreMessages(snapshot.docs.length === MESSAGES_PER_PAGE);

      // Mark messages as seen
      snapshot.docs.forEach(async (docSnapshot) => {
        const message = messageFromDoc(docSnapshot);
        if (message.receiverId === currentUser.uid && !message.seen) {
          await updateDoc(doc(db, 'messages', docSnapshot.id), { seen: true });
        }
      });
    });

    // Subscribe to typing indicators
    const typingRef = doc(db, 'typing', activeConversation.id);
    unsubscribeTyping.current = onSnapshot(typingRef, (docSnapshot) => {
      if (docSnapshot.exists()) {
        const data = docSnapshot.data();
        const otherUserId = activeConversation.participants.find((id) => id !== currentUser.uid);
        if (otherUserId && data[otherUserId]) {
          setTypingUsers({ [otherUserId]: data[otherUserId] });
        } else {
          setTypingUsers({});
        }
      }
    });

    return () => {
      if (unsubscribeMessages.current) unsubscribeMessages.current();
      if (unsubscribeTyping.current) unsubscribeTyping.current();
    };
  }, [currentUser, activeConversation]);

  const sendMessage = async (text: string, imageFile?: File | null): Promise<void> => {
    if (!currentUser || !activeConversation) return;

    try {
      let imageURL = null;
      if (imageFile) {
        const storageRef = ref(storage, `messages/${activeConversation.id}/${Date.now()}_${imageFile.name}`);
        await uploadBytes(storageRef, imageFile);
        imageURL = await getDownloadURL(storageRef);
      }

      const otherUserId = activeConversation.participants.find((id) => id !== currentUser.uid);
      if (!otherUserId) return;

      const batch = writeBatch(db);

      const messageRef = doc(collection(db, 'messages'));
      batch.set(messageRef, {
        conversationId: activeConversation.id,
        senderId: currentUser.uid,
        receiverId: otherUserId,
        text: text.trim(),
        imageURL,
        timestamp: serverTimestamp(),
        seen: false,
        edited: false,
        deleted: false,
        reactions: {},
      });

      const conversationRef = doc(db, 'conversations', activeConversation.id);
      batch.update(conversationRef, {
        lastMessage: text.trim() || (imageURL ? 'Sent an image' : ''),
        lastMessageTimestamp: serverTimestamp(),
        lastMessageSenderId: currentUser.uid,
        [`unreadCount.${otherUserId}`]: (activeConversation.unreadCount[otherUserId] || 0) + 1,
        updatedAt: serverTimestamp(),
      });

      await batch.commit();
    } catch (error: any) {
      toast.error('Failed to send message');
      throw error;
    }
  };

  const deleteMessage = async (messageId: string): Promise<void> => {
    try {
      await updateDoc(doc(db, 'messages', messageId), {
        deleted: true,
        text: 'This message was deleted',
      });
      toast.success('Message deleted');
    } catch (error: any) {
      toast.error('Failed to delete message');
      throw error;
    }
  };

  const editMessage = async (messageId: string, newText: string): Promise<void> => {
    try {
      await updateDoc(doc(db, 'messages', messageId), {
        text: newText,
        edited: true,
      });
      toast.success('Message edited');
    } catch (error: any) {
      toast.error('Failed to edit message');
      throw error;
    }
  };

  const reactToMessage = async (messageId: string, emoji: string): Promise<void> => {
    if (!currentUser) return;

    try {
      const messageRef = doc(db, 'messages', messageId);
      const messageDoc = await getDoc(messageRef);

      if (!messageDoc.exists()) return;

      const data = messageDoc.data();
      const reactions = data.reactions || {};
      const userReactions = reactions[emoji] || [];

      if (userReactions.includes(currentUser.uid)) {
        // Remove reaction
        await updateDoc(messageRef, {
          [`reactions.${emoji}`]: userReactions.filter((id: string) => id !== currentUser.uid),
        });
      } else {
        // Add reaction
        await updateDoc(messageRef, {
          [`reactions.${emoji}`]: [...userReactions, currentUser.uid],
        });
      }
    } catch (error: any) {
      toast.error('Failed to react to message');
      throw error;
    }
  };

  const searchUsers = async (searchTerm: string): Promise<User[]> => {
    const normalizedSearchTerm = searchTerm.trim().toLowerCase();
    if (!normalizedSearchTerm || !currentUser) return [];

    try {
      const usersRef = collection(db, 'users');
      const nameQuery = firestoreQuery(
        usersRef,
        where('nameLower', '>=', normalizedSearchTerm),
        where('nameLower', '<=', normalizedSearchTerm + '\uf8ff'),
        limit(10)
      );
      const emailQuery = firestoreQuery(
        usersRef,
        where('emailLower', '>=', normalizedSearchTerm),
        where('emailLower', '<=', normalizedSearchTerm + '\uf8ff'),
        limit(10)
      );

      const [nameSnapshot, emailSnapshot] = await Promise.all([
        getDocs(nameQuery),
        getDocs(emailQuery),
      ]);

      const users = new Map<string, User>();

      nameSnapshot.docs.forEach((doc) => {
        if (doc.id !== currentUser.uid) {
          users.set(doc.id, userFromDoc(doc));
        }
      });

      emailSnapshot.docs.forEach((doc) => {
        if (doc.id !== currentUser.uid) {
          users.set(doc.id, userFromDoc(doc));
        }
      });

      if (users.size > 0) {
        return Array.from(users.values());
      }

      const allUsersSnapshot = await getDocs(usersRef);
      allUsersSnapshot.docs.forEach((doc) => {
        const user = userFromDoc(doc);
        const name = user.name.toLowerCase();
        const email = user.email.toLowerCase();

        if (
          doc.id !== currentUser.uid &&
          (name.includes(normalizedSearchTerm) || email.includes(normalizedSearchTerm))
        ) {
          users.set(doc.id, user);
        }
      });

      return Array.from(users.values()).slice(0, 10);
    } catch (error) {
      console.error('Error searching users:', error);
      toast.error('Failed to search users');
      return [];
    }
  };

  const startConversation = async (userId: string): Promise<string> => {
    if (!currentUser) throw new Error('Not authenticated');

    const conversationId = generateConversationId(currentUser.uid, userId);
    const conversationRef = doc(db, 'conversations', conversationId);
    const conversationDoc = await getDoc(conversationRef);

    if (!conversationDoc.exists()) {
      await setDoc(conversationRef, {
        participants: [currentUser.uid, userId],
        lastMessage: '',
        lastMessageTimestamp: serverTimestamp(),
        lastMessageSenderId: '',
        unreadCount: { [currentUser.uid]: 0, [userId]: 0 },
        updatedAt: serverTimestamp(),
      });
    }

    return conversationId;
  };

  const setTyping = async (isTyping: boolean): Promise<void> => {
    if (!currentUser || !activeConversation) return;

    try {
      const typingRef = doc(db, 'typing', activeConversation.id);
      await setDoc(typingRef, {
        [currentUser.uid]: isTyping,
      }, { merge: true });

      if (typingTimeoutRef.current) {
        clearTimeout(typingTimeoutRef.current);
      }

      if (isTyping) {
        typingTimeoutRef.current = setTimeout(() => {
          setTyping(false);
        }, 3000);
      }
    } catch (error) {
      console.error('Error setting typing status:', error);
    }
  };

  const loadMoreMessages = async (): Promise<void> => {
    if (!activeConversation || !lastMessageDoc.current) return;

    try {
      const messagesQuery = firestoreQuery(
        collection(db, 'messages'),
        where('conversationId', '==', activeConversation.id),
        orderBy('timestamp', 'desc'),
        startAfter(lastMessageDoc.current),
        limit(MESSAGES_PER_PAGE)
      );

      const snapshot = await getDocs(messagesQuery);
      const newMessages = snapshot.docs.map(messageFromDoc).reverse();

      setMessages((prev) => [...newMessages, ...prev]);

      if (snapshot.docs.length > 0) {
        lastMessageDoc.current = snapshot.docs[snapshot.docs.length - 1];
      }

      setHasMoreMessages(snapshot.docs.length === MESSAGES_PER_PAGE);
    } catch (error) {
      toast.error('Failed to load more messages');
    }
  };

  const value: ChatContextType = {
    conversations,
    activeConversation,
    messages,
    loading,
    sendMessage,
    deleteMessage,
    editMessage,
    reactToMessage,
    setActiveConversation,
    searchUsers,
    startConversation,
    typingUsers,
    setTyping,
    hasMoreMessages,
    loadMoreMessages,
  };

  return (
    <ChatContext.Provider value={value}>
      {children}
    </ChatContext.Provider>
  );
};
