import { useState } from "react";
import { Link } from "react-router-dom";
import { useCart } from "../context/CartContext";
import api from "../services/api";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import StatusMessage from "../components/StatusMessage";
function Checkout() {
  const { cartItems, cartTotal } = useCart();

  const [address, setAddress] = useState("");
  const [phone, setPhone] = useState("");
  const [loading, setLoading] = useState(false);
const [error, setError] = useState("");
const [success, setSuccess] = useState("");
const handlePlaceOrder = async (e) => {
  e.preventDefault();

  if (!user) {
    navigate("/login");
    return;
  }

  setLoading(true);
  setError("");
  setSuccess("");

  try {
    const response = await api.post("/api/orders/place", {
      items: cartItems.map((item) => ({
        foodId: item._id,
        quantity: item.quantity
      })),
      address,
      phone
    });

    if (response.data.success) {
      clearCart();
      setSuccess("Your order has been placed successfully!");
      navigate("/order-success", {
  state: { order: response.data.order }
});
    }
  } catch (error) {
    setError(
      error.response?.data?.message ||
      "Unable to place your order. Please try again."
    );
  } finally {
    setLoading(false);
  }
};
const navigate = useNavigate();
const { user } = useAuth();
const { clearCart } = useCart();
  if (cartItems.length === 0) {
    return (
      <div className="empty-cart">
        <h2>Your cart is empty</h2>
        <Link to="/">Explore Menu</Link>
      </div>
    );
  }

  return (
    <div className="cart-page">
      <h1>Checkout</h1>

      <div className="cart-layout">
        <form className="cart-summary" onSubmit={handlePlaceOrder}>
          <h2>Delivery Details</h2>

          <label htmlFor="address">Delivery Address</label>
          <textarea
            id="address"
            value={address}
            onChange={(e) => setAddress(e.target.value)}
            placeholder="Enter your complete delivery address"
            required
          />

          <label htmlFor="phone">Phone Number</label>
          <input
            id="phone"
            type="tel"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            placeholder="Enter your phone number"
            required
          />

        {error && (
  <StatusMessage type="error" message={error} />
)}

<button
  type="submit"
  className="checkout-btn"
  disabled={loading}
>
  {loading ? "Placing Order..." : "Place Order"}
</button>
        </form>

        <div className="cart-summary">
          <h2>Your Order</h2>

          {cartItems.map((item) => (
            <div key={item._id}>
              <span>{item.name} × {item.quantity}</span>
              <strong>₹{(item.price * item.quantity).toFixed(2)}</strong>
            </div>
          ))}

          <hr />

          <div className="cart-total">
            <span>Total</span>
            <strong>₹{cartTotal.toFixed(2)}</strong>
          </div>
        </div>
      </div>
    </div>
  );
}

export default Checkout;