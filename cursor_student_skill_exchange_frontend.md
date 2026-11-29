# STUDENT SKILL EXCHANGE
# COMPLETE CLIENT-SERVER APPLICATION & LOCAL NETWORK IMPLEMENTATION

You are acting as a senior full-stack engineer, network architect, database engineer, and project maintainer.

Your task is to take ownership of the existing Student Skill Exchange project and transform it into a fully functional client-server application hosted entirely on my personal laptop.

This is an implementation task. You must inspect the existing codebase, modify files, implement the backend, configure networking, establish database persistence, test the application, and maintain technical documentation.

Do not simply provide suggestions or an implementation plan. Actually implement the project.

---

# 1. UNDERSTAND THE EXISTING PROJECT FIRST

The project already has an implemented React frontend.

Based on its existing development history:

- The application uses React and Vite.
- React Router is used for navigation.
- The application has mock student data.
- Demo authentication uses localStorage.
- Student profiles, skills, requests, messages, and scheduling have frontend implementations.
- The project has previously been committed to a Git branch.

Before making changes:

1. Inspect the complete workspace.
2. Read the existing source code.
3. Inspect package.json and dependencies.
4. Understand the existing frontend architecture.
5. Inspect the Git branch and commit history.
6. Identify all currently working functionality.
7. Identify which features still depend on localStorage or mock data.
8. Determine whether any backend implementation has already been started.
9. Read PROJECT_CONTEXT.md if it exists.

Do not recreate the frontend unnecessarily.

Preserve the existing UI, design system, components, routing, and working features.

Your primary responsibility is to evolve the existing application into a real client-server application.

# 2. THE MAIN OBJECTIVE: TURN MY LAPTOP INTO A SERVER

This is the most important requirement.

I want my personal laptop/computer to function as a mini server.

Instead of purchasing expensive cloud hosting or relying on an externally hosted database, the laptop itself must provide the infrastructure required to run this application.

The laptop should function as:

- Web server.
- Backend application server.
- Database server.
- Central data storage.
- Authentication server.
- API server.
- Communication endpoint for connected clients.

Other devices should be able to connect to the laptop and use the application.

The laptop must act as the central authority for application data and operations.

## 2.1 Intended architecture

Implement this architecture:

                    LAPTOP / HOST MACHINE
                   -----------------------
                   Student Skill Exchange
                   
                   Frontend Hosting
                   Node.js Backend
                   REST API
                   Database (SQLite)
                   Authentication
                   WebSocket Server
                   Network Management
                   
                   Local IP: 192.168.x.x
                   -----------------------
                              |
                         Wi-Fi / LAN
                              |
              ---------------------------------
              |               |               |
           Phone           Laptop 2         Desktop
           Client           Client          Client
              |               |               |
              ---------------------------------
                              |
                       Central Backend
                              |
                       Central Database

The laptop is the server.

All other devices are clients.

All clients communicate with the same backend and access the same database.

There must not be separate databases or independent application instances for each client.

# 3. IMPLEMENT A REAL LOCAL NETWORK CLIENT-SERVER SYSTEM

I want the application to behave like a small networked system.

This means the application must not merely work on localhost.

It must accept requests from other devices connected to the same local network.

## 3.1 Server networking

Configure the backend to listen on:

0.0.0.0

Do not bind the server exclusively to:

127.0.0.1

The server should be accessible through the host machine's local IPv4 address.

Example:

http://192.168.1.5:3000

The actual IP address must be detected dynamically.

Do not hardcode the example IP.

## 3.2 Client connectivity

When another device connects to the laptop:

1. The device opens the laptop's local network address.
2. The laptop serves the frontend.
3. The frontend communicates with the laptop's backend.
4. The backend processes requests.
5. The backend reads or modifies the central database.
6. The response is returned to the requesting device.
7. Other connected devices can retrieve the updated data.

Important:

Never use the client's localhost as the backend address.

Prefer serving the production frontend and backend through the same origin, using relative API paths such as:

/api/students
/api/requests
/api/messages
/api/sessions

This avoids unnecessary cross-origin configuration.

If separate development servers are needed, configure API proxying and environment variables properly.

