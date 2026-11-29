# TeamUp 🤝

**TeamUp** is a full-stack platform for developers, designers, and creators to find teammates, join rooms, chat in real time, get AI-powered match recommendations, and discover hackathons/events — all in one place.

> Built as a **microservices architecture** with Docker Compose, an NGINX API Gateway, Neo4j graph-based matchmaking, and Socket.IO real-time chat.

---

## 📸 Features

| Feature | Description |
|---|---|
| 🔐 **Auth** | Register / Login with JWT, profile management, skill & domain tagging |
| 👥 **Friends** | Send / accept / decline friend requests, real-time notifications |
| 🏠 **Rooms** | Create and join topic/domain rooms, invite via link |
| 💬 **Real-time Chat** | Community room chat + personal DMs via Socket.IO |
| 🤖 **Matchmaking** | Hybrid Neo4j graph + Gemini vector-embedding recommendations |
| 🧠 **Personality Quiz** | Tag yourself (energy, planning, collaboration style) |
| 🗓️ **Events** | Hourly-scraped hackathons from Devfolio, Devpost, MLH, Unstop via Serper API + Gemini parsing |

---

## 🏗️ Architecture

```
Clients (Browser / Mobile)
         │
   NGINX API Gateway  :80
         │
 ┌───────┼───────────────────────────────────┐
 ▼       ▼           ▼           ▼           ▼
Auth   Room       Chat        Match-      Events
Svc    Svc        Svc +       making      Svc
:5001  :5002      Socket.IO   Svc         :5005
                  :5003       :5004
 │       │           │           │
 └───────┴───────────┴───────────┘
              │               │
         MongoDB Atlas     Neo4j AuraDB
```

### Services

| Service | Port | Responsibility |
|---|---|---|
| `auth-service` | 5001 | Register, login, profile CRUD, friends, Neo4j user sync, Gemini embeddings |
| `room-service` | 5002 | Create / join / leave rooms, Neo4j room-join sync |
| `chat-service` | 5003 | Socket.IO real-time events + REST message history |
| `matchmaking-service` | 5004 | Hybrid vector + graph similarity recommendations |
| `events-service` | 5005 | Hourly hackathon scraper (Serper + Unstop + Gemini) |
| `gateway` (NGINX) | 80 | Reverse proxy, path routing, WebSocket upgrade |
| `frontend` | 3000 | React + Vite SPA served via NGINX |

---

## 🛠️ Tech Stack

**Frontend**
- React 18, Vite, Tailwind CSS
- Socket.IO client

**Backend (each service)**
- Node.js + Express
- Mongoose (MongoDB Atlas)
- Neo4j Driver (AuraDB)
- JSON Web Tokens (JWT)

**AI / ML**
- Google Gemini `text-embedding-004` — user profile vector embeddings
- Google Gemini `gemini-1.5-flash` — event detail extraction (NLP)

**Infrastructure**
- Docker + Docker Compose
- NGINX (API Gateway + Frontend serving)
- Neo4j AuraDB (graph + vector index)
- MongoDB Atlas

