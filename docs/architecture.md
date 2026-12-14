# OctoFit Tracker architecture

OctoFit Tracker is a three-tier application for a school fitness program. The starter code includes API contracts and intentionally incomplete implementation points so you can use GitHub Copilot agent mode in a test-driven loop.

![Three-tier OctoFit architecture](../.github/images/octofit-architecture.svg)

## Tier boundaries

- **Presentation tier**: React 19, Vite, React Router, Bootstrap, and a shared API client in `octofit-tracker/frontend/src`.
- **Logic tier**: Express and TypeScript routes/services in `octofit-tracker/backend/src` expose `/api/*` behavior on port `8000`.
- **Data tier**: Mongoose models and seed data in `octofit-tracker/backend/src/models` and `src/scripts/seed.ts` persist to MongoDB on port `27017`.

## Ports and environment rules

- MongoDB: `27017`
- Express API: `8000`
- Vite frontend: `5173`
- The browser calls relative `/api` paths. Vite proxies them to `http://localhost:8000`, so the unauthenticated API port stays private in Codespaces. `VITE_API_BASE_URL` can override the base URL.

## API contract

| Capability | Method and path | Expected behavior |
| --- | --- | --- |
| Activity tracking | `GET /api/activities`, `POST /api/activities` | List and create valid activity records. POST accepts `userId`, `teamId`, `type`, and `minutes`; `userId` and `teamId` must be well-formed IDs for an existing user and team; otherwise respond with a deliberate 4xx (never a 500 from a cast error). A created activity stores the submitted `user`, `team`, `type`, and `minutes` plus computed `points` and `occurredAt`. |
| Teams | `GET /api/teams`, `POST /api/teams` | List and create teams with members. Created and listed teams keep the submitted `name` and `mascot`. Reject a team without a name with `400`. |
| Leaderboard | `GET /api/leaderboard` | Return teams ordered by the sum of their activity points, highest first. Each entry has `teamName`, `totalPoints`, and a 1-based `rank`. |
| Workout suggestions | `GET /api/workouts/suggestions/:userEmail` | Recommend workouts from recent activity patterns for the matching seeded user's email address. The first suggestion's `focus` matches that user's goal or recent activity, with a `reason` explaining why. An email with no matching user returns a deliberate 4xx (for example, `404`). |

## Implementation decisions

Record your plan here before editing code.

- Presentation tier decision: Keep the React pages focused on presentation and call the API through the shared frontend client. Use the existing relative `/api` routes and Vite proxy; each page must expose accessible loading, empty, and error states and render returned API data rather than hard-coded fixtures.
- Logic tier decision: Keep Express route handlers thin. Put input validation, database lookups, and business rules in service functions; return deliberate 4xx responses for invalid input, malformed or missing references, and unknown users rather than leaking database cast errors as 500 responses.
- Data tier decision: Enforce required fields and valid values in Mongoose schemas, including relationship references and default empty team-member arrays. Keep demo seeding idempotent with upserts, preserve unrelated records, and remove a seeded user's membership from a previous team when that user is moved.
- Activity tracking approach: Accept `userId`, `teamId`, `type`, and positive `minutes`; validate both IDs and confirm the referenced user and team exist before writing. Store the corresponding references, activity type, minutes, creation time, and computed points. Use one point per minute, consistent with the seeded and contract-test activity records.
- Team management approach: Require a name and mascot, default omitted members to an empty array, and store member IDs as user references. Reject invalid team input with a 4xx response.
- Leaderboard approach: Sum persisted activity points per team, return each team's name and total, order totals descending with a deterministic tie-break, and assign ranks starting at 1.
- Workout suggestions approach: Find the user by email and return a 4xx response when no user matches. Prefer a workout matching the user's fitness goal, use recent activity as a fallback or tie-break, and include a reason tied to the goal or activity pattern.

## Test plan

Run the focused contract tests while implementing, then run both builds and the full backend suite before considering the tier complete. The initial failing tests are the expected red baseline; record the failures, then use these checks to confirm the implementation addresses them:

- `npm run test:data --prefix octofit-tracker/backend`: checks required model fields, defaults, references, and safe, idempotent seeding. Failures point to schema constraints or fixture reconciliation/preservation.
- `npm run test:api --prefix octofit-tracker/backend`: checks activity and team validation/creation, leaderboard aggregation and ordering, and user-specific workout suggestions. Failures point to route/service behavior, persistence, or response contract mismatches.
- `npm test --prefix octofit-tracker/backend`: runs the complete backend regression suite, including both data and API contracts. Any failure means a backend contract or regression remains unresolved.
- `npm test --prefix octofit-tracker/frontend`: checks API-driven rendering, workout request selection, and accessible loading, empty, and error states on each page. Failures point to presentation behavior, API-client use, or accessibility-state handling.
- `npm run build --prefix octofit-tracker/backend`: type-checks the backend; failures indicate TypeScript or backend integration errors.
- `npm run build --prefix octofit-tracker/frontend`: type-checks and bundles the frontend; failures indicate TypeScript, import, or Vite build errors.
