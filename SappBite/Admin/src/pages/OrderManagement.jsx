import { useEffect, useState } from "react";
import { ShoppingBag, RefreshCw } from "lucide-react";
import api from "../services/api";

const STATUSES = [
  "Pending",
  "Confirmed",
  "Preparing",
  "Out for Delivery",
  "Delivered",
  "Cancelled"
];

export default function OrderManagement() {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [updating, setUpdating] = useState(null);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  const fetchOrders = async () => {
    setError("");

    try {
      const response = await api.get("/api/orders/all?page=1&limit=100");
      setOrders(response.data.orders || []);
    } catch (err) {
      setError(err.response?.data?.message || "Unable to load orders");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchOrders();
  }, []);

  const updateStatus = async (order, status) => {
    if (order.status === "Cancelled" || updating) return;

    setUpdating(order._id);
    setError("");
    setMessage("");

    try {
      const response = await api.put(
        `/api/orders/status/${order._id}`,
        { status }
      );

      setOrders((previous) =>
        previous.map((item) =>
          item._id === order._id ? response.data.order : item
        )
      );

      setMessage(response.data.message || "Order status updated");
    } catch (err) {
      setError(err.response?.data?.message || "Unable to update order");
      await fetchOrders();
    } finally {
      setUpdating(null);
    }
  };

  return (
    <section className="dashboard-section" id="orders">
      <div className="section-heading">
        <h2><ShoppingBag size={22} /> Order Management</h2>

        <button type="button" onClick={fetchOrders} className="refresh-button">
          <RefreshCw size={16} /> Refresh
        </button>
      </div>

      {message && <p className="success-message">{message}</p>}
      {error && <p className="error-message">{error}</p>}

      {loading ? (
        <p>Loading orders...</p>
      ) : orders.length === 0 ? (
        <p>No orders available.</p>
      ) : (
        <div className="orders-list">
          {orders.map((order) => (
            <article className="admin-order-card" key={order._id}>
              <div className="order-card-header">
                <div>
                  <h3>Order #{order._id.slice(-6)}</h3>
                  <p>
                    {order.userId?.name || "Customer"} ·{" "}
                    {order.userId?.email || "No email"}
                  </p>
                </div>

                <strong>
                  ₹{Number(order.amount).toLocaleString("en-IN")}
                </strong>
              </div>

              <div className="order-details">
                <p><strong>Phone:</strong> {order.phone}</p>
                <p><strong>Address:</strong> {order.address}</p>
                <p>
                  <strong>Payment:</strong>{" "}
                  {order.paymentStatus || "Not specified"}
                </p>
                <p>
                  <strong>Date:</strong>{" "}
                  {new Date(order.createdAt).toLocaleString("en-IN")}
                </p>
              </div>

              <div className="order-items">
                <strong>Items</strong>
                {order.items?.map((item, index) => (
                  <p key={`${item.foodId || item.name}-${index}`}>
                    {item.name} × {item.quantity} — ₹
                    {(Number(item.price) * Number(item.quantity)).toLocaleString("en-IN")}
                  </p>
                ))}
              </div>

              <div className="status-control">
                <label htmlFor={`status-${order._id}`}>
                  Order Status
                </label>

                <select
                  id={`status-${order._id}`}
                  value={order.status}
                  disabled={order.status === "Cancelled" || updating === order._id}
                  onChange={(e) => updateStatus(order, e.target.value)}
                >
                  {STATUSES.map((status) => (
                    <option
                      key={status}
                      value={status}
                      disabled={
                        status === "Cancelled" &&
                        order.paymentStatus === "Paid"
                      }
                    >
                      {status}
                    </option>
                  ))}
                </select>

                {updating === order._id && <span>Updating...</span>}
                {order.status === "Cancelled" && (
                  <span>This order is locked.</span>
                )}
                {order.paymentStatus === "Paid" && order.status !== "Cancelled" && (
                  <span>Paid orders cannot be cancelled without a refund.</span>
                )}
              </div>
            </article>
          ))}
        </div>
      )}
    </section>
  );
}