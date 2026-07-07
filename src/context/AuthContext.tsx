import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import {
  onAuthStateChanged,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  signInWithPopup,
  GoogleAuthProvider,
  signOut,
  sendPasswordResetEmail,
  updateProfile,
  User as FirebaseUser,
} from 'firebase/auth';
import { ref, uploadBytes, getDownloadURL } from 'firebase/storage';
import { doc, getDoc, setDoc, updateDoc, serverTimestamp } from 'firebase/firestore';
import { auth, db, storage } from '@/firebase/firebaseConfig';
import { AuthContextType, User, UserProfile } from '@/types';
import { userFromDoc, updateUserOnlineStatus } from '@/utils/firebaseHelpers';
import toast from 'react-hot-toast';

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const useAuth = (): AuthContextType => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  const fetchUserData = useCallback(async (firebaseUser: FirebaseUser): Promise<User | null> => {
    try {
      const userRef = doc(db, 'users', firebaseUser.uid);
      const userDoc = await getDoc(userRef);
      if (userDoc.exists()) {
        return userFromDoc(userDoc);
      }

      await setDoc(userRef, {
        name: firebaseUser.displayName || 'User',
        nameLower: (firebaseUser.displayName || 'User').toLowerCase(),
        email: firebaseUser.email || '',
        emailLower: (firebaseUser.email || '').toLowerCase(),
        photoURL: firebaseUser.photoURL || '',
        online: true,
        lastSeen: serverTimestamp(),
        createdAt: serverTimestamp(),
      });

      const createdUserDoc = await getDoc(userRef);
      return createdUserDoc.exists() ? userFromDoc(createdUserDoc) : null;
    } catch (error) {
      console.error('Error fetching user data:', error);
      return null;
    }
  }, []);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      if (firebaseUser) {
        const userData = await fetchUserData(firebaseUser);
        if (userData) {
          setCurrentUser(userData);
          await updateUserOnlineStatus(firebaseUser.uid, true);
        } else {
          setCurrentUser(null);
        }
      } else {
        setCurrentUser(null);
      }
      setLoading(false);
    });

    const handleBeforeUnload = () => {
      if (auth.currentUser) {
        updateUserOnlineStatus(auth.currentUser.uid, false);
      }
    };

    window.addEventListener('beforeunload', handleBeforeUnload);

    return () => {
      unsubscribe();
      window.removeEventListener('beforeunload', handleBeforeUnload);
    };
  }, [fetchUserData]);

  const login = async (email: string, password: string): Promise<void> => {
    try {
      const result = await signInWithEmailAndPassword(auth, email, password);
      await updateUserOnlineStatus(result.user.uid, true);
      toast.success('Welcome back!');
    } catch (error: any) {
      toast.error(error.message || 'Login failed');
      throw error;
    }
  };

  const register = async (name: string, email: string, password: string, photoFile: File | null): Promise<void> => {
    try {
      const result = await createUserWithEmailAndPassword(auth, email, password);
      const { user } = result;

      let photoURL = '';
      if (photoFile) {
        const storageRef = ref(storage, `profile_images/${user.uid}`);
        await uploadBytes(storageRef, photoFile);
        photoURL = await getDownloadURL(storageRef);
      }

      await updateProfile(user, { displayName: name, photoURL: photoURL || undefined });

      await setDoc(doc(db, 'users', user.uid), {
        name,
        nameLower: name.toLowerCase(),
        email,
        emailLower: email.toLowerCase(),
        photoURL,
        online: true,
        lastSeen: serverTimestamp(),
        createdAt: serverTimestamp(),
      });

      toast.success('Account created successfully!');
    } catch (error: any) {
      toast.error(error.message || 'Registration failed');
      throw error;
    }
  };

  const logout = async (): Promise<void> => {
    try {
      if (auth.currentUser) {
        await updateUserOnlineStatus(auth.currentUser.uid, false);
      }
      await signOut(auth);
      setCurrentUser(null);
      toast.success('Logged out successfully');
    } catch (error: any) {
      toast.error(error.message || 'Logout failed');
      throw error;
    }
  };

  const googleSignIn = async (): Promise<void> => {
    try {
      const provider = new GoogleAuthProvider();
      const result = await signInWithPopup(auth, provider);
      const { user } = result;

      const userDoc = await getDoc(doc(db, 'users', user.uid));
      if (!userDoc.exists()) {
        await setDoc(doc(db, 'users', user.uid), {
          name: user.displayName || 'User',
          nameLower: (user.displayName || 'User').toLowerCase(),
          email: user.email,
          emailLower: (user.email || '').toLowerCase(),
          photoURL: user.photoURL || '',
          online: true,
          lastSeen: serverTimestamp(),
          createdAt: serverTimestamp(),
        });
      } else {
        await updateUserOnlineStatus(user.uid, true);
      }

      const userData = await fetchUserData(user);
      setCurrentUser(userData);

      toast.success('Welcome!');
    } catch (error: any) {
      toast.error(error.message || 'Google sign-in failed');
      throw error;
    }
  };

  const resetPassword = async (email: string): Promise<void> => {
    try {
      await sendPasswordResetEmail(auth, email);
      toast.success('Password reset email sent!');
    } catch (error: any) {
      toast.error(error.message || 'Failed to send reset email');
      throw error;
    }
  };

  const updateUserProfile = async (data: Partial<UserProfile>): Promise<void> => {
    try {
      const user = auth.currentUser;
      if (!user) throw new Error('No user logged in');

      let photoURL = data.photoURL;

      if (data.photoFile) {
        const storageRef = ref(storage, `profile_images/${user.uid}_${Date.now()}`);
        await uploadBytes(storageRef, data.photoFile);
        photoURL = await getDownloadURL(storageRef);
      }

      await updateProfile(user, {
        displayName: data.displayName || user.displayName,
        photoURL: photoURL || user.photoURL,
      });

      await updateDoc(doc(db, 'users', user.uid), {
        name: data.displayName || user.displayName,
        nameLower: (data.displayName || user.displayName || '').toLowerCase(),
        photoURL: photoURL || user.photoURL,
        updatedAt: serverTimestamp(),
      });

      const updatedDoc = await getDoc(doc(db, 'users', user.uid));
      if (updatedDoc.exists()) {
        setCurrentUser(userFromDoc(updatedDoc));
      }

      toast.success('Profile updated successfully!');
    } catch (error: any) {
      toast.error(error.message || 'Failed to update profile');
      throw error;
    }
  };

  const value: AuthContextType = {
    currentUser,
    loading,
    login,
    register,
    logout,
    googleSignIn,
    resetPassword,
    updateUserProfile,
  };

  return (
    <AuthContext.Provider value={value}>
      {!loading && children}
    </AuthContext.Provider>
  );
};
