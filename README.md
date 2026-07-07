# Messenger Clone

A complete real-time messaging application built with React, TypeScript, and Firebase. Features a modern UI inspired by Facebook Messenger with dark/light mode support, real-time messaging, image sharing, typing indicators, read receipts, and more.

## Features

### Authentication
- Email/password registration and login
- Google Sign-In integration
- Password reset functionality
- Profile image upload during registration

### Real-Time Chat
- Instant text messaging with real-time updates
- Image sharing with Firebase Storage
- Typing indicators
- Read receipts (Sent, Delivered, Seen)
- Message editing and deletion
- Emoji reactions on messages
- Emoji picker integration

### UI/UX
- Dark and light mode toggle
- Responsive design (mobile-friendly)
- Facebook Messenger-inspired interface
- Beautiful chat bubbles
- Loading skeletons and spinners
- Empty states
- Toast notifications
- Smooth animations

### User Management
- User search by name or email
- Online/offline status indicators
- Last seen timestamps
- Profile management page
- Profile picture updates

### Security
- Protected routes for authenticated users
- Firebase Authentication
- Firestore security rules
- Storage security rules
- Input validation and error handling

## Tech Stack

- **Frontend**: React 18, TypeScript, Vite
- **Styling**: Tailwind CSS, React Icons
- **Backend**: Firebase
  - Authentication
  - Cloud Firestore (real-time database)
  - Firebase Storage (image uploads)
  - Firebase Hosting (deployment)
- **State Management**: React Context API
- **Routing**: React Router DOM
- **Additional**: Emoji Picker React, Date-fns, React Hot Toast

## Project Structure

```
messenger-clone/
├── src/
│   ├── components/
│   │   ├── ChatWindow.tsx
│   │   ├── MessageBubble.tsx
│   │   ├── Sidebar.tsx
│   │   ├── UserCard.tsx
│   │   ├── SearchBar.tsx
│   │   ├── LoadingSpinner.tsx
│   │   └── EmptyState.tsx
│   ├── pages/
│   │   ├── Login.tsx
│   │   ├── Register.tsx
│   │   ├── Home.tsx
│   │   └── Profile.tsx
│   ├── context/
│   │   ├── AuthContext.tsx
│   │   ├── ChatContext.tsx
│   │   └── ThemeContext.tsx
│   ├── routes/
│   │   └── ProtectedRoute.tsx
│   ├── types/
│   │   └── index.ts
│   ├── utils/
│   │   ├── firebaseHelpers.ts
│   │   └── notifications.ts
│   ├── firebase/
│   │   └── firebaseConfig.ts
│   ├── App.tsx
│   ├── main.tsx
│   └── index.css
├── firebase.json
├── firestore.rules
├── storage.rules
├── firestore.indexes.json
├── .env.example
├── index.html
├── package.json
├── tsconfig.json
├── vite.config.ts
├── tailwind.config.js
└── postcss.config.js
```

## Getting Started

### Prerequisites
- Node.js 18+ and npm
- Firebase project (free tier)

### 1. Clone and Install

```bash
git clone <repository-url>
cd messenger-clone
npm install
```

### 2. Firebase Setup

1. Go to [Firebase Console](https://console.firebase.google.com/)
2. Create a new project
3. Enable Authentication (Email/Password and Google)
4. Create a Firestore database
5. Enable Firebase Storage
6. Get your Firebase configuration from Project Settings

### 3. Environment Variables

Copy `.env.example` to `.env` and fill in your Firebase credentials:

```bash
cp .env.example .env
```

Edit `.env`:

```env
VITE_FIREBASE_API_KEY=your_api_key
VITE_FIREBASE_AUTH_DOMAIN=your_project.firebaseapp.com
VITE_FIREBASE_PROJECT_ID=your_project_id
VITE_FIREBASE_STORAGE_BUCKET=your_project.appspot.com
VITE_FIREBASE_MESSAGING_SENDER_ID=123456789
VITE_FIREBASE_APP_ID=1:123456789:web:abcdef
```

### 4. Deploy Firebase Rules

```bash
# Install Firebase CLI if not already installed
npm install -g firebase-tools

# Login to Firebase
firebase login

# Initialize Firebase (select Firestore, Storage, and Hosting)
firebase init

# Deploy rules and indexes
firebase deploy --only firestore:rules
firebase deploy --only firestore:indexes
firebase deploy --only storage:rules
```

### 5. Run Development Server

```bash
npm run dev
```

The app will be available at `http://localhost:5173`

### 6. Build for Production

```bash
npm run build
```

### 7. Deploy to Firebase Hosting

```bash
firebase deploy --only hosting
```

## Firestore Database Structure

### Users Collection
```
users/{userId}
  - name: string
  - email: string
  - photoURL: string
  - online: boolean
  - lastSeen: timestamp
  - createdAt: timestamp
```

### Conversations Collection
```
conversations/{conversationId}
  - participants: string[] (user IDs)
  - lastMessage: string
  - lastMessageTimestamp: timestamp
  - lastMessageSenderId: string
  - unreadCount: { [userId]: number }
  - updatedAt: timestamp
```

### Messages Collection
```
messages/{messageId}
  - conversationId: string
  - senderId: string
  - receiverId: string
  - text: string
  - imageURL: string | null
  - timestamp: timestamp
  - seen: boolean
  - edited: boolean
  - deleted: boolean
  - reactions: { [emoji]: string[] }
```

### Typing Collection
```
typing/{conversationId}
  - [userId]: boolean
```

## Security Rules

The included security rules ensure:
- Only authenticated users can access the database
- Users can only read/write their own profile data
- Messages are only accessible to conversation participants
- Message edits are restricted to the sender
- Storage access is controlled by user ID and conversation membership

## Available Scripts

| Script | Description |
|--------|-------------|
| `npm run dev` | Start development server |
| `npm run build` | Build for production |
| `npm run preview` | Preview production build |

## Key Features Implementation

### Real-Time Messaging
Uses Firestore `onSnapshot` listeners for instant message delivery and updates.

### Online Status
Updates user `online` status on login/logout and uses `beforeunload` event for page close detection.

### Typing Indicators
Uses a separate `typing` collection with 3-second timeout to show "User is typing..." status.

### Image Sharing
Uploads images to Firebase Storage, stores the download URL in Firestore messages.

### Dark Mode
Uses Tailwind CSS `dark:` modifiers and `class` strategy for theme switching with localStorage persistence.

### Search
Performs case-insensitive prefix search on user names and emails using Firestore queries.

## Browser Support

- Chrome 90+
- Firefox 88+
- Safari 14+
- Edge 90+

## License

MIT License - feel free to use this project for personal or commercial purposes.

## Contributing

Contributions are welcome! Please feel free to submit a Pull Request.
