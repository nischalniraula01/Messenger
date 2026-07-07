import React, { useState, useRef } from 'react';
import { FiEdit2, FiTrash2, FiSmile, FiCheck} from 'react-icons/fi';
import { Message, User } from '@/types';
import { useAuth } from '@/context/AuthContext';
import { useChat } from '@/context/ChatContext';
import { formatMessageTime } from '@/utils/notifications';
import EmojiPicker from 'emoji-picker-react';

interface MessageBubbleProps {
  message: Message;
  otherUser: User;
}

export const MessageBubble: React.FC<MessageBubbleProps> = ({ message, otherUser }) => {
  const { currentUser } = useAuth();
  const { deleteMessage, editMessage, reactToMessage } = useChat();
  const [isEditing, setIsEditing] = useState(false);
  const [editText, setEditText] = useState(message.text);
  const [showEmojiPicker, setShowEmojiPicker] = useState(false);
  const [showActions, setShowActions] = useState(false);
  const isOwn = message.senderId === currentUser?.uid;
  const emojiPickerRef = useRef<HTMLDivElement>(null);

  const handleEdit = () => {
    if (editText.trim() && editText !== message.text) {
      editMessage(message.id, editText.trim());
    }
    setIsEditing(false);
  };

  const handleReaction = (emoji: string) => {
    reactToMessage(message.id, emoji);
    setShowEmojiPicker(false);
  };

  const getStatusIcon = () => {
    if (!isOwn) return null;
    if (message.seen) return <FiCheck className="w-4 h-4 text-blue-500" />;
    return <FiCheck className="w-4 h-4 text-gray-400" />;
  };

  const reactionEntries = Object.entries(message.reactions || {}).filter(
    ([, users]) => users.length > 0
  );

  return (
    <div
      className={`flex ${isOwn ? 'justify-end' : 'justify-start'} mb-4 group`}
      onMouseEnter={() => setShowActions(true)}
      onMouseLeave={() => setShowActions(false)}
    >
      <div className={`max-w-[70%] ${isOwn ? 'order-2' : 'order-1'}`}>
        {/* Reactions */}
        {reactionEntries.length > 0 && (
          <div className={`flex gap-1 mb-1 ${isOwn ? 'justify-end' : 'justify-start'}`}>
            {reactionEntries.map(([emoji, users]) => (
              <button
                key={emoji}
                onClick={() => handleReaction(emoji)}
                className="bg-white dark:bg-gray-700 border border-gray-200 dark:border-gray-600 rounded-full px-2 py-0.5 text-xs hover:scale-110 transition-transform"
              >
                {emoji} {users.length}
              </button>
            ))}
          </div>
        )}

        <div
          className={`relative px-4 py-2 rounded-2xl ${
            isOwn
              ? 'bg-messenger-blue text-white rounded-br-md'
              : 'bg-gray-100 dark:bg-gray-700 text-gray-900 dark:text-white rounded-bl-md'
          }`}
        >
          {/* Actions */}
          {showActions && !message.deleted && (
            <div
              className={`absolute ${isOwn ? 'left-0 -translate-x-full' : 'right-0 translate-x-full'} top-0 flex gap-1 p-1`}
            >
              <button
                onClick={() => setShowEmojiPicker(!showEmojiPicker)}
                className="p-1 hover:bg-gray-200 dark:hover:bg-gray-600 rounded-full"
              >
                <FiSmile className="w-4 h-4 text-gray-500" />
              </button>
              {isOwn && (
                <>
                  <button
                    onClick={() => setIsEditing(true)}
                    className="p-1 hover:bg-gray-200 dark:hover:bg-gray-600 rounded-full"
                  >
                    <FiEdit2 className="w-4 h-4 text-gray-500" />
                  </button>
                  <button
                    onClick={() => deleteMessage(message.id)}
                    className="p-1 hover:bg-gray-200 dark:hover:bg-gray-600 rounded-full"
                  >
                    <FiTrash2 className="w-4 h-4 text-red-500" />
                  </button>
                </>
              )}
            </div>
          )}

          {/* Emoji Picker */}
          {showEmojiPicker && (
            <div
              ref={emojiPickerRef}
              className={`absolute ${isOwn ? 'left-0' : 'right-0'} bottom-full mb-2 z-50`}
            >
              <EmojiPicker
                onEmojiClick={(emojiData) => handleReaction(emojiData.emoji)}
                width={280}
                height={350}
              />
            </div>
          )}

          {/* Message Content */}
          {isEditing ? (
            <div className="flex items-center gap-2">
              <input
                type="text"
                value={editText}
                onChange={(e) => setEditText(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && handleEdit()}
                className="bg-white/20 text-white px-2 py-1 rounded outline-none"
                autoFocus
              />
              <button onClick={handleEdit} className="text-white hover:text-gray-200">
                <FiCheck className="w-4 h-4" />
              </button>
            </div>
          ) : (
            <>
              {message.imageURL && (
                <img
                  src={message.imageURL}
                  alt="Shared image"
                  className="max-w-full rounded-lg mb-2 cursor-pointer hover:opacity-90 transition-opacity"
                  onClick={() => window.open(message.imageURL!, '_blank')}
                />
              )}
              <p className={`text-sm ${message.deleted ? 'italic opacity-60' : ''}`}>
                {message.text}
              </p>
              {message.edited && !message.deleted && (
                <span className="text-xs opacity-70"> (edited)</span>
              )}
            </>
          )}

          {/* Timestamp & Status */}
          <div className={`flex items-center gap-1 mt-1 ${isOwn ? 'justify-end' : 'justify-start'}`}>
            <span className={`text-xs ${isOwn ? 'text-blue-100' : 'text-gray-500 dark:text-gray-400'}`}>
              {formatMessageTime(message.timestamp)}
            </span>
            {getStatusIcon()}
          </div>
        </div>
      </div>
    </div>
  );
};
