# COSMOS AI · Beyond the Known Universe

An interactive astronomy portfolio project. Open Cosmos-AI.html in a modern desktop browser for a standalone demo or run the source for accounts and optional Gemini. The standalone file embeds all textures and fonts. It never calls the API. Browser storage for local files varies by browser.

## Quick start

Use Node 22.12+ or Node 24. In the extracted cosmos directory run

    npm ci
    npm run build
    npm start

Visit http://localhost:3000. No credentials required. For hot reload run npm run dev in a second terminal and visit http://localhost:5173. The Vite proxy expects the server on port 3000.

- npm test starts a temporary API on port 3456 and tests authentication, invalid credentials, profile updates, content and chat fallback.
- npm run offline rebuilds dist and creates Cosmos-AI.html. A large bundle warning is expected because the standalone export uses a single script.
- main.jsx contains React routes, UI and Zustand state. Globe.jsx renders the Three.js globe using React Three Fiber and custom GLSL. style.css controls the layouts. data.js supplies the catalog and local answers. public contains textures. server.js serves dist and the Express API. offline.js embeds the assets.

## Explore

Drag a globe, use the left and right arrow keys to switch planets, or open the planet name to read and save it. Use the menu for Compare, Quiz, Dashboard and account pages. The orbit diagram supports tilt, speed and pause. Orbital periods and sizes in the animation are illustrative. Rocket Lab is a countdown animation. The gallery uses texture maps. The offline assistant uses keyword matching and a small built-in catalog.

## Optional services

Copy .env.example to .env. Never commit credentials. The demo profile persists in the browser separately from accounts. Server accounts use memory until a MongoDB URI is supplied. Restarting a memory server clears those accounts. Sign-in tokens stay in page memory and expire after two hours. Reloading returns to demo mode.

- MONGODB_URI points to MongoDB Atlas. When enabled set JWT_SECRET to a random secret of at least 32 characters. Generate one with node -e "console.log(require('crypto').randomBytes(48).toString('hex'))".
- GEMINI_API_KEY enables server-side Gemini. Set GEMINI_MODEL to a model available to your account. The server sends the question and up to four prior exchanges to Gemini. Errors fall back to the local guide.
- PORT defaults to 3000. CLIENT_ORIGIN sets the permitted frontend origin. GET /api/health reports service configuration.
- GET /api/planets, /api/universe, /api/missions and /api/gallery list entries. Append a slug to read one. POST /api/auth/register and /api/auth/login return a bearer token. GET /api/auth/me and GET or PATCH /api/user/profile require it. POST /api/ai/chat accepts q and optional history.

## Deployment

For a single Render web service use npm ci && npm run build and npm start. Set the server variables above. For a separate Vercel frontend use the Vite preset with output dist and set VITE_API_URL to the HTTPS backend origin without a trailing slash. Set CLIENT_ORIGIN on Render to the exact Vercel origin. Only put the public API origin in frontend variables. Routes use URL hashes. Verify /api/health, registration and sign-in after deploying.

## Scope and verification

Local production build and API smoke tests passed. Chromium was used to inspect desktop and phone layouts. No hosted deployment or live Atlas or Gemini test was performed. Before public use add stronger abuse controls for paid chat, account recovery, session renewal, token revocation and more browser tests. Quiz scores are client reported. The current version has a 3D globe viewer and a schematic orbit view. A continuous scroll-controlled space flight, full 3D orbital simulation, advanced rocket staging, multiple chat threads and a larger science catalog remain future work.

## Credits

Planet, star, Moon, cloud and night maps from [Solar System Scope](https://www.solarsystemscope.com/textures/) under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Displayed with custom lighting, scaling and cropping. Inter and Space Grotesk licenses are included.
