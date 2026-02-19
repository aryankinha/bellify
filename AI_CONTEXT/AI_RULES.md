# AI Rules & Architectural Guardrails

**Strictly follow these rules when generating code or suggesting changes.**

## 1. Architecture Constraints
- **NO Microservices**: Keep all backend logic in the single monolithic Express app (`backend/src/`).
- **NO Multiple Servers**: Do not introduce load balancers, separate worker servers, or Redis.
- **Single Database**: Use MongoDB for all data persistence.
- **NO WebSockets**: The app uses REST API only. Do not introduce Socket.io or similar.
- **Audio Pipeline**: YouTube search via API → yt-dlp download → static file serving. Do not change this pipeline.

## 2. Coding Standards
- **Clean Code**: Write readable, maintainable code with comments where necessary.
- **Modularization**:
    - Backend: Use Controllers, Routes, Models, Middleware, Services separation.
    - Mobile: Use Reusable Components, Hooks, Contexts, and Services. Do not dump logic in screen files.
- **Async/Await**: Always use `async/await` for asynchronous operations.
- **Error Handling**: Use try/catch with Toast notifications on mobile; use `next(error)` pattern in backend controllers.
- **Optimistic Updates**: Mobile uses optimistic UI updates for library add/remove with rollback on error.

## 3. Technology Stack Strictness
- **Backend**: Node.js + Express + Mongoose — CommonJS (`require`/`module.exports`).
- **Mobile**: Expo SDK 54 + React Native — ES Modules (`import`/`export`).
- **HTTP Client (Mobile)**: Use native `fetch` API. Do NOT introduce Axios on mobile.
- **Audio**: Use `expo-audio` only. Do NOT introduce `react-native-track-player` or `expo-av`.
- **Styling**: Use `StyleSheet.create` in React Native. Avoid inline styles.
- **Password Hashing**: Use `bcrypt`. Do not switch to `bcryptjs`.
- **Email**: Use Brevo API for transactional emails. Do not introduce other email services.

## 4. State Management
- **Keep it Simple**: Use React Context (AuthContext, LibraryContext, AudioContext).
- Do not introduce Redux, MobX, Zustand, or React Query unless explicitly requested.
- **Cleanup Pattern**: Providers register cleanup callbacks with AuthContext for logout orchestration.

## 5. API Response Format
Always maintain the standard response format:
```json
{ "success": true|false, "message": "...", "data": { ... } }
```

## 6. Filesystem Modifications
- **Safety**: Do not delete files without explicit confirmation.
- **Structure**: Respect the existing folder structure (`AI_CONTEXT/MOBILE_STRUCTURE.md`).
- **Audio Storage**: Files stored at `storage/audio/<firstLetter>/<videoId>.m4a`.

## 7. Context Awareness
- **Single Source of Truth**: Always refer to `AI_CONTEXT/` folder before asking architectural questions.
- **Update Documentation**: If a significant change is made, update the relevant file in `AI_CONTEXT/`.
- **Song Duration**: Stored as formatted string (e.g. `"4:13"`), NOT as seconds.
- **Song Identity**: Use `videoId` (YouTube video ID) as the primary identifier for songs across all collections.

## 8. URL Handling
- Always use `sanitizeUrl()` and `sanitizeSong()` from `config.js` when handling URLs from the backend.
- `streamUrl` is computed at API response time, not stored in the database.
- `BASE_URL` in backend `.env` must match `PRODUCTION_API_URL` in mobile `config.js`.
