
import { useEffect, useState } from "react";
import { Routes, Route, Link, Navigate } from "react-router-dom";
import { useAuth } from "./context/AuthContext";
import Cart from "./pages/Cart";
import "./styles/global.css";
import Login from "./pages/Login";
import Register from "./pages/Register";
import api from "./services/api";
import StatusMessage from "./components/StatusMessage";
import { useCart } from "./context/CartContext";
import Checkout from "./pages/Checkout";
import OrderSuccess from "./pages/OrderSuccess";
import MyOrders from "./pages/MyOrders";
function Navbar() {
  const { cartItems } = useCart();

  const cartCount = cartItems.reduce(
    (total, item) => total + item.quantity,
    0
  );

  return (
    <nav className="navbar">
      <Link to="/" className="logo">
        Sapp<span>Bite.</span>
      </Link>

      <div className="nav-links">
        <Link to="/">Home</Link>
        <a href="#menu">Menu</a>
        <a href="#about">About</a>
      </div>

      <div className="nav-actions">
        <Link to="/cart" className="cart-link">
          🛒 Cart ({cartCount})
        </Link>

        <Link to="/login" className="login-btn">
          Login
        </Link>
      </div>
    </nav>
  );
}

function Home() {
  const [foods, setFoods] = useState([]);
  const [loadingFoods, setLoadingFoods] = useState(true);
  const [foodError, setFoodError] = useState("");

  useEffect(() => {
    const fetchFoods = async () => {
      try {
        const response = await api.get("/api/food");

        if (response.data.success) {
          setFoods(response.data.foods);
        } else {
          setFoodError("Unable to load the menu.");
        }
      } catch (error) {
        setFoodError(
          error.response?.data?.message ||
            "Unable to load food items. Please try again later."
        );
      } finally {
        setLoadingFoods(false);
      }
    };

    fetchFoods();
  }, []);

  return (
    <>
      <Navbar />

      <main>
        <section className="hero">
          <div className="hero-content">
            <span className="eyebrow">
              FRESH FOOD · HAPPY MOOD
            </span>

            <h1>
              Delicious Food,
              <br />
              Delivered to <span>Your Door.</span>
            </h1>

            <p>
              Discover delicious meals made with fresh ingredients.
              Order your favourites and enjoy them wherever you are.
            </p>

            <a href="#menu" className="primary-btn">
              Explore Menu →
            </a>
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
            {loadingFoods ? (
              <StatusMessage
                type="loading"
                message="Loading delicious food..."
              />
            ) : foodError ? (
              <StatusMessage
                type="error"
                message={foodError}
              />
            ) : foods.length === 0 ? (
              <StatusMessage
                type="info"
                message="No food items available right now."
              />
            ) : (
              foods.map((food) => (
                <FoodCard
                  key={food._id}
                  name={food.name}
                  description={food.description}
                  price={`₹${food.price}`}
                  image={food.image}
                  food={food}
                />
              ))
            )}
          </div>
        </section>

        <section className="about-section" id="about">
          <span className="eyebrow">WHY SAPPBITE?</span>

          <h2>Good Food. Great Experience.</h2>

          <div className="benefits">
            <div>
              <span>🥗</span>
              <h3>Fresh Ingredients</h3>
              <p>Quality ingredients in every meal.</p>
            </div>

            <div>
              <span>🚀</span>
              <h3>Fast Delivery</h3>
              <p>Your favourite food delivered quickly.</p>
            </div>

            <div>
              <span>📱</span>
              <h3>Easy Ordering</h3>
              <p>A simple and convenient experience.</p>
            </div>

            <div>
              <span>❤️</span>
              <h3>Made with Care</h3>
              <p>Great taste and quality you can trust.</p>
            </div>
          </div>
        </section>
      </main>

      <footer className="footer">
        <Link to="/" className="logo">
          Sapp<span>Bite.</span>
        </Link>

        <p>Good food, delivered with love.</p>
        <p>https://github.com/Anjana-venugopal</p>

        <small>© 2026 SappBite. All rights reserved.</small>
      </footer>
    </>
  );
}

function FoodCard({ name, description, price, image, food }) {
  const { addToCart } = useCart();

  const imageUrl = image?.startsWith("http") || image?.startsWith("//")
    ? image
    : image?.startsWith("/")
      ? image
      : `${import.meta.env.VITE_API_URL
          ? new URL(import.meta.env.VITE_API_URL, window.location.origin).origin
          : ""}/uploads/${image}`;

  return (
    <article className="food-card">
      <img src={imageUrl} alt={name} />

      <div className="food-info">
        <h3>{name}</h3>
        <p>{description}</p>
        <strong>₹{food.price}</strong>

        <button
          type="button"
          onClick={() => addToCart(food)}
          className="add-cart-btn"
        >
          Add to Cart +
        </button>
      </div>
    </article>
  );
}
function ProtectedRoute({ children }) {
  const { user, isLoading } = useAuth();

  if (isLoading) {
    return (
      <StatusMessage
        type="loading"
        message="Restoring your session..."
      />
    );
  }

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  return children;
}
function App() {
  return (
    <Routes>
      <Route path="/" element={<Home />} />
      <Route path="/login" element={<Login />} />
      <Route path="/register" element={<Register />} />
      <Route path="/cart" element={<Cart />} />
      <Route path="/checkout" element={<Checkout />} />
      <Route path="*" element={<Home />} />
      <Route path="/order-success" element={<OrderSuccess />} />
      <Route path="/my-orders" element={<MyOrders />} />
    </Routes>
  );
}

export default App;
