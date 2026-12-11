
import mongoose from "mongoose";

const auctionSchema = new mongoose.Schema({
  title: { type: String, required: true, trim: true },
  description: { type: String, required: true },
  imageUrl: { type: String, default: "" },

  startingPrice: { type: Number, required: true, min: 1 },
  currentPrice: { type: Number, required: true, min: 1 },
  minimumIncrement: { type: Number, default: 100, min: 1 },

  startAt: { type: Date, required: true },
  endAt: { type: Date, required: true },

  seller: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "User",
    required: true
  },

  status: {
    type: String,
    enum: ["scheduled", "live", "ended"],
    default: "scheduled"
  },

  winner: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "User",
    default: null
  },

  // Payment details
  paymentStatus: {
    type: String,
    enum: ["pending", "paid", "failed"],
    default: "pending"
  },

  paidAt: {
    type: Date,
    default: null
  },

  // Delivery details
  deliveryStatus: {
    type: String,
    enum: ["pending", "processing", "shipped", "delivered"],
    default: "pending"
  },

  trackingNumber: {
    type: String,
    default: ""
  },

  deliveredAt: {
    type: Date,
    default: null
  }

}, { timestamps: true });

auctionSchema.index({ status: 1, endAt: 1 });

export default mongoose.model("Auction", auctionSchema);
