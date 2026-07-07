import React from 'react';
import { FiLogOut, FiMoon, FiSun, FiSettings } from 'react-icons/fi';
import { useAuth } from '@/context/AuthContext';
import { useChat } from '@/context/ChatContext';
import { useTheme } from '@/context/ThemeContext';
import { SearchBar } from './SearchBar';
import { UserCard } from './UserCard';
import { LoadingSpinner } from './LoadingSpinner';
import { Link } from 'react-router-dom';

export const Sidebar: React.FC = () => {
  const { currentUser, logout } = useAuth();
  const { conversations, activeConversation, setActiveConversation } = useChat();
  const { theme, toggleTheme } = useTheme();

  return (
    <div className="w-full md:w-80 lg:w-96 bg-white dark:bg-gray-800 border-r border-gray-200 dark:border-gray-700 flex flex-col h-full">
      {/* Header */}
      <div className="p-4 border-b border-gray-200 dark:border-gray-700">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center">
            <img
              src={currentUser?.photoURL || '/default-avatar.png'}
              alt="Profile"
              className="w-10 h-10 rounded-full object-cover"
            />
            <div className="ml-3">
              <p className="font-semibold text-gray-900 dark:text-white">{currentUser?.name}</p>
              <p className="text-xs text-green-500">Active now</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={toggleTheme}
              className="p-2 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-full transition-colors"
            >
              {theme === 'dark' ? (
                <FiSun className="w-5 h-5 text-yellow-500" />
              ) : (
                <FiMoon className="w-5 h-5 text-gray-600" />
              )}
            </button>
            <Link
              to="/profile"
              className="p-2 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-full transition-colors"
            >
              <FiSettings className="w-5 h-5 text-gray-600 dark:text-gray-400" />
            </Link>
            <button
              onClick={logout}
              className="p-2 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-full transition-colors"
            >
              <FiLogOut className="w-5 h-5 text-red-500" />
            </button>
          </div>
        </div>
        <SearchBar />
      </div>

      {/* Conversations List */}
      <div className="flex-1 overflow-y-auto">
        <h3 className="px-4 py-2 text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider">
          Messages
        </h3>
        {conversations.length === 0 ? (
          <div className="p-4 text-center text-gray-500 dark:text-gray-400">
            No conversations yet. Search for users to start chatting.
          </div>
        ) : (
          conversations.map((conversation) => (
            <UserCard
              key={conversation.id}
              user={conversation.otherUser}
              isActive={activeConversation?.id === conversation.id}
              lastMessage={conversation.lastMessage}
              timestamp={conversation.lastMessageTimestamp}
              unreadCount={conversation.unreadForCurrentUser}
              onClick={() => setActiveConversation(conversation)}
            />
          ))
        )}
      </div>
    </div>
  );
};
