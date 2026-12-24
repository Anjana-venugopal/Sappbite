import { useState } from "react";
import { Link } from "react-router-dom";
import { useCart } from "../context/CartContext";

function Checkout() {
  const { cartItems, cartTotal } = useCart();

  const [address, setAddress] = useState("");
  const [phone, setPhone] = useState("");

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
        <form className="cart-summary">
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

          <button type="submit" className="checkout-btn">
            Continue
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