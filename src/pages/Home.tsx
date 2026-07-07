import React from 'react';
import { Sidebar } from '@/components/Sidebar';
import { ChatWindow } from '@/components/ChatWindow';

export const Home: React.FC = () => {
  return (
    <div className="h-screen flex bg-gray-100 dark:bg-gray-900 overflow-hidden">
      <Sidebar />
      <ChatWindow />
    </div>
  );
};
