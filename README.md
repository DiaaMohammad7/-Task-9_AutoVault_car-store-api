# AutoVault API

REST API for a car showroom: authentication, role-based access (user / admin), car inventory with filtering, test-drive booking and an admin dashboard. Built with **Node.js, Express, MongoDB (Mongoose)** using an MVC structure.

## Requirements
- Node.js 18+
- MongoDB (local service on `mongodb://127.0.0.1:27017` or a MongoDB Atlas URI)

## Setup
```bash
npm install
cp .env.example .env      # Windows: copy .env.example .env
npm run seed              # creates admin, demo user and 10 cars
npm run dev               # http://localhost:5000
```

## Environment variables
| Name | Description | Example |
|---|---|---|
| `PORT` | Server port | `5000` |
| `NODE_ENV` | `development` / `production` | `development` |
| `MONGO_URI` | MongoDB connection string | `mongodb://127.0.0.1:27017/autovault` |
| `JWT_SECRET` | Secret used to sign tokens | long random string |
| `JWT_EXPIRES_IN` | Token lifetime | `7d` |
| `ADMIN_EMAIL` / `ADMIN_PASSWORD` | Admin created by the seed (also used by tests) | `admin@autovault.com` / `Admin12345` |

## Seeded accounts
| Role | Email | Password |
|---|---|---|
| admin | admin@autovault.com | Admin12345 |
| user | user@autovault.com | User12345 |

## Authentication
Send the token returned by login/signup in every protected request:
`Authorization: Bearer <token>`

## Endpoints
All responses are JSON: `{ "success": true, ... }` or `{ "success": false, "message": "..." }`.

### Auth `/api/auth`
| Method | Path | Access | Description |
|---|---|---|---|
| POST | `/signup` | public | Create account (role is always `user`) |
| POST | `/login` | public | Login, returns JWT |
| POST | `/logout` | public | Logout (client discards the token) |
| GET | `/profile` | user | Current user |
| PUT | `/profile` | user | Update `name`, `phone`, `avatar` |

### Cars `/api/cars`
| Method | Path | Access | Description |
|---|---|---|---|
| GET | `/` | public | List with filters, search, sort, pagination |
| GET | `/featured` | public | Featured cars |
| GET | `/:id` | public | Car details |
| POST | `/` | admin | Add car |
| PUT | `/:id` | admin | Update car |
| DELETE | `/:id` | admin | Delete car |
| PATCH | `/:id/availability` | admin | Body `{ "isAvailable": true/false }` |

**Query params for `GET /api/cars`:** `brand`, `condition` (New/Used), `transmission` (Automatic/Manual), `minPrice`, `maxPrice`, `search` (brand or model), `sort` (`newest` default, `price`/`price_asc`, `-price`/`price_desc`), `page` (default 1), `limit` (default 10, max 50).
Example: `/api/cars?brand=BMW&condition=New&minPrice=20000&maxPrice=90000&sort=price&page=1&limit=5`

### Test drives `/api/test-drives`
| Method | Path | Access | Description |
|---|---|---|---|
| POST | `/` | user | Book: `{ carId, requestedDate, notes }` |
| GET | `/my` | user | My requests |
| GET | `/` | admin | All requests with user and car data |
| PATCH | `/:id/status` | admin | `Pending`, `Approved`, `Completed`, `Cancelled` |

### Admin `/api/admin`
| Method | Path | Access | Description |
|---|---|---|---|
| GET | `/stats` | admin | availableCars, soldCars, totalUsers, pendingTestDrives |
| GET | `/users` | admin | Registered customers |

## Status codes
`200` OK, `201` created, `400` validation / bad input, `401` not authenticated, `403` forbidden, `404` not found, `409` conflict (duplicate email), `500` server error.

## Testing
1. **Automated smoke test** (server running + seeded): `npm test` - runs about 55 checks over every endpoint, including error and permission cases.
2. **API client collection:** import `docs/AutoVault.postman_collection.json` into Postman or Thunder Client (Collections > Import). Run `Login (admin)` and `Login (user)` first, they store the tokens in variables.

## Project structure
```
src/
  config/db.js
  models/        User.js Car.js TestDrive.js
  controllers/   auth, car, testDrive, admin
  routes/        auth, car, testDrive, admin
  middlewares/   auth.middleware.js errorHandler.js
  utils/         asyncHandler.js AppError.js pick.js
  app.js
seed.js
test/smoke.js
docs/AutoVault.postman_collection.json
```

## Security notes
Passwords hashed with bcrypt and never returned; role cannot be set at signup; `userId` comes from the token, not the body; only whitelisted fields are accepted on create/update; query values are type-checked and regex input is escaped.