## 3.3 Local network requirements

Implement:

- IPv4 address detection.
- Configurable server port.
- LAN-accessible server binding.
- Appropriate firewall guidance.
- Connection error handling.
- Server health endpoint.
- Network connectivity checks.
- Graceful server shutdown.

Do not expose the application publicly to the internet.

The default deployment should be restricted to the local network.

# 4. BUILD THE BACKEND

The frontend is already implemented.

Now replace mock application functionality with a real backend.

Use:

- Node.js.
- Express.js.
- SQLite.
- REST APIs.
- WebSockets or Socket.IO where real-time communication is required.

Use the existing frontend technology stack.

Do not unnecessarily replace React or Vite.

SQLite should run locally on the laptop and persist data in a dedicated database file.

Do not use an externally hosted database.

## 4.1 Backend architecture

Create a clean backend structure.

Suggested structure:

server/
  config/
  controllers/
  routes/
  middleware/
  services/
  database/
  sockets/
  utils/
  app.js
  server.js

Adapt this to the existing repository.

Separate routing, business logic, database access, validation, and authentication.

Do not put the entire backend inside one file.

# 5. DATABASE AND CENTRALIZED DATA STORAGE

The laptop must be the single source of truth.

Create a properly structured SQLite database.

Required entities:

- Users.
- Student Profiles.
- Skills.
- Student Teaching Skills.
- Student Learning Interests.
- Exchange Requests.
- Conversations.
- Messages.
- Learning Sessions.
- Ratings and Feedback.

Implement appropriate relationships, foreign keys, indexes, and constraints.

Requirements:

1. All application data must be stored on the laptop.
2. Data must survive browser refreshes.
3. Data must survive server restarts.
4. Data must survive system reboots.
5. Multiple clients must access the same records.
6. Concurrent operations must be handled safely.
7. Database transactions must be used where appropriate.
8. Existing mock data should be migrated into useful initial seed data where practical.

Do not delete existing user data.

Do not reset the database automatically when the application starts.

Implement database backup and recovery instructions.

# 6. IMPLEMENT REAL AUTHENTICATION

Replace mock authentication with backend authentication.

Implement:

- User registration.
- User login.
- Password hashing.
- Session management or secure token authentication.
- Logout.
- Protected API routes.
- User authorization.

Never store plain-text passwords.

Never expose authentication secrets to the frontend.

Use secure HTTP-only cookies where appropriate for the chosen deployment architecture.

Users must be able to log in from different devices and access their own accounts.

# 7. CONNECT ALL EXISTING FRONTEND MODULES TO THE BACKEND

Do not remove existing application modules.

Convert their data operations from mock/localStorage functionality into real API operations.

## 7.1 Student Profiles

- Create profiles.
- View profiles.
- Edit profiles.
- Retrieve student information from the database.

## 7.2 Skills

- Add teaching skills.
- Add learning interests.
- Edit skills.
- Delete skills.
- Retrieve skills from the server.

## 7.3 Skill Discovery

- Search students.
- Filter by category.
- Filter by availability.
- Filter by skill level.
- Calculate match percentages.
- Retrieve results from the backend.

## 7.4 Exchange Requests

- Create requests.
- Retrieve sent requests.
- Retrieve received requests.
- Accept requests.
- Reject requests.
- Track active exchanges.
- Mark exchanges completed.

## 7.5 Messaging

Implement actual communication between connected users.

Use WebSockets or Socket.IO for real-time messaging.

Requirements:

- Multiple users can communicate.
- Messages are delivered through the laptop server.
- Messages are stored in SQLite.
- Conversation history persists.
- Connected clients receive new messages.
- Disconnected clients can retrieve missed messages after reconnecting.

## 7.6 Scheduling

- Create learning sessions.
- Retrieve upcoming sessions.
- Modify session details.
- Cancel sessions.
- Update session status.

## 7.7 Ratings

- Submit ratings.
- Store feedback.
- Retrieve reviews.
- Calculate average ratings.

All these modules must use the central database.

# 8. MULTIPLE CLIENTS AND NETWORK SIMULATION

This is a particularly important part of the project.

