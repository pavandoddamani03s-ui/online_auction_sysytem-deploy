# Online Bidding System (MERN)

A starter MCA full-stack project with:
- React frontend (Vite)
- Node.js + Express backend
- MongoDB + Mongoose
- JWT registration/login
- Seller product listing
- Auction start/end times
- Validated bids and bid history
- Socket.IO live bid updates
- Automatic winner calculation when an auction expires (checked when auction/product APIs are called)

## Requirements
- Node.js 18+
- MongoDB running locally, or a MongoDB Atlas connection string

## 1. Backend setup
```bash
cd backend
npm install
```
Copy `.env.example` to `.env`, then set `MONGO_URI` and `JWT_SECRET`.

Start backend:
```bash
npm run dev
```
Backend runs at http://localhost:5000

## 2. Frontend setup
Open a second terminal:
```bash
cd frontend
npm install
npm run dev
```
Open the Vite URL shown in the terminal (usually http://localhost:5173).

## Demo flow
1. Register two accounts in separate browsers.
2. Log in as seller and click "Create auction".
3. Add a product with a future end time and starting price.
4. Log in as another user and open the product.
5. Place a bid greater than the current highest bid.
6. Open the same product in another browser to see live bid updates.

## Important notes
- This is an educational project starter, not a production auction/payment platform.
- Payments are not enabled. Do not collect real card or bank details.
- For production, add rate limiting, email verification, stronger validation, audit logs, secure deployment, and a robust scheduled job for closing auctions.
- Bid placement is protected against simultaneous bids using a MongoDB transaction. MongoDB transactions require a replica set (MongoDB Atlas supports this). For a local standalone MongoDB, configure it as a single-node replica set or remove transaction usage only for a classroom demo.