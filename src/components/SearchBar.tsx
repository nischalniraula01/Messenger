import React, { useState, useRef, useEffect } from 'react';
import { FiSearch, FiX, FiUserPlus } from 'react-icons/fi';
import { useChat } from '@/context/ChatContext';
import { User } from '@/types';
import { LoadingSpinner } from './LoadingSpinner';

export const SearchBar: React.FC = () => {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<User[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [showResults, setShowResults] = useState(false);
  const { searchUsers, startConversation, setActiveConversation } = useChat();
  const searchRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (searchRef.current && !searchRef.current.contains(event.target as Node)) {
        setShowResults(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  useEffect(() => {
    const timeoutId = setTimeout(async () => {
      if (query.trim().length >= 2) {
        setIsSearching(true);
        const users = await searchUsers(query);
        setResults(users);
        setShowResults(true);
        setIsSearching(false);
      } else {
        setResults([]);
        setShowResults(false);
      }
    }, 300);

    return () => clearTimeout(timeoutId);
  }, [query, searchUsers]);

  const handleSelectUser = async (user: User) => {
    const conversationId = await startConversation(user.uid);
    const conversation = {
      id: conversationId,
      participants: [user.uid],
      lastMessage: '',
      lastMessageTimestamp: new Date(),
      lastMessageSenderId: '',
      unreadCount: {},
      updatedAt: new Date(),
      otherUser: user,
      unreadForCurrentUser: 0,
    };
    setActiveConversation(conversation);
    setQuery('');
    setShowResults(false);
  };

  const clearSearch = () => {
    setQuery('');
    setResults([]);
    setShowResults(false);
  };

  return (
    <div ref={searchRef} className="relative">
      <div className="flex items-center bg-gray-100 dark:bg-gray-700 rounded-full px-4 py-2 mx-4 mb-4">
        <FiSearch className="w-5 h-5 text-gray-500 dark:text-gray-400" />
        <input
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search users..."
          className="flex-1 bg-transparent ml-2 outline-none text-gray-900 dark:text-white placeholder-gray-500 dark:placeholder-gray-400"
        />
        {query && (
          <button onClick={clearSearch} className="p-1 hover:bg-gray-200 dark:hover:bg-gray-600 rounded-full">
            <FiX className="w-4 h-4 text-gray-500 dark:text-gray-400" />
          </button>
        )}
      </div>

      {showResults && (
        <div className="absolute top-full left-4 right-4 bg-white dark:bg-gray-800 rounded-lg shadow-lg border border-gray-200 dark:border-gray-700 z-50 max-h-80 overflow-y-auto">
          {isSearching ? (
            <div className="p-4 flex justify-center">
              <LoadingSpinner size="small" />
            </div>
          ) : results.length > 0 ? (
            results.map((user) => (
              <button
                key={user.uid}
                onClick={() => handleSelectUser(user)}
                className="w-full flex items-center p-3 hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors"
              >
                <img
                  src={user.photoURL || '/default-avatar.png'}
                  alt={user.name}
                  className="w-10 h-10 rounded-full object-cover"
                />
                <div className="ml-3 text-left flex-1">
                  <p className="font-medium text-gray-900 dark:text-white">{user.name}</p>
                  <p className="text-sm text-gray-500 dark:text-gray-400">{user.email}</p>
                </div>
                <FiUserPlus className="w-5 h-5 text-messenger-blue" />
              </button>
            ))
          ) : (
            <div className="p-4 text-center text-gray-500 dark:text-gray-400">
              No users found
            </div>
          )}
        </div>
      )}
    </div>
  );
};
