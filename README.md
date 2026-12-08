# SwiftParcel — Set A, Batch B1, 24CE029

Courier booking and tracking practical built with React/Vite, Express, MongoDB/Mongoose. Collections are named exactly `Customer`, `Hub`, and `Parcel`.

## Run locally

1. Install Node.js 20.19+ and run `npm install` at the repository root.
2. Copy `backend/.env.example` to `backend/.env`. Set `MONGODB_URI` to your Atlas connection string and `JWT_SECRET` to a random value of at least 32 characters. In Atlas, allow your current IP and create the database user used in the URI.
3. Copy `frontend/.env.example` to `frontend/.env`. The default API URL is `http://localhost:5000`.
4. Run `npm run seed -w backend` to create three hubs, including one closed hub.
5. In separate terminals run `npm run dev:backend` and `npm run dev:frontend`. Open `http://localhost:5173`.

On PowerShell installations that block `npm.ps1`, use `npm.cmd` in the commands above.

To create the one admin account, set `ADMIN_EMAIL` and `ADMIN_PASSWORD` (12+ characters) in the ignored `backend/.env`, then run `npm run create-admin -w backend`. Re-running this updates that same admin's password. A partial unique index on `Customer.role` allows only one admin record. The admin dashboard is at `/agent`; select a pickup hub to see its parcels and move statuses forward, or use **Add pickup point** to create another operational hub. Customers see new pickup points on their next page load and parcel status changes on the next automatic refresh (every 10 seconds).

`npm run build` builds the frontend. `npm test` runs the backend logic checks. Never commit either real `.env` file.

Register creates only a customer account, even if a role is sent. Name is limited to letters and spaces; phone requires exactly 10 digits. For an agent demonstration, register an account, then use Atlas/Compass to set that `Customer` document's `role` to `agent` and log in again. Password hashes remain unchanged.

## API

| Method | Path | Access | Purpose |
|---|---|---|---|
| POST | `/api/auth/register` | Public | Register customer |
| POST | `/api/auth/login` | Public | Login, one hour JWT |
| GET | `/api/hubs` | Public | List hubs, 60 second cache |
| POST | `/api/hubs` | Admin | Add an operational pickup point |
| PATCH | `/api/hubs/:id` | Agent/Admin | Set `isOperational` |
| POST | `/api/parcels` | Customer | Book parcel |
| GET | `/api/parcels/my` | Customer | List own parcels |
| GET | `/api/parcels/manage?originHubId=...` | Agent/Admin | List parcels from one pickup hub |
| PATCH | `/api/parcels/:id/cancel` | Owner | Cancel booked parcel |
| PATCH | `/api/parcels/:id/status` | Agent/Admin | Move to next status |

Protected endpoints require `Authorization: Bearer <token>`. JSON bodies are required for POST/PATCH. Example booking body: `{"originHubId":"<hub ObjectId>","destinationCity":"Surat","weightKg":2,"serviceType":"express"}`. The server ignores any client charge and calculates ₹135 for this example.

The API reaches **Richardson Maturity Model Level 2**: resources have distinct URLs and HTTP methods/status codes are used for operations. It does not publish hypermedia controls, so it does not reach Level 3.

## Performance evidence

AgentPanel is imported with `React.lazy` and `Suspense`. Record the main bundle sizes from builds before and after the lazy change below, and attach the build and Slow 3G Network screenshots to the report. The current build generates a separate `AgentPanel` chunk.

| Build | Main JS size |
|---|---:|
| Before lazy loading (eager import) | 282.13 kB (89.21 kB gzip) |
| After lazy loading | 277.06 kB (88.22 kB gzip) |

The lazy build also creates a 6.29 kB AgentPanel chunk (2.49 kB gzip). Its code downloads only on navigation to `/agent`.

The live integration client made three GET `/api/hubs` requests immediately after agent hub updates (MISS), each followed by an immediate repeat (HIT). These are client wall-clock times from Node `fetch`, not Postman measurements. `X-Cache` identified every response.

| Sample | MISS (ms) | HIT (ms) |
|---|---:|---:|
| 1 | 133 | 1 |
| 2 | 168 | 2 |
| 3 | 189 | 2 |
| Average | 163 | 2 |

Interpretation: cache hits were much faster than Atlas reads in this run because the hub list was returned from process memory.

The booking event is emitted after the 201 response finishes. The request logger should print `POST /api/parcels 201 ...ms` before `NOTIFY DONE ...`, around two seconds later. Capture this console output for the report.

## Scaling analysis

With three API instances, each `node-cache` stores a different hub list. An update invalidates only one instance, so other instances can serve stale data until TTL expiry. Replace it with Redis and shared invalidation. The in-process EventEmitter delivers a booking event only inside the instance that handled that request; a crash can lose the job. Replace it with a durable queue such as RabbitMQ or BullMQ/Redis and separate workers. Keep API instances stateless, with shared state and jobs outside their processes.

## Report checklist

Capture: My Parcels with cards/filter; booking 201; validation 400 or duplicate 409; separate AgentPanel build chunk and Slow 3G network request; hub MISS then HIT headers; request log preceding notification completion; saved Parcel in Atlas/Compass. Add the measured tables above to the final report PDF.
