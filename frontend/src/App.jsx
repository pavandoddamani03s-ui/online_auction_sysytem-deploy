import Dashboard from "./pages/Dashboard";
import React, { useEffect, useState } from "react";
import { Link, Routes, Route, useNavigate, useParams } from "react-router-dom";
import { io } from "socket.io-client";
import { API } from "./api";

const money = n => new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 }).format(n || 0);
function Header({ user, logout }) {
  return <header className="header"><Link className="brand" to="/">🔨 BidZone</Link><nav><Link to="/">Auctions</Link>{user && <Link to="/dashboard">Dashboard</Link>}
{user && <Link to="/create">Create auction</Link>}{user ? <><span className="welcome">Hi, {user.name}</span><button className="btn small secondary" onClick={logout}>Logout</button></> : <Link className="btn small" to="/login">Login / Register</Link>}</nav></header>;
}
function App() {
  const [user, setUser] = useState(() => { try { return JSON.parse(localStorage.getItem("bid_user")); } catch { return null; } });
  const navigate = useNavigate();
  const logout = () => { localStorage.removeItem("bid_token"); localStorage.removeItem("bid_user"); setUser(null); navigate("/"); };
  const onLogin = data => { localStorage.setItem("bid_token", data.token); localStorage.setItem("bid_user", JSON.stringify(data.user)); setUser(data.user); navigate("/"); };
  return <><Header user={user} logout={logout}/><main className="container"><Routes>
    <Route path="/" element={<Home/>}/><Route
  path="/dashboard"
  element={<Dashboard user={user}/>}
/><Route path="/login" element={<Auth onLogin={onLogin}/>}/>
    <Route path="/create" element={<CreateAuction user={user}/>}/><Route path="/auction/:id" element={<AuctionDetail user={user}/>}/>
    <Route path="*" element={<p>Page not found.</p>}/>
  </Routes></main><footer>BidZone · MCA Full Stack Project Demo</footer></>;
}
function Home() {
  const [auctions, setAuctions] = useState([]), [error, setError] = useState("");
  useEffect(() => { API.get("/auctions").then(r => setAuctions(r.data)).catch(() => setError("Cannot connect to server. Start the backend and MongoDB.")); }, []);
  return <><section className="hero"><div><p className="eyebrow">BID · WIN · OWN</p><h1>Find it. Bid on it.<br/><span>Make it yours.</span></h1><p>Discover unique products and compete in live online auctions.</p><a href="#auctions" className="btn">Explore auctions</a></div><div className="hero-art">🔨<strong>LIVE<br/>AUCTIONS</strong></div></section>
    <div className="section-heading" id="auctions"><div><p className="eyebrow">MARKETPLACE</p><h2>Featured auctions</h2></div><span>{auctions.length} listings</span></div>
    {error && <p className="error">{error}</p>}
    <div className="grid">{auctions.map(a => <AuctionCard key={a._id} auction={a}/>)}</div>
    {!auctions.length && !error && <div className="empty">No auctions yet. Register as a seller and create the first listing.</div>}
  </>;
}
function AuctionCard({ auction: a }) {
  const ended = new Date(a.endAt) <= new Date();
  return <Link to={`/auction/${a._id}`} className="auction-card"><div className="product-image">{a.imageUrl ? <img src={a.imageUrl} alt={a.title}/> : <span>📦</span>}<label className={ended ? "tag ended" : "tag"}>{ended ? "ENDED" : a.status.toUpperCase()}</label></div><div className="card-body"><h3>{a.title}</h3><p className="muted">Seller: {a.seller?.name || "Member"}</p><div className="price-row"><span>Current bid</span><strong>{money(a.currentPrice)}</strong></div><p className="muted">Ends: {new Date(a.endAt).toLocaleString()}</p></div></Link>;
}
function Auth({ onLogin }) {
  const [mode, setMode] = useState("login"), [form, setForm] = useState({ name:"", email:"", password:"", role:"buyer" }), [error,setError] = useState("");
  const change = e => setForm({...form,[e.target.name]:e.target.value});
  const submit = async e => { e.preventDefault(); setError(""); try { const {data} = await API.post(`/auth/${mode}`,form); onLogin(data); } catch(err) { setError(err.response?.data?.message || "Request failed."); } };
  return <div className="auth-wrap"><form className="panel form" onSubmit={submit}><p className="eyebrow">WELCOME TO BIDZONE</p><h2>{mode === "login" ? "Sign in" : "Create account"}</h2>
    {mode === "register" && <><label>Full name<input name="name" value={form.name} onChange={change} required/></label><label>Account type<select name="role" value={form.role} onChange={change}><option value="buyer">Buyer</option><option value="seller">Seller</option></select></label></>}
    <label>Email<input type="email" name="email" value={form.email} onChange={change} required/></label><label>Password<input type="password" name="password" value={form.password} onChange={change} minLength="6" required/></label>
    {error && <p className="error">{error}</p>}<button className="btn full">{mode === "login" ? "Login" : "Register"}</button>
    <p className="muted center">{mode === "login" ? "New here?" : "Already have an account?"} <button type="button" className="link-button" onClick={()=>{setMode(mode==="login"?"register":"login");setError("");}}>{mode==="login"?"Create an account":"Sign in"}</button></p>
  </form></div>;
}
function CreateAuction({ user }) {
  const navigate = useNavigate(), [error,setError] = useState(""), [saving,setSaving] = useState(false);
  const [form,setForm] = useState({title:"",description:"",imageUrl:"",startingPrice:"",minimumIncrement:"100",startAt:new Date(Date.now()-60000).toISOString().slice(0,16),endAt:new Date(Date.now()+86400000).toISOString().slice(0,16)});
  const change=e=>setForm({...form,[e.target.name]:e.target.value});
  if (!user) return <div className="empty">Please <Link to="/login">login</Link> to create an auction.</div>;
  const submit=async e=>{e.preventDefault();setSaving(true);setError("");try{const {data}=await API.post("/auctions",form);navigate(`/auction/${data._id}`);}catch(err){setError(err.response?.data?.message||"Could not create auction.");}finally{setSaving(false);}};
  return <div className="auth-wrap"><form className="panel form wide" onSubmit={submit}><p className="eyebrow">SELL SOMETHING</p><h2>Create an auction</h2>
    <label>Product title<input name="title" value={form.title} onChange={change} required/></label><label>Description<textarea name="description" value={form.description} onChange={change} rows="4" required/></label>
    <label>image url<input name="imageUrl" value={form.imageUrl} onChange={change} placeholder="https://example.com/product.jpg"/></label>
    <div className="two"><label>Starting price (₹)<input type="number" min="1" name="startingPrice" value={form.startingPrice} onChange={change} required/></label><label>Minimum bid increase (₹)<input type="number" min="1" name="minimumIncrement" value={form.minimumIncrement} onChange={change} required/></label></div>
    <div className="two"><label>Start date & time<input type="datetime-local" name="startAt" value={form.startAt} onChange={change} required/></label><label>End date & time<input type="datetime-local" name="endAt" value={form.endAt} onChange={change} required/></label></div>
    {error && <p className="error">{error}</p>}<button className="btn full" disabled={saving}>{saving?"Publishing...":"Publish auction"}</button></form></div>;
}
function AuctionDetail({ user }) {
  const {id}=useParams(), [auction,setAuction]=useState(null), [bids,setBids]=useState([]), [amount,setAmount]=useState(""), [error,setError]=useState(""), [notice,setNotice]=useState("");
  const load=()=>API.get(`/auctions/${id}`).then(({data})=>{setAuction(data.auction);setBids(data.bids);}).catch(e=>setError(e.response?.data?.message||"Could not load auction."));
  useEffect(()=>{load();const socket=io("http://localhost:5001");socket.emit("joinAuction",id);socket.on("bidUpdate",payload=>{setAuction(old=>old?{...old,currentPrice:payload.currentPrice}:old);setBids(old=>[payload.bid,...old]);});return()=>{socket.emit("leaveAuction",id);socket.disconnect();};},[id]);
  const placeBid=async e=>{e.preventDefault();setError("");setNotice("");try{const {data}=await API.post(`/auctions/${id}/bids`,{amount:Number(amount)});setNotice(data.message);setAmount("");load();}catch(err){setError(err.response?.data?.message||"Bid failed.");}};
  if(!auction) return <div className="empty">{error||"Loading auction..."}</div>;
  const ended=new Date(auction.endAt)<=new Date() || auction.status==="ended";
  const isSeller=user && auction.seller?._id===user.id;
  return <div className="detail"><div className="detail-image">{auction.imageUrl?<img src={auction.imageUrl} alt={auction.title}/>:<span>📦</span>}</div><div className="detail-info"><p className="eyebrow">AUCTION DETAILS</p><h1>{auction.title}</h1><p className="muted">Listed by {auction.seller?.name||"Member"}</p><p>{auction.description}</p><div className="current-price"><span>Current highest bid</span><strong>{money(auction.currentPrice)}</strong></div><div className="meta"><span>Minimum next bid</span><b>{money(auction.currentPrice+auction.minimumIncrement)}</b></div><div className="meta"><span>Auction ends</span><b>{new Date(auction.endAt).toLocaleString()}</b></div>
    {ended?<div className="notice">Auction ended. {auction.winner ? "Winner has been selected." : "No bids were placed."}</div>:!user?<p className="notice">Please <Link to="/login">login</Link> to place a bid.</p>:isSeller?<p className="notice">You are the seller of this auction.</p>:<form className="bid-form" onSubmit={placeBid}><label>Your bid amount (₹)<input type="number" min={auction.currentPrice+auction.minimumIncrement} value={amount} onChange={e=>setAmount(e.target.value)} placeholder={String(auction.currentPrice+auction.minimumIncrement)} required/></label><button className="btn">Place bid</button></form>}
    {error&&<p className="error">{error}</p>}{notice&&<p className="success">{notice}</p>}</div><section className="bid-history"><h2>Bid history</h2>{bids.length?bids.map(b=><div className="bid-line" key={b._id}><span>{b.bidder?.name||"Bidder"}</span><strong>{money(b.amount)}</strong><small>{new Date(b.createdAt).toLocaleString()}</small></div>):<p className="muted">No bids yet. Be the first to bid!</p>}</section></div>;
}
export default App;
