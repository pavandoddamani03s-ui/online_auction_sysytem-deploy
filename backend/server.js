
import express from "express";
import http from "http";
import cors from "cors";
import dotenv from "dotenv";
import mongoose from "mongoose";
import { Server } from "socket.io";
import authRoutes from "./src/routes/authRoutes.js";
import auctionRoutes from "./src/routes/auctionRoutes.js";
import Auction from "./src/models/Auction.js";
import Bid from "./src/models/Bid.js";

dotenv.config();
const app = express();
const server = http.createServer(app);

const io = new Server(server, {
    cors: {
        origin: [
            "http://localhost:5173",
            "http://192.168.3.194:5173"
        ],
        methods: ["GET", "POST", "PUT", "DELETE"],
        credentials: true
    }
});

app.use(cors({
    origin: [
        "http://localhost:5173",
        "http://192.168.3.194:5173"
    ],
    credentials: true
}));

app.use(express.json());


app.get("/", (_req, res) => res.json({ message: "Online Bidding API is running" }));
app.use("/api/auth", authRoutes);
app.use("/api/auctions", auctionRoutes(io));

io.on("connection", socket => {
  socket.on("joinAuction", auctionId => socket.join(`auction:${auctionId}`));
  socket.on("leaveAuction", auctionId => socket.leave(`auction:${auctionId}`));
});


async function settleExpiredAuctions() {
  try {
    const expiredAuctions = await Auction.find({
      status: { $in: ["scheduled", "live"] },
      endAt: { $lte: new Date() }
    });

    for (const auction of expiredAuctions) {
      const topBid = await Bid.findOne({
        auction: auction._id
      }).sort({ amount: -1, createdAt: 1 });

      const result = await Auction.updateOne(
        {
          _id: auction._id,
          status: { $in: ["scheduled", "live"] },
          endAt: { $lte: new Date() }
        },
        {
          $set: {
            status: "ended",
            winner: topBid?.bidder || null
          }
        }
      );

      if (result.modifiedCount > 0) {
        io.to(`auction:${auction._id}`).emit("auctionEnded", {
          auctionId: auction._id,
          winner: topBid?.bidder || null,
          winningAmount: topBid?.amount || 0
        });

        console.log("Auction ended:", auction.title);
      }
    }
  } catch (error) {
    console.error("Auction closing error:", error.message);
  }
}

const PORT = process.env.PORT || 5001;
mongoose.connect(process.env.MONGO_URI)
  .then(() => {
    console.log("MongoDB connected");

    settleExpiredAuctions();

    setInterval(settleExpiredAuctions, 5001);

    server.listen(PORT, () =>
        console.log(`Server running at http://localhost:${PORT}`)
    );
})
  .catch(err => {
    console.error("MongoDB connection failed:", err.message);
    process.exit(1);
  });
