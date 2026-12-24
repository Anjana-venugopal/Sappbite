import { Link, useLocation } from "react-router-dom";

function OrderSuccess() {
  const location = useLocation();
  const order = location.state?.order;

  return (
    <div className="empty-cart">
      <h1>🎉 Order Placed Successfully!</h1>

      <p>Thank you for ordering from SappBite.</p>

      {order && (
        <div>
          <h3>Order Details</h3>
          <p>Order ID: {order._id}</p>
          <p>Total Amount: ₹{order.amount}</p>
          <p>Status: {order.status}</p>
        </div>
      )}

      <Link to="/my-orders">View My Orders</Link>
      <br />
      <br />
      <Link to="/">Continue Shopping</Link>
    </div>
  );
}

export default OrderSuccess;