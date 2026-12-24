import { useEffect, useState } from "react";
import { Plus, Trash2, Utensils } from "lucide-react";
import api from "../services/api";

const API_URL = import.meta.env.VITE_API_URL?.replace(/\/$/, "");

export default function FoodManagement() {
  const [foods, setFoods] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const [form, setForm] = useState({
    name: "",
    description: "",
    price: "",
    category: "",
    image: null
  });

  const fetchFoods = async () => {
    try {
      const response = await api.get("/api/admin/food");
      setFoods(response.data.foods || []);
    } catch (err) {
      setError(err.response?.data?.message || "Unable to load food items");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchFoods();
  }, []);

  const handleChange = (e) => {
    const { name, value, files } = e.target;

    setForm((previous) => ({
      ...previous,
      [name]: name === "image" ? files?.[0] || null : value
    }));
  };

  const handleAddFood = async (e) => {
    e.preventDefault();
    setMessage("");
    setError("");
    setSaving(true);

    try {
      const formData = new FormData();

      formData.append("name", form.name);
      formData.append("description", form.description);
      formData.append("price", form.price);
      formData.append("category", form.category);
      formData.append("image", form.image);

      const response = await api.post("/api/admin/food", formData);

      setMessage(response.data.message || "Food added successfully");

      setForm({
        name: "",
        description: "",
        price: "",
        category: "",
        image: null
      });

      e.target.reset();
      await fetchFoods();
    } catch (err) {
      setError(err.response?.data?.message || "Failed to add food");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm("Are you sure you want to delete this food item?")) {
      return;
    }

    setMessage("");
    setError("");

    try {
      const response = await api.delete(`/api/admin/food/${id}`);

      setMessage(response.data.message || "Food deleted successfully");
      setFoods((previous) => previous.filter((food) => food._id !== id));
    } catch (err) {
      setError(err.response?.data?.message || "Failed to delete food item");
    }
  };

  return (
    <section className="dashboard-section" id="food">
      <h2><Utensils size={22} /> Food Management</h2>

      {message && <p className="success-message">{message}</p>}
      {error && <p className="error-message">{error}</p>}

      <form className="food-form" onSubmit={handleAddFood}>
        <h3><Plus size={20} /> Add New Food</h3>

        <input
          name="name"
          placeholder="Food name"
          value={form.name}
          onChange={handleChange}
          minLength={2}
          maxLength={100}
          required
        />

        <textarea
          name="description"
          placeholder="Food description"
          value={form.description}
          onChange={handleChange}
          maxLength={1000}
          required
        />

        <input
          name="price"
          type="number"
          placeholder="Price (₹)"
          min="0"
          max="1000000"
          step="0.01"
          value={form.price}
          onChange={handleChange}
          required
        />

        <input
          name="category"
          placeholder="Category (e.g. Main Course)"
          value={form.category}
          onChange={handleChange}
          maxLength={50}
          required
        />

        <label htmlFor="food-image">Food image</label>
        <input
          id="food-image"
          name="image"
          type="file"
          accept="image/*"
          onChange={handleChange}
          required
        />

        <button type="submit" disabled={saving}>
          {saving ? "Adding..." : "Add Food Item"}
        </button>
      </form>

      <h3>Existing Food Items</h3>

      {loading ? (
        <p>Loading food items...</p>
      ) : foods.length === 0 ? (
        <p>No food items found.</p>
      ) : (
        <div className="food-grid">
          {foods.map((food) => (
            <article className="food-admin-card" key={food._id}>
              <img
                src={`${API_URL}/uploads/${encodeURIComponent(food.image)}`}
                alt={food.name}
              />

              <div className="food-admin-info">
                <h3>{food.name}</h3>
                <p>{food.category}</p>
                <strong>₹{Number(food.price).toLocaleString("en-IN")}</strong>

                <button
                  type="button"
                  className="delete-button"
                  onClick={() => handleDelete(food._id)}
                >
                  <Trash2 size={16} /> Delete
                </button>
              </div>
            </article>
          ))}
        </div>
      )}
    </section>
  );
}