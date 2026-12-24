import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  Utensils,
  ShoppingBag,
  IndianRupee,
  LogOut,
  LayoutDashboard
} from "lucide-react";

import api from "../services/api";
import { useAuth } from "../context/AuthContext";
import FoodManagement from "./FoodManagement";
import OrderManagement from "./OrderManagement";

export default function Dashboard() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const [foods, setFoods] = useState([]);
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchDashboard = async () => {
      try {
        const [foodResponse, orderResponse] = await Promise.all([
          api.get("/api/admin/food"),
          api.get("/api/orders/all?page=1&limit=100")
        ]);

        setFoods(foodResponse.data.foods || []);
        setOrders(orderResponse.data.orders || []);
      } catch (error) {
        console.error("Dashboard loading error:", error);
      } finally {
        setLoading(false);
      }
    };

    fetchDashboard();
  }, []);

  const handleLogout = async () => {
    try {
      await logout();
    } finally {
      navigate("/login", { replace: true });
    }
  };

  const revenue = orders
    .filter((order) => order.paymentStatus === "Paid")
    .reduce((total, order) => total + Number(order.amount || 0), 0);

  return (
    <div className="admin-dashboard">
      <aside className="admin-sidebar">
        <h2>SappBite</h2>
        <p>ADMIN PANEL</p>

        <nav>
          <a href="#overview" className="active">
            <LayoutDashboard size={18} /> Dashboard
          </a>
          <a href="#food">
            <Utensils size={18} /> Food Management
          </a>
          <a href="#orders">
            <ShoppingBag size={18} /> Order Management
          </a>
        </nav>

        <button onClick={handleLogout} className="logout-button">
          <LogOut size={18} /> Logout
        </button>
      </aside>

      <main className="admin-main" id="overview">
        <header className="admin-header">
          <div>
            <h1>Dashboard</h1>
            <p>Welcome, {user?.name || "Admin"}</p>
          </div>
        </header>

        {loading ? (
          <p>Loading dashboard...</p>
        ) : (
          <section className="stats-grid">
            <div className="stat-card">
              <Utensils size={25} />
              <p>Total Food Items</p>
              <h2>{foods.length}</h2>
            </div>

            <div className="stat-card">
              <ShoppingBag size={25} />
              <p>Total Orders</p>
              <h2>{orders.length}</h2>
            </div>

            <div className="stat-card">
              <IndianRupee size={25} />
              <p>Paid Revenue</p>
              <h2>₹{revenue.toLocaleString("en-IN")}</h2>
            </div>
          </section>
        )}

        <FoodManagement />
        <OrderManagement />
      </main>
    </div>
  );
}