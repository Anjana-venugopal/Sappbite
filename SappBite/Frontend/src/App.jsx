import { Routes, Route, Link } from "react-router-dom";
import "./styles/global.css";
import Login from "./pages/Login";
import Register from "./pages/Register";
function Navbar() {
  return (
    <nav className="navbar">
      <Link to="/" className="logo">Sapp<span>Bite.</span></Link>

      <div className="nav-links">
        <Link to="/">Home</Link>
        <a href="#menu">Menu</a>
        <a href="#about">About</a>
      </div>

      <Link to="/login" className="login-btn">Login</Link>
    </nav>
  );
}

function Home() {
  return (
    <>
      <Navbar />

      <main>
        <section className="hero">
          <div className="hero-content">
            <span className="eyebrow">FRESH FOOD · HAPPY MOOD</span>
            <h1>Delicious Food,<br />Delivered to <span>Your Door.</span></h1>
            <p>
              Discover delicious meals made with fresh ingredients.
              Order your favourites and enjoy them wherever you are.
            </p>
            <a href="#menu" className="primary-btn">Explore Menu →</a>
          </div>

          <div className="hero-image">
            <img
              src="https://images.unsplash.com/photo-1546069901-ba9599a7e63c?w=900"
              alt="Fresh and colourful food bowl"
            />
          </div>
        </section>

        <section className="menu-section" id="menu">
          <div className="section-heading">
            <span className="eyebrow">OUR FAVOURITES</span>
            <h2>Popular This Week</h2>
            <p>Delicious choices made for your cravings.</p>
          </div>

          <div className="food-grid">
            <FoodCard
              name="Fresh Salad Bowl"
              description="Fresh greens and colourful vegetables."
              price="₹199"
              image="photo-1512621776951-a57141f2eefd"
            />
            <FoodCard
              name="Classic Burger"
              description="Juicy burger with fresh ingredients."
              price="₹249"
              image="photo-1568901346375-23c9450c58cd"
            />
            <FoodCard
  name="Italian Pizza"
  description="Delicious pizza with melted cheese."
  price="₹299"
  image="https://images.unsplash.com/photo-1513104890138-7c749659a591?w=600"
 />

            <FoodCard
              name="Pasta Special"
              description="Creamy pasta with rich flavours."
              price="₹229"
              image="photo-1473093295043-cdd812d0e601"
            />
          </div>
        </section>

        <section className="about-section" id="about">
          <span className="eyebrow">WHY SAPPBITE?</span>
          <h2>Good Food. Great Experience.</h2>
          <div className="benefits">
            <div><span>🥗</span><h3>Fresh Ingredients</h3><p>Quality ingredients in every meal.</p></div>
            <div><span>🚀</span><h3>Fast Delivery</h3><p>Your favourite food delivered quickly.</p></div>
            <div><span>📱</span><h3>Easy Ordering</h3><p>A simple and convenient experience.</p></div>
            <div><span>❤️</span><h3>Made with Care</h3><p>Great taste and quality you can trust.</p></div>
          </div>
        </section>
      </main>

      <footer className="footer">
        <Link to="/" className="logo">Sapp<span>Bite.</span></Link>
        <p>Good food, delivered with love.</p>
        <p>Contact: hello@example.com</p>
        <small>© 2026 SappBite. All rights reserved.</small>
      </footer>
    </>
  );
}

function FoodCard({ name, description, price, image }) {
  return (
    <article className="food-card">
      <img
      src={image.startsWith("http") ? image : `https://images.unsplash.com/${image}?w=600`}
        alt={name}
      />
      <div className="food-info">
        <h3>{name}</h3>
        <p>{description}</p>
        <strong>{price}</strong>
      </div>
    </article>
  );
}

function App() {
  return (
    <Routes>
      <Route path="/" element={<Home />} />
      <Route path="/login" element={<Login />} />
      <Route path="/register" element={<Register />} />
      <Route path="*" element={<Home />} />
    </Routes>
  );
}

export default App;