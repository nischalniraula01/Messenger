import React from 'react';
import { User } from '@/types';
import { formatLastSeen } from '@/utils/notifications';

interface UserCardProps {
  user: User;
  isActive?: boolean;
  lastMessage?: string;
  timestamp?: Date;
  unreadCount?: number;
  onClick?: () => void;
}

export const UserCard: React.FC<UserCardProps> = ({
  user,
  isActive = false,
  lastMessage,
  timestamp,
  unreadCount = 0,
  onClick,
}) => {
  return (
    <button
      onClick={onClick}
      className={`w-full flex items-center p-3 hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors ${
        isActive ? 'bg-blue-50 dark:bg-blue-900/20' : ''
      }`}
    >
      <div className="relative">
        <img
          src={user.photoURL || '/default-avatar.png'}
          alt={user.name}
          className="w-12 h-12 rounded-full object-cover"
        />
        {user.online ? (
          <span className="absolute bottom-0 right-0 w-3 h-3 bg-green-500 border-2 border-white dark:border-gray-800 rounded-full" />
        ) : (
          <span className="absolute bottom-0 right-0 w-3 h-3 bg-gray-400 border-2 border-white dark:border-gray-800 rounded-full" />
        )}
      </div>
      <div className="ml-3 flex-1 text-left min-w-0">
        <div className="flex items-center justify-between">
          <p className="font-medium text-gray-900 dark:text-white truncate">{user.name}</p>
          {timestamp && (
            <span className="text-xs text-gray-500 dark:text-gray-400 ml-2">
              {formatLastSeen(timestamp)}
            </span>
          )}
        </div>
        <div className="flex items-center justify-between">
          <p className="text-sm text-gray-500 dark:text-gray-400 truncate">
            {lastMessage || (user.online ? 'Online' : formatLastSeen(user.lastSeen))}
          </p>
          {unreadCount > 0 && (
            <span className="ml-2 bg-messenger-blue text-white text-xs font-bold rounded-full w-5 h-5 flex items-center justify-center">
              {unreadCount}
            </span>
          )}
        </div>
      </div>
    </button>
  );
};
