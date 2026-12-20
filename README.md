# HOMIGO

A MERN platform to find flats, rooms, PGs and compatible roommates in a city.

**Live site:** [homigo-mern.vercel.app](https://homigo-mern.vercel.app)

## Features

- Tenants search listings by city, type and rent, and save favorites
- Owners add, edit and delete their own listings
- Roommate matching: profiles are scored out of 100 on 8 weighted factors (city, budget, areas, lifestyle, smoking, pets, age, occupation), with the reasons shown
- JWT login with bcrypt password hashing, tenant and owner roles, and ownership checks
- Limits on failed logins and sign-ups, counted per visitor
- An owner's email is sent only to logged-in users

## Tech stack

- **Client:** React, React Router, Axios, Tailwind CSS, Vite (hosted on Vercel)
- **Server:** Node.js, Express, MongoDB with Mongoose (hosted on Render, database on MongoDB Atlas)
- **Tests:** Node's built-in test runner (server), Vitest and React Testing Library (client)

## Run it locally

You need Node.js 22.12 or newer and a MongoDB database.

```bash
cd server
npm install
cp .env.example .env    # then set MONGO_URI and JWT_SECRET
npm run dev             # http://localhost:5000
```

In a second terminal:

```bash
cd client
npm install
npm run dev             # http://localhost:5173
```

`npm run seed` in `server` adds demo users and listings to the database in `.env`. It deletes and recreates only accounts ending in `@homigo.demo`.

## Tests

```bash
cd server && npm test   # needs MongoDB running on this computer
cd client && npm test
```

The server tests use a temporary database and drop it afterwards. They never read `.env`, so they cannot touch the live data.

## API

All routes are under `/api`. Errors are JSON with a `message`.

| Method | Path | Who | Purpose |
|--------|------|-----|---------|
| POST | `/auth/register`, `/auth/login` | anyone | Returns a token and the user |
| GET | `/auth/me` | logged in | The current user |
| GET | `/properties` | anyone | Search. Query: `city`, `type`, `minRent`, `maxRent`, `page`, `limit` (12, at most 50) |
| GET | `/properties/:id` | anyone | One listing; includes the owner's email when logged in |
| GET | `/properties/mine/list` | owner | The owner's listings |
| POST | `/properties` | owner | Add a listing |
| PUT, DELETE | `/properties/:id` | that owner | Change or remove a listing |
| GET | `/favorites` | logged in | Saved listings |
| POST, DELETE | `/favorites/:propertyId` | logged in | Save or unsave |
| GET | `/roommates`, `/roommates/:id` | logged in | Browse roommate profiles |
| GET, POST, PUT | `/roommates/me` | logged in | The user's own profile |
| GET | `/roommates/recommendations` | logged in | Everyone else, best match first |
