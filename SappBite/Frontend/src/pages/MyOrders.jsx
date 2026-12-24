import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import api from "../services/api";
import StatusMessage from "../components/StatusMessage";
import "../styles/cart.css";

function MyOrders() {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const fetchOrders = async () => {
      try {
        const response = await api.get("/api/orders/my-orders");

        if (response.data.success) {
          setOrders(response.data.orders);
        }
      } catch (error) {
        setError(
          error.response?.data?.message ||
          "Unable to load your orders."
        );
      } finally {
        setLoading(false);
      }
    };

    fetchOrders();
  }, []);

  return (
    <div className="cart-page">
      <div className="cart-header">
        <h1>My Orders</h1>
        <Link to="/">Continue Shopping</Link>
      </div>

      {loading ? (
        <StatusMessage
          type="loading"
          message="Loading your orders..."
        />
      ) : error ? (
        <StatusMessage type="error" message={error} />
      ) : orders.length === 0 ? (
        <div className="empty-cart">
          <h2>No orders yet</h2>
          <p>Your placed orders will appear here.</p>
          <Link to="/">Explore Menu</Link>
        </div>
      ) : (
        <div className="cart-items">
          {orders.map((order) => (
            <div className="cart-item" key={order._id}>
              <div className="cart-item-info">
                <h3>Order #{order._id.slice(-8)}</h3>

                {order.items.map((item, index) => (
                  <p key={`${item.foodId}-${index}`}>
                    {item.name} × {item.quantity}
                  </p>
                ))}
              </div>

              <div>
                <strong>₹{order.amount.toFixed(2)}</strong>
                <p>Status: {order.status}</p>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export default MyOrders;