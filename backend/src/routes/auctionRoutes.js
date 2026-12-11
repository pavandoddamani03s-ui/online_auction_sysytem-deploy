import { Router } from "express";
import mongoose from "mongoose";
import Auction from "../models/Auction.js";
import Bid from "../models/Bid.js";
import { protect } from "../middleware/auth.js";

export default function auctionRoutes(io) {
  const router = Router();

  async function refreshStatus(auction) {
    const now = new Date();
    if (auction.endAt <= now && auction.status !== "ended") {
      const topBid = await Bid.findOne({ auction: auction._id }).sort({ amount: -1, createdAt: 1 });
      auction.status = "ended";
      auction.winner = topBid?.bidder || null;
      await auction.save();
    } else if (auction.startAt <= now && auction.endAt > now && auction.status === "scheduled") {
      auction.status = "live";
      await auction.save();
    }
    return auction;
  }

  router.get("/", async (_req, res) => {
    try {
      const auctions = await Auction.find().populate("seller", "name").sort({ createdAt: -1 });
      for (const a of auctions) await refreshStatus(a);
      res.json(auctions);
    } catch (err) { res.status(500).json({ message: "Could not load auctions.", error: err.message }); }
  });

  router.post("/", protect, async (req, res) => {
    try {
      const { title, description, imageUrl, startingPrice, minimumIncrement, startAt, endAt } = req.body;
      const start = new Date(startAt), end = new Date(endAt), price = Number(startingPrice);
      if (!title || !description || !Number.isFinite(price) || price <= 0 || !startAt || !endAt || isNaN(start) || isNaN(end) || end <= start) {
        return res.status(400).json({ message: "Enter a title, description, positive starting price, and valid auction dates." });
      }
      const auction = await Auction.create({
        title, description, imageUrl: imageUrl || "", startingPrice: price, currentPrice: price,
        minimumIncrement: Math.max(1, Number(minimumIncrement) || 100),
        startAt: start, endAt: end, seller: req.user._id,
        status: start <= new Date() ? "live" : "scheduled"
      });
      res.status(201).json(auction);
    } catch (err) { res.status(500).json({ message: "Could not create auction.", error: err.message }); }
  });

  router.get("/:id", async (req, res) => {
    try {
      if (!mongoose.isValidObjectId(req.params.id)) return res.status(400).json({ message: "Invalid auction ID." });
      let auction = await Auction.findById(req.params.id).populate("seller", "name");
      if (!auction) return res.status(404).json({ message: "Auction not found." });
      auction = await refreshStatus(auction);
      const bids = await Bid.find({ auction: auction._id }).populate("bidder", "name").sort({ amount: -1, createdAt: -1 }).limit(30);
      res.json({ auction, bids });
    } catch (err) { res.status(500).json({ message: "Could not load auction.", error: err.message }); }
  });

  router.post("/:id/bids", protect, async (req, res) => {
    const session = await mongoose.startSession();
    try {
      if (!mongoose.isValidObjectId(req.params.id)) return res.status(400).json({ message: "Invalid auction ID." });
      const amount = Number(req.body.amount);
      if (!Number.isFinite(amount) || amount <= 0) return res.status(400).json({ message: "Enter a valid bid amount." });

      let updatedAuction, newBid;
      await session.withTransaction(async () => {
        const auction = await Auction.findById(req.params.id).session(session);
        if (!auction) throw new Error("Auction not found.");
        const now = new Date();
        if (auction.seller.toString() === req.user._id.toString()) throw new Error("You cannot bid on your own auction.");
        if (now < auction.startAt) throw new Error("This auction has not started yet.");
        if (now >= auction.endAt || auction.status === "ended") throw new Error("This auction has ended.");
        if (amount < auction.currentPrice + auction.minimumIncrement) throw new Error(`Your bid must be at least ₹${auction.currentPrice + auction.minimumIncrement}.`);
        newBid = await Bid.create([{ auction: auction._id, bidder: req.user._id, amount }], { session });
        auction.currentPrice = amount;
        auction.status = "live";
        await auction.save({ session });
        updatedAuction = auction;
      });
      const populatedBid = await Bid.findById(newBid[0]._id).populate("bidder", "name");
      io.to(`auction:${req.params.id}`).emit("bidUpdate", { auctionId: req.params.id, currentPrice: updatedAuction.currentPrice, bid: populatedBid });
      res.status(201).json({ message: "Bid placed successfully.", auction: updatedAuction, bid: populatedBid });
    } catch (err) {
      const msg = err.message || "Could not place bid.";
      res.status(msg.includes("Transaction") ? 503 : 400).json({ message: msg });
    } finally { await session.endSession(); }
  });

  router.get("/:id/bids", async (req, res) => {
    try {
      const bids = await Bid.find({ auction: req.params.id }).populate("bidder", "name").sort({ createdAt: -1 });
      res.json(bids);
    } catch (err) { res.status(500).json({ message: "Could not load bids." }); }
  });

  return router;
}