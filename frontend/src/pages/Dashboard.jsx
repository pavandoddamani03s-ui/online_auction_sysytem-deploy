
import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { API } from "../api";
import "./Dashboard.css";

const money = n =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0
  }).format(n || 0);

function Dashboard({ user }) {
  const [auctions, setAuctions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    API.get("/auctions")
      .then(({ data }) => setAuctions(data))
      .catch(() => setError("Could not load auctions. Check your backend."))
      .finally(() => setLoading(false));
  }, []);

  if (!user) {
    return (
      <div className="dash-login">
        Please <Link to="/login">login</Link> to access your dashboard.
      </div>
    );
  }

  const live = auctions.filter(a => a.status === "live");
  const ended = auctions.filter(a => a.status === "ended");
  const userId = user._id || user.id;

  const myListings = auctions.filter(a =>
    String(a.seller?._id || a.seller) === String(userId)
  );

  return (
    <div className="auction-dashboard">

      <aside className="dash-sidebar">
        <h2 className="dash-logo">🔨 BidZone</h2>
        <p className="dash-label">MAIN MENU</p>

        <Link className="side-active" to="/dashboard">▦ Dashboard</Link>
        <Link to="/">🏷 All Auctions</Link>
        <Link to="/create">➕ Create Auction</Link>
        <Link to="/">🌐 Marketplace</Link>

        <div className="sidebar-bottom">
          <h3>Happy Bidding!</h3>
          <p>Find it. Bid it. Own it.</p>
        </div>
      </aside>

      <main className="dash-main">

        <header className="dash-header">
          <div>
            <p className="dash-eyebrow">YOUR AUCTION SPACE</p>
            <h1>Welcome back, {user.name} 👋</h1>
            <p>Discover products and make your winning move.</p>
          </div>
          <div className="dash-profile">
            <span>👤</span>
            <div>
              <strong>{user.name}</strong>
              <small>BidZone Member</small>
            </div>
          </div>
        </header>

        <section className="dash-hero">
          <div className="hero-content">
            <span className="hero-tag">✦ PREMIUM AUCTION EXPERIENCE</span>
            <h2>Discover. Bid.<br />Win Big.</h2>
            <p>Your next great deal is just one bid away.</p>
            <Link to="/" className="hero-button">Explore Auctions ↗</Link>
          </div>
          <div className="hero-art">
            <div className="hero-glow"></div>
            <div className="hero-hammer">🔨</div>
            <div className="hero-orbit orbit-one"></div>
            <div className="hero-orbit orbit-two"></div>
            <div className="hero-floating-card">🏆 TOP BIDDER</div>
          </div>
        </section>

        {error && <p className="dash-error">{error}</p>}

        {loading ? (
          <p className="dash-loading">Loading your dashboard...</p>
        ) : (
          <>
            <section className="dash-stats">
              <div className="stat-card">
                <span className="stat-icon">🏷️</span>
                <p>Total Auctions</p>
                <h2>{auctions.length}</h2>
                <small>All marketplace listings</small>
              </div>

              <div className="stat-card">
                <span className="stat-icon">🔥</span>
                <p>Live Auctions</p>
                <h2>{live.length}</h2>
                <small>Currently active</small>
              </div>

              <div className="stat-card">
                <span className="stat-icon">🏆</span>
                <p>Ended Auctions</p>
                <h2>{ended.length}</h2>
                <small>Completed auctions</small>
              </div>

              <div className="stat-card">
                <span className="stat-icon">📦</span>
                <p>My Listings</p>
                <h2>{myListings.length}</h2>
                <small>Your products</small>
              </div>
            </section>

            <section className="dash-section">
              <div className="section-heading">
                <div>
                  <p className="dash-eyebrow">BROWSE COLLECTIONS</p>
                  <h2>Explore Categories</h2>
                </div>
              </div>

              <div className="category-grid">
                {[
                  ["📱", "Electronics"],
                  ["🚗", "Vehicles"],
                  ["⌚", "Watches"],
                  ["💎", "Jewellery"],
                  ["🏠", "Furniture"],
                  ["👟", "Fashion"]
                ].map(([icon, name]) => (
                  <div className="category-card" key={name}>
                    <span>{icon}</span>
                    <strong>{name}</strong>
                  </div>
                ))}
              </div>
            </section>

            <section className="dash-section">
              <div className="section-heading">
                <div>
                  <p className="dash-eyebrow">DON'T MISS OUT</p>
                  <h2>🔥 Live Auctions</h2>
                </div>
                <Link to="/" className="view-all">View all →</Link>
              </div>

              <div className="product-grid">
                {live.map(a => (
                  <article className="product-card" key={a._id}>
                    <div className="product-image">
                      {a.imageUrl ? (
                        <img src={a.imageUrl} alt={a.title} />
                      ) : (
                        <div className="product-placeholder">📦</div>
                      )}
                      <span className="live-tag">● LIVE NOW</span>
                    </div>

                    <div className="product-info">
                      <h3>{a.title}</h3>
                      <p>Seller: {a.seller?.name || "Member"}</p>

                      <div className="product-price">
                        <small>Current Highest Bid</small>
                        <h2>{money(a.currentPrice)}</h2>
                      </div>

                      <Link to={`/auction/${a._id}`} className="product-button">
                        View Auction ↗
                      </Link>
                    </div>
                  </article>
                ))}
              </div>

              {live.length === 0 && (
                <div className="no-auctions">
                  <span>🔨</span>
                  <h3>No live auctions yet</h3>
                  <p>Be the first to list a product!</p>
                  <Link to="/create">Create Auction →</Link>
                </div>
              )}
            </section>
          </>
        )}

        <footer className="dash-footer">
          BIDZONE © 2026 · Find it. Bid it. Own it.
        </footer>
      </main>
    </div>
  );
}

export default Dashboard;
