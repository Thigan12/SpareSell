# SpareSell

SpareSell includes three web apps for customers, partner shops, and platform staff.

## Run locally

Use Node.js 22.9 or newer and npm 11. Run these commands from the repository root.

1. Install dependencies.

   ```sh
   npm ci
   ```

2. If the repository root already has a `.env` file, keep it. Otherwise, copy `.env.example` to `.env` and set `DATABASE_URL` and `DIRECT_URL` for a PostgreSQL database with the SpareSell schema. See the [backend and database guide](docs/backend-and-database-guide.md) for database setup.

3. Generate the Prisma client.

   ```sh
   npm run db:generate --workspace=@sparesell/database
   ```

4. Start all three sites in one terminal.

   ```sh
   npm run dev
   ```

   To run a single site, use its command below. Open a separate terminal for each site if you want to start them independently.

   | Site | Local URL | Command |
   | --- | --- | --- |
   | Marketplace | [localhost:3001](http://localhost:3001) | `npm run dev:marketplace` |
   | Shop POS | [localhost:3002](http://localhost:3002) | `npm run dev:shop-pos` |
   | Super Admin | [localhost:3003](http://localhost:3003) | `npm run dev:super-admin` |

Press **Ctrl+C** in the terminal to stop the development server.
