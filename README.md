# Student Skill Exchange

A peer-to-peer campus platform that enables students to exchange knowledge and learn new skills without monetary transactions.

Students can connect with peers who possess the skills they want to learn and offer their own expertise in return, creating a collaborative learning environment.

## Overview

Student Skill Exchange is designed to make peer-to-peer learning easier within a campus community. Instead of paying for courses or tutoring, students can teach one another by exchanging their knowledge and abilities.

The application uses a centralized client-server architecture. A personal computer acts as the host server, allowing multiple devices connected to the same Wi-Fi network or LAN to access the platform and share data through a common backend and database.

## Features

### Student Management
- Student registration and authentication
- Login and demo login
- Profile creation and management
- Manage personal information and learning preferences

### Skill Management
- Add, edit, and remove skills offered for teaching
- Maintain a list of skills interested in learning
- Categorize skills by subject and proficiency level

### Skill Discovery
- Search for students based on skills
- Filter by category, availability, and proficiency level
- Discover potential learning partners
- Match scoring to identify relevant student connections

### Skill Exchange Requests
- Send and receive exchange requests
- Accept or reject incoming requests
- Track active and completed exchanges
- Mark exchanges as completed

### Real-Time Messaging
- Peer-to-peer messaging
- Persistent conversation history
- Real-time communication using WebSockets

### Learning Sessions
- Schedule learning sessions with other students
- Modify existing sessions
- Update session status
- Cancel scheduled sessions

### Ratings and Feedback
- Rate completed learning exchanges
- Provide feedback about learning experiences
- Dynamically calculate average student ratings

### Server and Network Monitoring
- Monitor server availability
- Display network connection status
- Demonstrate communication between multiple LAN-connected devices
- Centralized data management through the host machine

## Technology Stack

| Component | Technologies |
|---|---|
| Frontend | React 19, Vite 8 |
| Routing | React Router DOM 7 |
| Styling | CSS |
| Icons | Lucide React |
| Backend | Node.js, Express |
| Database | SQLite |
| Real-Time Communication | Socket.IO |
| Security | Helmet, HTTP-only cookies |
| Configuration | Dotenv |

## System Architecture

The application follows a centralized client-server architecture.

- **Client:** React-based frontend accessed through a web browser.
- **Server:** Node.js and Express backend running on the host computer.
- **Database:** SQLite database stored locally on the host machine.
- **Communication:** REST APIs for application operations and Socket.IO for real-time communication.
- **Network:** Other devices connect to the host computer using its local Wi-Fi or LAN IP address.

### Network Architecture

```text
          Host Computer
          (Main Server)
                |
        Node.js + Express
                |
          SQLite Database
                |
       -------------------
       |        |        |
     Laptop   Mobile   Desktop
     Client   Client   Client
       |        |        |
       -------------------
          Local Wi-Fi
             / LAN
```

All connected devices communicate with the same backend server. This ensures that user accounts, skill exchanges, messages, and other application data remain centralized.

## Installation and Setup

### Prerequisites

- Node.js (v24 or compatible version)
- npm
- Git

### 1. Clone the repository

```bash
git clone <repository-url>
cd student-skill-exchange
```

### 2. Install dependencies

```bash
npm install
```

### 3. Configure environment variables

Create a `.env` file using the provided `.env.example` template.

Configure the required server settings, including the port and authentication secrets.

### 4. Start the development server

```bash
npm run dev
```

### 5. Access the application

Open the local development URL displayed in the terminal.

To access the application from another device connected to the same network, use the host computer's local IP address and the configured port.

> Note: The final startup commands and LAN deployment configuration are subject to the backend implementation and verification.

## Database

The application is designed to use SQLite as its centralized database.

The planned database architecture includes normalized tables for:

- Students
- Skills
- Student teaching skills
- Student learning interests
- Exchange requests
- Conversations
- Messages
- Learning sessions
- Ratings and feedback
- Authentication sessions

SQLite WAL mode is intended to support concurrent database access from multiple connected clients.

## Project Structure

The project uses a modular architecture.

```text
student-skill-exchange/
│
├── public/
│
├── src/
│   ├── components/
│   ├── context/
│   ├── data/
│   ├── pages/
│   ├── utils/
│   ├── App.jsx
│   ├── main.jsx
│   └── index.css
│
├── server/
│   ├── config/
│   ├── controllers/
│   ├── database/
│   ├── middleware/
│   ├── routes/
│   ├── services/
│   ├── sockets/
│   ├── utils/
│   ├── app.js
│   └── server.js
│
├── .env.example
├── .gitignore
├── package.json
├── vite.config.js
└── README.md
```

*Note: This represents the intended project architecture. Directory and file availability may change as development progresses.*

## Security

The planned backend security measures include:

- Password hashing
- HTTP-only authentication cookies
- Protected API routes
- Request validation
- Security headers using Helmet
- Server-side authorization

## Current Development Status

The project is being developed in multiple stages.

| Component | Status |
|---|---|
| Frontend UI | Completed |
| Application routing | Completed |
| Dashboard and profile interfaces | Completed |
| Skill discovery interface | Completed |
| Exchange request interface | Completed |
| Messaging interface | UI implemented |
| Scheduling interface | UI implemented |
| Ratings interface | UI implemented |
| Express backend | In progress |
| SQLite integration | In progress |
| Authentication and authorization | In progress |
| Real-time communication | In progress |
| LAN connectivity | In progress |
| Server monitoring | Pending |
| Production deployment | Pending |

## Project Objective

The primary objective is to create a practical peer-to-peer learning platform while demonstrating full-stack application development, database management, real-time communication, and local network deployment.

The project also demonstrates how a personal computer can function as a centralized server, allowing multiple devices to interact with a shared application without relying on paid cloud hosting.

## Future Improvements

- Improve server monitoring and network diagnostics.
- Implement automated database backups.
- Strengthen authentication and session management.
- Improve multi-device synchronization.
- Add additional skill categories and matching improvements.
- Implement production-ready deployment and security configurations.

---

**Student Skill Exchange — Learn Together. Teach Together. Grow Together.**