**External APIs**
- [Serper](https://serper.dev) — Google search for hackathon results
- [Unstop](https://unstop.com) — Public hackathon listing API
- [Google Gemini](https://ai.google.dev) — Embeddings + LLM extraction

---

## 📁 Project Structure

```
Team-Up-1/
├── docker-compose.yml          # Orchestrates all services
├── .env                        # Root secrets (never commit!)
├── .env.example                # Template for environment variables
├── gateway/
│   └── nginx.conf              # NGINX reverse proxy config
├── Frontend/
│   ├── Dockerfile              # Multi-stage Vite build → NGINX serve
│   ├── nginx.conf              # SPA fallback routing
│   └── src/                   # React components & pages
├── services/
│   ├── auth-service/           # Auth, profile, friends
│   ├── room-service/           # Rooms & membership
│   ├── chat-service/           # Socket.IO + message REST API
│   ├── matchmaking-service/    # Neo4j hybrid recommendations
│   └── events-service/         # Hackathon scraper + cron job
└── Backend/                    # Original monolith (kept as reference)
```

Each service follows the same internal layout:
```
<service>/
├── server.js
├── Dockerfile
├── package.json
├── config/        # neo4j.js
├── controllers/
├── middleware/    # authMiddleware.js (JWT)
├── models/        # Mongoose schemas
├── routes/
└── services/      # sync, embedding, scraping logic
```

---

## ⚡ Getting Started

### Prerequisites
- [Docker Desktop](https://www.docker.com/products/docker-desktop/) installed and running
- Neo4j AuraDB instance **resumed** → [console.neo4j.io](https://console.neo4j.io)
- API keys ready (see `.env.example`)

### 1. Clone the repo

```bash
git clone https://github.com/your-username/Team-Up.git
cd Team-Up-1
```

### 2. Set up environment variables

```bash
cp .env.example .env
```

Fill in your keys in `.env`:

```env
MONGO_URI=mongodb+srv://<user>:<pass>@cluster.mongodb.net/authDB
JWT_SECRET=your_jwt_secret_here
GEMINI_API_KEY=your_gemini_key
NEO4J_URI=neo4j+s://xxxxxxxx.databases.neo4j.io
NEO4J_USER=neo4j
NEO4J_PASSWORD=your_neo4j_password
SERPER_API_KEY=your_serper_key
```

### 3. Run with Docker Compose

```bash
docker compose up --build
```

That's it. All 5 services, the gateway, and the frontend start together.

| URL | What you get |
|---|---|
| `http://localhost` | Frontend (React app) |
| `http://localhost/api/auth/...` | Auth Service |
| `http://localhost/api/rooms/...` | Room Service |
| `http://localhost/api/messages/...` | Chat Service (REST) |
| `http://localhost/api/matchmaking` | Matchmaking Service |
| `http://localhost/api/events/upcoming` | Events Service |
| `ws://localhost/socket.io/` | Real-time WebSocket |

### 4. Health checks

```bash
curl http://localhost/api/auth/healthz
curl http://localhost/api/rooms/healthz
# ... etc (all services expose /healthz)
```

---

## 🔌 API Reference (Quick)

### Auth Service `/api/auth`

| Method | Endpoint | Auth | Description |
|---|---|---|---|
| POST | `/register` | — | Register new user |
| POST | `/login` | — | Login, returns JWT |
| GET | `/profile` | ✅ | Get own profile |
| PUT | `/profile` | ✅ | Update profile / skills |
| DELETE | `/profile` | ✅ | Delete account |
| GET | `/users` | — | List all users |
| POST | `/friend-request` | — | Send friend request |
| POST | `/friend-request/accept` | — | Accept friend request |
| POST | `/friend-request/decline` | — | Decline friend request |
| GET | `/friends/:userId` | — | Get user's friends |

### Room Service `/api/rooms`

| Method | Endpoint | Description |
|---|---|---|
| POST | `/` | Create a room |
| GET | `/` | List all rooms |
| GET | `/:id` | Get room details + members |
| POST | `/join` | Join a room |
| POST | `/leave` | Leave a room |

### Chat Service `/api/messages`

| Method | Endpoint | Description |
|---|---|---|
| GET | `/community/:roomId` | Fetch community chat history |
| GET | `/personal/:userId/:otherId` | Fetch personal DM history |

### Matchmaking Service `/api/matchmaking`

| Method | Endpoint | Auth | Query Params |
|---|---|---|---|
| GET | `/` | ✅ | `?domains=AI,Web&skills=React,Node` |

Returns top 20 recommended users ranked by vector similarity + mutual friends + shared rooms.

### Events Service `/api/events`

| Method | Endpoint | Description |
|---|---|---|
| GET | `/upcoming` | List upcoming hackathons & events |

---

## 🔄 Real-time Events (Socket.IO)

Connect to `ws://localhost/socket.io/` (via the gateway).

| Emit | Payload | Effect |
|---|---|---|
| `join_room` | `roomId` | Subscribe to a room channel |
| `send_message` | `{room, sender, content, type, receiver?}` | Broadcast message |
| `send_friend_request` | `{fromUser, toId}` | Notify target user |
| `accept_friend_request` | `{fromId, toUser}` | Notify requester |

| Listen | Triggered when |
|---|---|
| `receive_message` | A message is sent in your room or DM |
| `notification` | Friend request / message notification arrives |
| `refresh_friends` | Friend request accepted — reload friend list |

---

## 🧠 How Matchmaking Works

1. **Hard filter** — candidates must share at least one domain or skill with you
2. **Graph score** — counts mutual friends and shared rooms in Neo4j
3. **Vector score** — cosine similarity between Gemini embeddings of user profiles (skills + domains + personality)
4. **Combined rank** — `(vectorScore × 10) + (mutualFriends × 2) + sharedRooms` → top 20 returned
5. **Profile hydration** — MongoDB fills in photos, personality, emails

Neo4j query uses `MERGE` for upserts. The vector index (`user_embedding`) is created on first boot by `auth-service`.

---

## 🌍 Environment Variables

| Variable | Used By | Description |
|---|---|---|
| `MONGO_URI` | All services | MongoDB Atlas connection string |
| `JWT_SECRET` | Auth, Matchmaking, Room | JWT signing secret |
| `GEMINI_API_KEY` | Auth, Events | Google Gemini API key |
| `NEO4J_URI` | Auth, Room, Matchmaking | Neo4j AuraDB bolt URI |
| `NEO4J_USER` | Auth, Room, Matchmaking | Neo4j username |
| `NEO4J_PASSWORD` | Auth, Room, Matchmaking | Neo4j password |
| `SERPER_API_KEY` | Events | Serper.dev API key for Google Search |

> All variables are defined once in the **root `.env`** and injected into every container by `docker-compose.yml`.

---

## 🚀 Deployment Notes

- **Stateless services** — no in-memory sessions, JWT only → scale horizontally
- **WebSockets** — use least-connections load balancing if running multiple chat-service pods
- **Neo4j AuraDB** — free tier pauses after inactivity; resume at [console.neo4j.io](https://console.neo4j.io)
- **Events cron** — runs hourly inside `events-service`, also fetches on boot
- **Frontend** — `VITE_API_URL` env var controls the API base URL for the built React app (defaults to same-origin via gateway)

---

## 🗺️ Roadmap

- [ ] Redis for session caching & Socket.IO adapter (multi-pod chat)
- [ ] Kafka event bus (user.created → Matching → Notification)
- [ ] Kubernetes Helm charts (HPA per service)
- [ ] GitHub OAuth / LinkedIn OAuth
- [ ] Team management service
- [ ] Notification service (email + push)
- [ ] Moderation service
- [ ] OpenSearch people search
- [ ] Reputation / peer review system

---

## 🤝 Contributing

1. Fork the repo
2. Create a feature branch (`git checkout -b feat/your-feature`)
3. Commit your changes (`git commit -m 'feat: add thing'`)
4. Push and open a Pull Request

---

## 📄 License

MIT © TeamUp Contributors