I want to demonstrate that my laptop is functioning as a server and that multiple devices can communicate through it.

Implement genuine client-server communication rather than independent browser-local demonstrations.

## 8.1 Multiple-client functionality

The system should support:

- Multiple simultaneous users.
- Multiple browsers.
- Phones and computers.
- Different users logging in from different devices.
- Shared database records.
- Real-time messages.
- Shared exchange requests.
- Shared scheduling information.

For example:

1. Open Student Skill Exchange on the laptop.
2. Log in as Student A.
3. Open the application on a phone connected to the same Wi-Fi.
4. Log in as Student B.
5. Student B sends Student A an exchange request.
6. Student A should receive and see that request.
7. Student A accepts it.
8. Both users should see the updated exchange status.
9. Both users can communicate through the messaging module.

All operations must pass through the laptop server.

## 8.2 Server monitoring and network demonstration

Create a simple server/network status interface if appropriate to the existing application.

It should display:

- Server status.
- Server local IP address.
- Server port.
- Server uptime.
- Database connection status.
- Number of currently connected clients, when reliably tracked.
- Recent server activity.
- API health status.

This can be implemented as a small server information page or dashboard.

Do not expose sensitive server information to ordinary users.

Make this a useful demonstration of the client-server architecture for my BCA project presentation.

## 8.3 Important networking distinction

The goal is to simulate a small client-server network using a real local network.

Do not build a packet-level network simulator.

Do not pretend that independent localStorage sessions are connected clients.

The laptop must genuinely receive and process requests from other devices.

# 9. SERVER STARTUP AND MANAGEMENT

Make deployment straightforward.

I want to start the entire application with one command.

Implement:

- Frontend production build.
- Backend startup.
- Database initialization.
- LAN server binding.
- Graceful shutdown.

Provide commands such as:

npm run build
npm run start
npm run dev

Adapt the scripts to the existing project.

Create a convenient command or script that displays:

- Localhost URL.
- LAN access URL.
- Server port.
- Network interface information.

The application must not require manual source-code edits when the laptop's IP changes.

The production server should serve the frontend and API through the same host wherever practical.

# 10. SECURITY AND RELIABILITY

Implement sensible security for a locally hosted application.

- Validate incoming requests.
- Hash passwords.
- Protect authenticated routes.
- Restrict access to authorized users.
- Prevent unauthorized data modifications.
- Keep secrets in environment variables.
- Keep database files out of public frontend directories.
- Configure request limits and appropriate security middleware.
- Avoid unnecessary exposed ports.
- Handle database failures.
- Handle server shutdown safely.
- Implement backups.
- Handle concurrent requests properly.

Do not expose the database directly to client devices.

Do not expose the application publicly unless explicitly requested later.

# 11. FRONTEND REQUIREMENTS

Preserve the existing frontend.

Keep the existing:

- Color palette.
- Responsive layout.
- Dashboard.
- Landing page.
- Registration and login pages.
- Discover page.
- Student profiles.
- My Skills.
- Exchange Requests.
- Messages.
- Schedule.
- Ratings.
- Profile settings.

Improve the UI only where necessary.

Add loading states, API error messages, empty states, and connection status indicators.

Do not unnecessarily redesign the entire application.

Replace localStorage as the primary shared data source with backend APIs.

Local storage may still be used for non-sensitive UI preferences or temporary client-side state.

# 12. PERSISTENT PROJECT CONTEXT FILE

Create or maintain:

PROJECT_CONTEXT.md

This file is mandatory.

It must preserve the technical history and current state of the project across different AI coding sessions.

Read it before beginning work in every new session.

Maintain these sections:

## A. Project overview

- Project purpose.
- Main features.
- Technology stack.
- Current implementation status.

## B. Existing project history

- What existed before implementation.
- Existing frontend features.
- Previous changes.
- Important Git branches and commits.
- Existing architecture.

## C. Frontend architecture

- Pages.
- Components.
- Routing.
- API integration.
- State management.

## D. Backend architecture

- Server configuration.
- API routes.
- Controllers.
- Middleware.
- Authentication.
- WebSocket implementation.

