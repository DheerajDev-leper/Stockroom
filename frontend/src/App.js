import React, { useEffect, useState, useMemo, useCallback } from "react";
import { api } from "./api";
import "./App.css";
import SummaryPanel from "./TaglineSection";
import Login from "./Login";

const LOW_STOCK_THRESHOLD = 5;

const emptyForm = { name: "", description: "", price: "", quantity: "" };

function BrandMark() {
  return (
    <svg className="brand-mark" viewBox="0 0 40 40" fill="none" aria-hidden="true">
      <path d="M20 3 L36 11.5 V28.5 L20 37 L4 28.5 V11.5 Z" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" />
      <path d="M4 11.5 L20 20 L36 11.5" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" />
      <path d="M20 20 V37" stroke="currentColor" strokeWidth="2" />
    </svg>
  );
}

function App() {
  const [token, setToken] = useState(() => sessionStorage.getItem("token"));
  const [username, setUsername] = useState(() => sessionStorage.getItem("username"));
  const [products, setProducts] = useState([]);
  const [form, setForm] = useState(emptyForm);
  const [editId, setEditId] = useState(null);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [filter, setFilter] = useState("");
  const [sortField, setSortField] = useState("id");
  const [sortDirection, setSortDirection] = useState("asc");

  // If any request comes back 401 (expired/invalid token), api.js clears
  // storage and fires this event so we can drop back to the login screen.
  useEffect(() => {
    const handleAuthLogout = () => {
      setToken(null);
      setUsername(null);
    };
    window.addEventListener("auth:logout", handleAuthLogout);
    return () => window.removeEventListener("auth:logout", handleAuthLogout);
  }, []);

  const handleLoginSuccess = (accessToken, user) => {
    sessionStorage.setItem("token", accessToken);
    sessionStorage.setItem("username", user);
    setToken(accessToken);
    setUsername(user);
  };

  const handleLogout = () => {
    sessionStorage.removeItem("token");
    sessionStorage.removeItem("username");
    setToken(null);
    setUsername(null);
    setProducts([]);
  };

  // Auto-dismiss messages after 5 seconds
  useEffect(() => {
    if (!message) return;
    const timer = setTimeout(() => setMessage(""), 5000);
    return () => clearTimeout(timer);
  }, [message]);

  useEffect(() => {
    if (!error) return;
    const timer = setTimeout(() => setError(""), 5000);
    return () => clearTimeout(timer);
  }, [error]);

  const fetchProducts = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.get("/products");
      setProducts(res.data);
      setError("");
    } catch (err) {
      setError("Couldn't load products. Is the server running?");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (token) fetchProducts();
  }, [token, fetchProducts]);

  const handleSort = (field) => {
    if (sortField === field) {
      setSortDirection((d) => (d === "asc" ? "desc" : "asc"));
    } else {
      setSortField(field);
      setSortDirection("asc");
    }
  };

  const filteredProducts = useMemo(() => {
    let filtered = products;
    const q = filter.trim().toLowerCase();
    if (q) {
      filtered = products.filter(
        (p) =>
          String(p.id).includes(q) ||
          p.name?.toLowerCase().includes(q) ||
          p.description?.toLowerCase().includes(q)
      );
    }

    return [...filtered].sort((a, b) => {
      let aVal = a[sortField];
      let bVal = b[sortField];

      if (sortField === "id" || sortField === "price" || sortField === "quantity") {
        aVal = Number(aVal);
        bVal = Number(bVal);
      } else {
        aVal = String(aVal ?? "").toLowerCase();
        bVal = String(bVal ?? "").toLowerCase();
      }

      if (aVal < bVal) return sortDirection === "asc" ? -1 : 1;
      if (aVal > bVal) return sortDirection === "asc" ? 1 : -1;
      return 0;
    });
  }, [products, filter, sortField, sortDirection]);

  const stats = useMemo(() => {
    const totalValue = products.reduce(
      (sum, p) => sum + Number(p.price || 0) * Number(p.quantity || 0),
      0
    );
    const lowStock = products.filter((p) => Number(p.quantity) < LOW_STOCK_THRESHOLD);
    const topItem = products.reduce(
      (top, p) => (!top || Number(p.price) > Number(top.price) ? p : top),
      null
    );
    return { totalValue, lowStock, topItem, count: products.length };
  }, [products]);

  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value });
  };

  const resetForm = () => {
    setForm(emptyForm);
    setEditId(null);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setMessage("");
    setError("");
    const payload = {
      name: form.name,
      description: form.description,
      price: Number(form.price),
      quantity: Number(form.quantity),
    };
    try {
      if (editId) {
        await api.put(`/products/${editId}`, payload);
        setMessage("Product updated.");
      } else {
        await api.post("/products", payload);
        setMessage("Product added.");
      }
      resetForm();
      await fetchProducts();
    } catch (err) {
      setError(err.response?.data?.detail || "That didn't go through. Try again.");
    } finally {
      setLoading(false);
    }
  };

  const handleEdit = (product) => {
    setForm({
      name: product.name,
      description: product.description,
      price: product.price,
      quantity: product.quantity,
    });
    setEditId(product.id);
    setMessage("");
    setError("");
  };

  const handleDelete = async (id) => {
    const ok = window.confirm("Remove this product from inventory?");
    if (!ok) return;
    setLoading(true);
    setMessage("");
    setError("");
    try {
      await api.delete(`/products/${id}`);
      setMessage("Product removed.");
      await fetchProducts();
    } catch (err) {
      setError("Couldn't remove that product.");
    } finally {
      setLoading(false);
    }
  };

  const currency = (n) => `Rs${Number(n || 0).toFixed(2)}`;
  const sku = (id) => `SKU-${String(id).padStart(4, "0")}`;

  if (!token) {
    return <Login onLogin={handleLoginSuccess} />;
  }

  return (
    <div className="app-shell">
      <header className="ledger-header">
        <div className="brand">
          <BrandMark />
          <div className="brand-text">
            <h1>Stockroom</h1>
            <span className="brand-sub">Inventory ledger</span>
          </div>
        </div>
        <div className="header-actions">
          <span className="user-chip">{username}</span>
          <button className="btn btn-ghost" onClick={fetchProducts} disabled={loading}>
            {loading ? "Refreshing…" : "Refresh"}
          </button>
          <button className="btn btn-ghost" onClick={handleLogout}>
            Log out
          </button>
        </div>
      </header>

      <div className="container">
        <div className="tally-bar">
          <div className="tally-item">
            <span className="tally-value">{stats.count}</span>
            <span className="tally-label">items</span>
          </div>
          <span className="tally-divider" />
          <div className="tally-item">
            <span className="tally-value">{currency(stats.totalValue)}</span>
            <span className="tally-label">on hand</span>
          </div>
          <span className="tally-divider" />
          <div className={`tally-item ${stats.lowStock.length ? "tally-warn" : ""}`}>
            <span className="tally-value">{stats.lowStock.length}</span>
            <span className="tally-label">low stock</span>
          </div>

          <div className="search-field">
            <svg viewBox="0 0 20 20" aria-hidden="true">
              <circle cx="8.5" cy="8.5" r="6" stroke="currentColor" strokeWidth="1.6" fill="none" />
              <path d="M13 13 L18 18" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
            </svg>
            <input
              type="text"
              placeholder="Search by SKU, name, or description"
              value={filter}
              onChange={(e) => setFilter(e.target.value)}
            />
          </div>
        </div>

        <div className="layout-grid">
          <div className="panel-stack">
            <section className="card form-card">
              <h2>{editId ? `Edit ${sku(editId)}` : "New entry"}</h2>
              <form onSubmit={handleSubmit} className="product-form">
                <label className="field">
                  <span>Name</span>
                  <input type="text" name="name" value={form.name} onChange={handleChange} required />
                </label>
                <label className="field field-wide">
                  <span>Description</span>
                  <input
                    type="text"
                    name="description"
                    value={form.description}
                    onChange={handleChange}
                    required
                  />
                </label>
                <label className="field">
                  <span>Price</span>
                  <input
                    type="number"
                    name="price"
                    value={form.price}
                    onChange={handleChange}
                    required
                    step="0.01"
                    min="0"
                  />
                </label>
                <label className="field">
                  <span>Quantity</span>
                  <input
                    type="number"
                    name="quantity"
                    value={form.quantity}
                    onChange={handleChange}
                    required
                    min="0"
                  />
                </label>
                <div className="form-actions">
                  <button className="btn" type="submit" disabled={loading}>
                    {editId ? "Save changes" : "Add product"}
                  </button>
                  {editId && (
                    <button type="button" className="btn btn-secondary" onClick={resetForm}>
                      Cancel
                    </button>
                  )}
                </div>
              </form>
              {message && <div className="toast toast-success">{message}</div>}
              {error && <div className="toast toast-error">{error}</div>}
            </section>

            <SummaryPanel stats={stats} currency={currency} sku={sku} />
          </div>

          <section className="card list-card">
            <h2>Products</h2>
            {loading && products.length === 0 ? (
              <div className="loader">Loading inventory…</div>
            ) : (
              <div className="scroll-x">
                <table className="product-table">
                  <thead>
                    <tr>
                      <th
                        className={`sortable ${sortField === "id" ? `sort-${sortDirection}` : ""}`}
                        onClick={() => handleSort("id")}
                      >
                        SKU
                      </th>
                      <th
                        className={`sortable ${sortField === "name" ? `sort-${sortDirection}` : ""}`}
                        onClick={() => handleSort("name")}
                      >
                        Name
                      </th>
                      <th>Description</th>
                      <th
                        className={`sortable ${sortField === "price" ? `sort-${sortDirection}` : ""}`}
                        onClick={() => handleSort("price")}
                      >
                        Price
                      </th>
                      <th
                        className={`sortable ${sortField === "quantity" ? `sort-${sortDirection}` : ""}`}
                        onClick={() => handleSort("quantity")}
                      >
                        Qty
                      </th>
                      <th className="actions-head">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredProducts.map((p) => (
                      <tr key={p.id} className={Number(p.quantity) < LOW_STOCK_THRESHOLD ? "row-low" : ""}>
                        <td className="sku-cell">{sku(p.id)}</td>
                        <td className="name-cell">{p.name}</td>
                        <td className="desc-cell" title={p.description}>
                          {p.description}
                        </td>
                        <td className="price-cell">{currency(p.price)}</td>
                        <td>
                          <span className={`stock-tag ${Number(p.quantity) < LOW_STOCK_THRESHOLD ? "stock-tag-low" : ""}`}>
                            {p.quantity}
                          </span>
                        </td>
                        <td>
                          <div className="row-actions">
                            <button className="btn btn-edit" onClick={() => handleEdit(p)}>
                              Edit
                            </button>
                            <button className="btn btn-delete" onClick={() => handleDelete(p.id)}>
                              Delete
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                    {filteredProducts.length === 0 && (
                      <tr>
                        <td colSpan={6} className="empty">
                          {filter ? "No products match that search." : "No products yet — add your first one."}
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </div>
      </div>
    </div>
  );
}

export default App;