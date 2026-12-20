# Thoughts List 💭

### Think. Share. Connect.

Thoughts List is a modern social platform built to give people a place to share their ideas, express themselves, and connect through conversation.

Users can create an account, publish thoughts, interact with other people, follow profiles, and participate in discussions through comments and likes.

The project was built to explore full-stack web development, authentication, real-time database interactions, responsive UI design, and modern React development.

**Live Application:** [Visit Thoughts List](https://zingy-conkies-81e555.netlify.app/)

---

## Features

### User Authentication
- Google authentication with Firebase.
- Email and password registration and login.
- Individual user accounts and profiles.

### Social Feed
- Public feed displaying community thoughts.
- Search thoughts by content or username.
- Sort posts by newest or oldest.
- Following feed to see posts from followed users.
- Paginated feed loading for improved performance.

### Thought Management
- Create, edit, and delete thoughts.
- 280-character post limit.
- Individual pages for each thought.
- Comment on posts and participate in discussions.

### Social Interactions
- Like and unlike thoughts.
- Follow and unfollow users.
- Live follower and following counts.
- Notifications for new followers, likes, and comments.
- Unread notification indicators.

### User Profiles
- Public user profiles.
- Custom usernames and biographies.
- Profile picture support through image URLs.
- Profile editing.
- Account creation dates.

### User Experience
- Responsive design for desktop, tablet, and mobile.
- Light and dark mode.
- Custom navigation and interactive components.
- Consistent styling and reusable UI components.
- Fallback profile images for unavailable avatar URLs.

---

## Technology Stack

| Technology | Purpose |
|---|---|
| Next.js | React framework and application routing |
| React | Component-based user interface |
| JavaScript | Application logic |
| Tailwind CSS | Responsive styling |
| Firebase Authentication | User authentication |
| Cloud Firestore | Database and application data |
| React Firebase Hooks | Firebase authentication state |
| Next Themes | Light and dark theme management |
| React Icons | Interface icons |
| React Toastify | User feedback and notifications |
| Netlify | Application deployment |
| Git & GitHub | Version control and source management |

---

## Application Architecture

The application uses the Next.js Pages Router and Firebase as its backend infrastructure.

### Database Structure

The Firestore database is organized around the following collections:

- `users` — User profiles and account information.
- `posts` — User-created thoughts and comments.
- `follows` — Relationships between users.
- `likes` — Individual post likes.
- `notifications` — User activity notifications.

### Authentication Flow

Firebase Authentication handles account registration and login. Authenticated users can create and manage their own content, interact with other users, and access personalized features.

### Data Management

Cloud Firestore stores application data and supports real-time updates where needed, including the main feed and notification experience. Other data, such as profile and dashboard information, is fetched when needed to reduce persistent database listeners.

---

## Getting Started

Follow these instructions to run the project locally.

### Prerequisites

- Node.js
- npm
- Git
- A Firebase project

### 1. Clone the repository

```bash
git clone https://github.com/xDenzelB/thoughts-list.git
```

### 2. Navigate into the project

```bash
cd thoughts-list
```

### 3. Install dependencies

```bash
npm install
```

### 4. Configure Firebase

Create a `.env.local` file in the root directory and add your Firebase configuration:

```env
NEXT_PUBLIC_API_KEY=your_api_key
NEXT_PUBLIC_AUTH_DOMAIN=your_auth_domain
NEXT_PUBLIC_PROJECT_ID=your_project_id
NEXT_PUBLIC_STORAGE_BUCKET=your_storage_bucket
NEXT_PUBLIC_MESSAGING_SENDER_ID=your_messaging_sender_id
NEXT_PUBLIC_APP_ID=your_app_id
```

Make sure these values come from your Firebase project settings.

**Important:** Never commit your `.env.local` file or private credentials to GitHub.

### 5. Start the development server

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

---

## Project Goals & Learning

Thoughts List was developed as a hands-on project to strengthen practical full-stack development skills.

Key areas explored throughout development:

- Building reusable React components.
- Managing application state and authentication.
- Integrating Firebase Authentication and Cloud Firestore.
- Implementing CRUD functionality.
- Designing database relationships for social interactions.
- Developing notification systems.
- Implementing pagination and reducing unnecessary database listeners.
- Creating responsive interfaces with Tailwind CSS.
- Managing application themes.
- Debugging and resolving production build issues.
- Deploying and maintaining a production application.

The project emphasizes building practical features while maintaining a clean, maintainable, and scalable codebase.

---

## Future Improvements

Potential features and improvements include:

- Direct messaging between users.
- Image uploads and Firebase Storage integration.
- Enhanced profile customization.
- Improved notification preferences.
- Additional feed personalization.
- Expanded search and discovery functionality.
- Further performance and accessibility improvements.

---

## Author

**Denzel Bartolaba**

Full-stack development enthusiast interested in building practical, user-focused applications and exploring modern web technologies.

- GitHub: [@xDenzelB](https://github.com/xDenzelB)
- Portfolio: [denzelbartolaba.com](https://denzelbartolaba.com)

---

## License

This project is currently available for demonstration and portfolio purposes. No formal open-source license has been specified.

---

**Built with curiosity, creativity, and a love for development.** 💭