## E. Database architecture

- Database technology.
- Database location.
- Tables and relationships.
- Initialization.
- Backup and recovery.

## F. Network architecture

- Host machine configuration.
- Local IPv4 detection.
- Listening address.
- Server port.
- LAN connectivity.
- Client-server communication.
- Firewall requirements.
- How devices connect.

## G. Implementation history

Record chronologically:

- Files created.
- Files modified.
- Features implemented.
- Bugs fixed.
- Dependencies changed.
- Database changes.
- Architectural decisions.
- Tests performed.

## H. Current status

Separate into:

- Completed and tested.
- Partially implemented.
- Not implemented.
- Known issues.

## I. Commands and deployment

Document installation, development, production startup, shutdown, testing, and LAN access.

## J. Next steps

Maintain an ordered list of unfinished tasks.

### Context file rules

- Read the context file before starting every session.
- Update it after meaningful changes.
- Record actual work, not planned work.
- Never mark untested features as completed.
- Preserve useful historical information.
- Record exact file locations and commands.
- Document important architectural decisions.
- Update the file before ending each session.

Another coding agent must be able to continue the project without relying on the previous conversation.

# 13. TESTING REQUIREMENTS

Do not finish merely because the code compiles.

Test the actual client-server architecture.

## Local testing

- Frontend loads.
- Backend starts.
- Database connects.
- Registration works.
- Login works.
- API requests work.
- All existing modules function.
- Data persists after refresh.
- Data persists after restarting the server.

## Network testing

Where hardware is available:

1. Start the server on the laptop.
2. Find the laptop's LAN IP.
3. Open the application using localhost.
4. Open the application using the LAN IP.
5. Connect a second device through the same Wi-Fi.
6. Register or log in as another user.
7. Perform operations between the two accounts.
8. Verify shared database updates.
9. Test messaging.
10. Disconnect and reconnect a client.
11. Verify data persistence.

If a physical second device is unavailable, perform multi-client tests using separate browser sessions and clearly document that physical LAN testing remains outstanding.

Never claim that physical LAN connectivity was verified if it was not.

# 14. IMPLEMENTATION WORKFLOW

Follow this order:

Phase 1: Inspect the existing project.

Phase 2: Read and update PROJECT_CONTEXT.md.

Phase 3: Preserve and verify the existing frontend.

Phase 4: Design the client-server architecture.

Phase 5: Implement the backend.

Phase 6: Implement SQLite database and persistence.

Phase 7: Implement authentication.

Phase 8: Integrate existing frontend modules with APIs.

Phase 9: Implement real-time communication.

Phase 10: Configure LAN access.

Phase 11: Implement server monitoring and network demonstration.

Phase 12: Test multiple clients.

Phase 13: Test production deployment.

Phase 14: Update PROJECT_CONTEXT.md.

Do not stop after preparing the implementation plan.

Implement each phase incrementally and verify it before moving forward.

# 15. FINAL DELIVERABLES

At completion, provide:

1. Completed application summary.
2. Frontend architecture.
3. Backend architecture.
4. Database schema.
5. Network architecture.
6. Files created and modified.
7. Dependencies added.
8. Installation instructions.
9. Exact server startup command.
10. Exact server shutdown command.
11. Instructions to find the laptop's local IP.
12. Instructions for connecting phones and other computers.
13. Database storage and backup location.
14. Security configuration.
15. Testing results.
16. Known limitations.
17. PROJECT_CONTEXT.md location.
18. Remaining work, if any.

# FINAL OBJECTIVE

Deliver a complete Student Skill Exchange client-server application.

My personal laptop must function as a mini server.

Other devices connected to the same local network must be able to access the application through the laptop's local IP address.

The laptop must process requests, manage authentication, store application data, and facilitate communication between clients.

All connected devices must use the same backend and database.

The application must work as a genuine small networked system, not simply as a frontend running independently on each device.

Avoid paid cloud infrastructure.

Preserve existing frontend functionality.

Maintain PROJECT_CONTEXT.md throughout development.

**Begin by inspecting the existing project and its Git history. Understand what has already been implemented before making changes. Then proceed with the actual implementation.**