import { useEffect, useMemo, useState } from 'react';
import axios from 'axios';
import './App.css';

const API_BASE = 'http://localhost:8080/api';
const USERS_KEY = 'posUsers';
const CURRENT_USER_KEY = 'posCurrentUser';

function ensureDefaultUsers() {
  const existingRaw = window.localStorage.getItem(USERS_KEY);
  if (existingRaw) {
    return JSON.parse(existingRaw);
  }

  const defaults = [
    {
      id: 'u-admin',
      username: 'admin',
      password: 'admin123',
      role: 'ADMIN',
      active: true,
    },
    {
      id: 'u-cashier',
      username: 'cashier',
      password: 'cashier123',
      role: 'CASHIER',
      active: true,
    },
  ];
  window.localStorage.setItem(USERS_KEY, JSON.stringify(defaults));
  return defaults;
}

function loadUsers() {
  try {
    return ensureDefaultUsers();
  } catch {
    return ensureDefaultUsers();
  }
}

function saveUsers(users) {
  window.localStorage.setItem(USERS_KEY, JSON.stringify(users));
}

function loadCurrentUser() {
  try {
    const raw = window.localStorage.getItem(CURRENT_USER_KEY);
    if (!raw) return null;
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

function saveCurrentUser(user) {
  if (!user) {
    window.localStorage.removeItem(CURRENT_USER_KEY);
  } else {
    window.localStorage.setItem(CURRENT_USER_KEY, JSON.stringify(user));
  }
}

function App() {
  const [currentUser, setCurrentUser] = useState(() => loadCurrentUser());
  const [activeRole, setActiveRole] = useState('cashier'); // 'cashier' | 'admin'
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    // initialise default demo users on first load
    loadUsers();
  }, []);

  useEffect(() => {
    if (!currentUser) {
      return;
    }

    const roleFromUser = currentUser.role === 'ADMIN' ? 'admin' : 'cashier';
    setActiveRole(roleFromUser);

    const loadProducts = async () => {
      setLoading(true);
      setError('');
      try {
        const res = await axios.get(`${API_BASE}/products`);
        const productsData = res.data || [];
        console.log('Loaded products:', productsData);
        setProducts(productsData);
      } catch (e) {
        console.error(e);
        setError('Unable to load products from server.');
      } finally {
        setLoading(false);
      }
    };
    loadProducts();
  }, [currentUser]);

  const handleProductCreatedOrUpdated = async (product) => {
    console.log('Product saved, response:', product);
    // Reload all products to ensure we have the latest data including images
    try {
      const res = await axios.get(`${API_BASE}/products`);
      const updatedProducts = res.data || [];
      console.log('Reloaded products with images:', updatedProducts);
      setProducts(updatedProducts);
    } catch (err) {
      console.error('Error reloading products:', err);
      // Fallback to local update
      setProducts((prev) => {
        const exists = prev.find((p) => p.id === product.id);
        if (exists) {
          return prev.map((p) => (p.id === product.id ? product : p));
        }
        return [...prev, product];
      });
    }
  };

  const handleProductDeleted = (id) => {
    setProducts((prev) => prev.filter((p) => p.id !== id));
  };

  const handleLogin = (user) => {
    setCurrentUser(user);
    saveCurrentUser(user);
  };

  const handleLogout = () => {
    setCurrentUser(null);
    saveCurrentUser(null);
    setProducts([]);
  };

  if (!currentUser) {
    return <LoginView onLogin={handleLogin} />;
  }

  const isAdmin = currentUser.role === 'ADMIN';

  return (
    <div className="app-root">
      <header className="app-header">
        <div className="brand">
          <span className="brand-mark">POS</span>
          <span className="brand-text">Smart Billing</span>
        </div>
        <div className="header-right">
          <nav className="role-switch">
            <button
              className={`role-btn ${activeRole === 'cashier' ? 'active' : ''}`}
              onClick={() => setActiveRole('cashier')}
            >
              Cashier
            </button>
            {isAdmin && (
              <button
                className={`role-btn ${activeRole === 'admin' ? 'active' : ''}`}
                onClick={() => setActiveRole('admin')}
              >
                Admin
              </button>
            )}
          </nav>
          <div className="user-badge">
            <span className="user-name">{currentUser.username}</span>
            <span className="user-role-pill">
              {currentUser.role === 'ADMIN' ? 'Admin' : 'Cashier'}
            </span>
            <button className="link-btn" onClick={handleLogout}>
              Logout
            </button>
          </div>
        </div>
      </header>

      <main className="app-main">
        {loading && <div className="info-banner">Loading products…</div>}
        {error && <div className="error-banner">{error}</div>}

        {activeRole === 'cashier' ? (
          <CashierView products={products} />
        ) : (
          <AdminView
            products={products}
            onProductSaved={handleProductCreatedOrUpdated}
            onProductDeleted={handleProductDeleted}
          />
        )}
      </main>
    </div>
  );
}

function LoginView({ onLogin }) {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = (e) => {
    e.preventDefault();
    setSubmitting(true);
    setError('');

    try {
      const users = loadUsers();
      const user = users.find(
        (u) => u.username === username && u.password === password && u.active
      );

      if (!user) {
        setError('Invalid credentials or inactive account.');
        setSubmitting(false);
        return;
      }

      onLogin({ id: user.id, username: user.username, role: user.role });
    } catch (err) {
      console.error(err);
      setError('Something went wrong during login.');
      setSubmitting(false);
    }
  };

  return (
    <div className="login-root">
      <div className="login-card">
        <div className="login-brand">
          <span className="brand-mark">POS</span>
          <span className="brand-text">Smart Billing</span>
        </div>
        <h1 className="login-title">Sign in</h1>
        <p className="login-subtitle">
          Demo accounts: <strong>admin/admin123</strong> or{' '}
          <strong>cashier/cashier123</strong>
        </p>
        {error && <div className="error-banner">{error}</div>}
        <form className="form" onSubmit={handleSubmit}>
          <label className="field">
            <span>Username</span>
            <input
              type="text"
              autoComplete="username"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              required
            />
          </label>
          <label className="field">
            <span>Password</span>
            <input
              type="password"
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
          </label>
          <button
            type="submit"
            className="primary-btn login-btn"
            disabled={submitting}
          >
            {submitting ? 'Signing in…' : 'Sign in'}
          </button>
        </form>
      </div>
    </div>
  );
}

function CashierView({ products }) {
  const [search, setSearch] = useState('');
  const [cart, setCart] = useState([]);
  const [showPaymentModal, setShowPaymentModal] = useState(false);
  const [customerName, setCustomerName] = useState('');
  const [customerTelephone, setCustomerTelephone] = useState('');
  const [paymentMethod, setPaymentMethod] = useState('cash'); // 'cash' | 'card'
  const [cardDetails, setCardDetails] = useState({
    cardNumber: '',
    expiryDate: '',
    cvv: '',
    cardholderName: '',
  });

  const filteredProducts = useMemo(() => {
    const term = search.toLowerCase();
    return products.filter(
      (p) =>
        p.name?.toLowerCase().includes(term) ||
        p.sku?.toLowerCase().includes(term) ||
        p.category?.toLowerCase().includes(term)
    );
  }, [products, search]);

  const addToCart = (product) => {
    setCart((prev) => {
      const existing = prev.find((item) => item.id === product.id);
      if (existing) {
        return prev.map((item) =>
          item.id === product.id
            ? { ...item, quantity: item.quantity + 1 }
            : item
        );
      }
      return [...prev, { ...product, quantity: 1 }];
    });
  };

  const updateQuantity = (id, quantity) => {
    const q = Number(quantity);
    if (Number.isNaN(q) || q <= 0) {
      setCart((prev) => prev.filter((item) => item.id !== id));
      return;
    }
    setCart((prev) =>
      prev.map((item) => (item.id === id ? { ...item, quantity: q } : item))
    );
  };

  const removeFromCart = (id) => {
    setCart((prev) => prev.filter((item) => item.id !== id));
  };

  const totals = useMemo(() => {
    const sub = cart.reduce(
      (sum, item) => sum + (item.price || 0) * item.quantity,
      0
    );
    const tax = sub * 0.07;
    const grand = sub + tax;
    return {
      subtotal: sub,
      tax,
      total: grand,
    };
  }, [cart]);

  const handlePrintBill = () => {
    if (cart.length === 0) {
      alert('Cart is empty. Add items to print bill.');
      return;
    }

    const printWindow = window.open('', '_blank');
    const currentDate = new Date().toLocaleString();
    
    const receiptHTML = `
      <!DOCTYPE html>
      <html>
        <head>
          <title>Receipt</title>
          <style>
            @media print {
              body { margin: 0; }
            }
            body {
              font-family: 'Courier New', monospace;
              max-width: 300px;
              margin: 20px auto;
              padding: 20px;
              background: white;
            }
            .receipt-header {
              text-align: center;
              border-bottom: 2px dashed #000;
              padding-bottom: 10px;
              margin-bottom: 15px;
            }
            .receipt-header h1 {
              margin: 0;
              font-size: 24px;
              font-weight: bold;
            }
            .receipt-header p {
              margin: 5px 0;
              font-size: 12px;
            }
            .receipt-items {
              margin: 15px 0;
            }
            .receipt-item {
              display: flex;
              justify-content: space-between;
              margin-bottom: 8px;
              font-size: 13px;
            }
            .receipt-item-name {
              flex: 1;
            }
            .receipt-item-qty {
              margin: 0 10px;
            }
            .receipt-item-price {
              text-align: right;
              min-width: 60px;
            }
            .receipt-divider {
              border-top: 1px dashed #000;
              margin: 10px 0;
            }
            .receipt-totals {
              margin-top: 15px;
            }
            .receipt-total-row {
              display: flex;
              justify-content: space-between;
              margin-bottom: 5px;
              font-size: 13px;
            }
            .receipt-total-row.grand {
              font-weight: bold;
              font-size: 16px;
              border-top: 2px solid #000;
              padding-top: 10px;
              margin-top: 10px;
            }
            .receipt-footer {
              text-align: center;
              margin-top: 20px;
              padding-top: 15px;
              border-top: 2px dashed #000;
              font-size: 11px;
            }
          </style>
        </head>
        <body>
          <div class="receipt-header">
            <h1>POS SMART BILLING</h1>
            <p>Receipt</p>
            <p>${currentDate}</p>
          </div>
          <div class="receipt-items">
            ${cart.map(item => `
              <div class="receipt-item">
                <span class="receipt-item-name">${item.name}</span>
                <span class="receipt-item-qty">x${item.quantity}</span>
                <span class="receipt-item-price">$${(item.price * item.quantity).toFixed(2)}</span>
              </div>
            `).join('')}
          </div>
          <div class="receipt-divider"></div>
          <div class="receipt-totals">
            <div class="receipt-total-row">
              <span>Subtotal:</span>
              <span>$${totals.subtotal.toFixed(2)}</span>
            </div>
            <div class="receipt-total-row">
              <span>Tax (7%):</span>
              <span>$${totals.tax.toFixed(2)}</span>
            </div>
            <div class="receipt-total-row grand">
              <span>TOTAL:</span>
              <span>$${totals.total.toFixed(2)}</span>
            </div>
          </div>
          <div class="receipt-footer">
            <p>Thank you for your purchase!</p>
            <p>Have a great day!</p>
          </div>
        </body>
      </html>
    `;

    printWindow.document.write(receiptHTML);
    printWindow.document.close();
    printWindow.focus();
    setTimeout(() => {
      printWindow.print();
      printWindow.close();
    }, 250);
  };

  return (
    <div className="two-column">
      <section className="panel">
        <div className="panel-header">
          <h2>Products</h2>
          <input
            type="text"
            className="search-input"
            placeholder="Search by name, SKU, category…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        {filteredProducts.length > 0 && (
          <div style={{ padding: '8px', fontSize: '12px', color: '#666' }}>
            Showing {filteredProducts.length} product(s)
          </div>
        )}
        <div className="product-grid">
          {filteredProducts.map((p) => (
            <button
              key={p.id}
              className="product-card"
              onClick={() => addToCart(p)}
            >
              <div className="product-image">
                {p.imageUrl && p.imageUrl.trim() !== '' ? (
                  <img src={p.imageUrl} alt={p.name} onError={(e) => {
                    console.error('Image failed to load for product:', p.name, p.imageUrl);
                    e.target.style.display = 'none';
                    e.target.parentElement.innerHTML = '<div class="product-image-placeholder"><span>📦</span></div>';
                  }} />
                ) : (
                  <div className="product-image-placeholder">
                    <span>📦</span>
                  </div>
                )}
              </div>
              <div className="product-name">{p.name}</div>
              <div className="product-meta">
                <span>{p.sku || 'No SKU'}</span>
                <span className="pill">
                  {p.category || 'Uncategorized'}
                </span>
              </div>
              <div className="product-footer">
                <span className="price">
                  ${Number(p.price || 0).toFixed(2)}
                </span>
                {p.stockQuantity != null && (
                  <span className="stock">
                    Stock: {p.stockQuantity}
                  </span>
                )}
              </div>
            </button>
          ))}
          {filteredProducts.length === 0 && (
            <div className="empty-state">
              No products found. Ask admin to add items.
            </div>
          )}
        </div>
      </section>

      <section className="panel">
        <div className="panel-header">
          <h2>Current Bill</h2>
        </div>
        <div className="cart-list">
          {cart.map((item) => (
            <div key={item.id} className="cart-row">
              <div className="cart-image">
                {item.imageUrl ? (
                  <img src={item.imageUrl} alt={item.name} />
                ) : (
                  <div className="cart-image-placeholder">
                    <span>📦</span>
                  </div>
                )}
              </div>
              <div className="cart-main">
                <div className="cart-name">{item.name}</div>
                <div className="cart-meta">
                  <span>${Number(item.price || 0).toFixed(2)}</span>
                  {item.sku && <span className="pill">{item.sku}</span>}
                </div>
              </div>
              <div className="cart-controls">
                <input
                  type="number"
                  min={1}
                  value={item.quantity}
                  onChange={(e) =>
                    updateQuantity(item.id, e.target.value)
                  }
                />
                <span className="line-total">
                  ${Number(item.price || 0 * item.quantity).toFixed(2)}
                </span>
                <button
                  className="link-btn"
                  onClick={() => removeFromCart(item.id)}
                >
                  Remove
                </button>
              </div>
            </div>
          ))}

          {cart.length === 0 && (
            <div className="empty-state">
              Cart is empty. Tap a product to add it here.
            </div>
          )}
        </div>

        <div className="customer-info">
          <h3>Customer Information</h3>
          <div className="customer-fields">
            <label className="field">
              <span>Customer Name</span>
              <input
                type="text"
                placeholder="Enter customer name"
                value={customerName}
                onChange={(e) => setCustomerName(e.target.value)}
              />
            </label>
            <label className="field">
              <span>Telephone Number</span>
              <input
                type="tel"
                placeholder="Enter telephone number"
                value={customerTelephone}
                onChange={(e) => setCustomerTelephone(e.target.value)}
              />
            </label>
          </div>
        </div>

        <div className="totals">
          <div className="totals-row">
            <span>Subtotal</span>
            <span>${totals.subtotal.toFixed(2)}</span>
          </div>
          <div className="totals-row">
            <span>Tax (7%)</span>
            <span>${totals.tax.toFixed(2)}</span>
          </div>
          <div className="totals-row total">
            <span>Total</span>
            <span>${totals.total.toFixed(2)}</span>
          </div>
          <div className="payment-actions">
            <button
              className="secondary-btn print-btn"
              disabled={cart.length === 0}
              onClick={handlePrintBill}
            >
              🖨️ Print Bill
            </button>
            <button
              className="primary-btn"
              disabled={cart.length === 0}
              onClick={() => setShowPaymentModal(true)}
            >
              Complete Payment
            </button>
          </div>
        </div>
      </section>

      {showPaymentModal && (
        <PaymentModal
          totals={totals}
          cart={cart}
          customerName={customerName}
          customerTelephone={customerTelephone}
          paymentMethod={paymentMethod}
          onPaymentMethodChange={setPaymentMethod}
          cardDetails={cardDetails}
          onCardDetailsChange={setCardDetails}
          onClose={() => {
            setShowPaymentModal(false);
            setPaymentMethod('cash');
            setCardDetails({
              cardNumber: '',
              expiryDate: '',
              cvv: '',
              cardholderName: '',
            });
          }}
          onComplete={() => {
            setCart([]);
            setCustomerName('');
            setCustomerTelephone('');
            setShowPaymentModal(false);
            setPaymentMethod('cash');
            setCardDetails({
              cardNumber: '',
              expiryDate: '',
              cvv: '',
              cardholderName: '',
            });
          }}
        />
      )}
    </div>
  );
}

function AdminView({ products, onProductSaved, onProductDeleted }) {
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState({
    name: '',
    sku: '',
    category: '',
    price: '',
    stockQuantity: '',
    imageUrl: '',
  });
  const [imagePreview, setImagePreview] = useState(null);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');

  const startNew = () => {
    setEditing(null);
    setForm({
      name: '',
      sku: '',
      category: '',
      price: '',
      stockQuantity: '',
      imageUrl: '',
    });
    setImagePreview(null);
    setMessage('');
  };

  const startEdit = (product) => {
    setEditing(product);
    setForm({
      name: product.name || '',
      sku: product.sku || '',
      category: product.category || '',
      price: product.price != null ? String(product.price) : '',
      stockQuantity:
        product.stockQuantity != null
          ? String(product.stockQuantity)
          : '',
      imageUrl: product.imageUrl || '',
    });
    setImagePreview(product.imageUrl || null);
    setMessage('');
  };

  const handleChange = (field, value) => {
    setForm((prev) => ({ ...prev, [field]: value }));
  };

  const handleImageChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) {
      setImagePreview(null);
      setForm((prev) => ({ ...prev, imageUrl: '' }));
      return;
    }

    if (!file.type.startsWith('image/')) {
      setMessage('Please select an image file.');
      return;
    }

    if (file.size > 2 * 1024 * 1024) {
      setMessage('Image size should be less than 2MB.');
      return;
    }

    const reader = new FileReader();
    reader.onloadend = () => {
      const base64String = reader.result;
      setImagePreview(base64String);
      setForm((prev) => ({ ...prev, imageUrl: base64String }));
      setMessage('');
    };
    reader.onerror = () => {
      setMessage('Failed to read image file.');
    };
    reader.readAsDataURL(file);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    setMessage('');
    try {
      const payload = {
        name: form.name.trim(),
        sku: form.sku.trim() || null,
        category: form.category.trim() || null,
        price: form.price ? Number(form.price) : 0,
        stockQuantity: form.stockQuantity
          ? Number(form.stockQuantity)
          : 0,
        imageUrl: form.imageUrl || null,
      };

      let res;
      if (editing?.id) {
        res = await axios.put(
          `${API_BASE}/products/${editing.id}`,
          payload
        );
      } else {
        res = await axios.post(`${API_BASE}/products`, payload);
      }

      console.log('Product saved with response:', res.data);
      onProductSaved(res.data);
      setMessage('Product saved successfully.');
      if (!editing) {
        startNew();
      }
    } catch (err) {
      console.error(err);
      setMessage('Failed to save product. Check backend logs.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (product) => {
    if (!window.confirm(`Delete product "${product.name}"?`)) return;
    try {
      await axios.delete(`${API_BASE}/products/${product.id}`);
      onProductDeleted(product.id);
      if (editing?.id === product.id) {
        startNew();
      }
      setMessage('Product deleted.');
    } catch (err) {
      console.error(err);
      setMessage('Failed to delete product.');
    }
  };

  return (
    <div className="admin-root">
      <div className="two-column">
        <section className="panel">
          <div className="panel-header">
            <h2>Products</h2>
            <button className="secondary-btn" onClick={startNew}>
              + New Product
            </button>
          </div>
          <div className="table-wrapper">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Name</th>
                  <th>SKU</th>
                  <th>Category</th>
                  <th className="numeric">Price</th>
                  <th className="numeric">Stock</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {products.map((p) => (
                  <tr key={p.id}>
                    <td>{p.name}</td>
                    <td>{p.sku || '-'}</td>
                    <td>{p.category || '-'}</td>
                    <td className="numeric">
                      ${Number(p.price || 0).toFixed(2)}
                    </td>
                    <td className="numeric">
                      {p.stockQuantity != null ? p.stockQuantity : '-'}
                    </td>
                    <td>
                      <button
                        className="link-btn"
                        onClick={() => startEdit(p)}
                      >
                        Edit
                      </button>
                      <button
                        className="link-btn danger"
                        onClick={() => handleDelete(p)}
                      >
                        Delete
                      </button>
                    </td>
                  </tr>
                ))}
                {products.length === 0 && (
                  <tr>
                    <td colSpan={6} className="empty-cell">
                      No products yet. Use “New Product” to add items.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </section>

        <section className="panel">
          <div className="panel-header">
            <h2>{editing ? 'Edit Product' : 'New Product'}</h2>
          </div>
          <form className="form" onSubmit={handleSubmit}>
            <label className="field">
              <span>Product name</span>
              <input
                type="text"
                value={form.name}
                onChange={(e) => handleChange('name', e.target.value)}
                required
              />
            </label>

            <label className="field">
              <span>SKU</span>
              <input
                type="text"
                value={form.sku}
                onChange={(e) => handleChange('sku', e.target.value)}
                placeholder="Optional code on barcode"
              />
            </label>

            <label className="field">
              <span>Category</span>
              <input
                type="text"
                value={form.category}
                onChange={(e) =>
                  handleChange('category', e.target.value)
                }
                placeholder="e.g. Beverages, Snacks"
              />
            </label>

            <label className="field">
              <span>Price</span>
              <input
                type="number"
                min="0"
                step="0.01"
                value={form.price}
                onChange={(e) => handleChange('price', e.target.value)}
                required
              />
            </label>

            <label className="field">
              <span>Stock quantity</span>
              <input
                type="number"
                min="0"
                step="1"
                value={form.stockQuantity}
                onChange={(e) =>
                  handleChange('stockQuantity', e.target.value)
                }
              />
            </label>

            <label className="field">
              <span>Product image</span>
              <input
                type="file"
                accept="image/*"
                onChange={handleImageChange}
              />
              {imagePreview && (
                <div className="image-preview">
                  <img src={imagePreview} alt="Preview" />
                  <button
                    type="button"
                    className="link-btn danger"
                    onClick={() => {
                      setImagePreview(null);
                      setForm((prev) => ({ ...prev, imageUrl: '' }));
                    }}
                  >
                    Remove image
                  </button>
                </div>
              )}
            </label>

            {message && <div className="info-banner">{message}</div>}

            <div className="form-actions">
              <button
                type="submit"
                className="primary-btn"
                disabled={saving}
              >
                {saving ? 'Saving…' : 'Save product'}
              </button>
              {editing && (
                <button
                  type="button"
                  className="secondary-btn"
                  onClick={startNew}
                >
                  Cancel edit
                </button>
              )}
            </div>
          </form>
        </section>
      </div>

      <section className="panel user-panel">
        <UserManagement />
      </section>

      <section className="panel sales-panel">
        <SalesReport />
      </section>
    </div>
  );
}

function PaymentModal({
  totals,
  cart,
  customerName,
  customerTelephone,
  paymentMethod,
  onPaymentMethodChange,
  cardDetails,
  onCardDetailsChange,
  onClose,
  onComplete,
}) {
  const [processing, setProcessing] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (paymentMethod === 'card') {
      if (
        !cardDetails.cardNumber ||
        !cardDetails.expiryDate ||
        !cardDetails.cvv ||
        !cardDetails.cardholderName
      ) {
        alert('Please fill all card details.');
        return;
      }
    }

    setProcessing(true);
    try {
      // Save sale to backend
      const saleItems = cart.map((item) => ({
        productId: item.id,
        productName: item.name,
        quantity: item.quantity,
        unitPrice: item.price,
        lineTotal: item.price * item.quantity,
      }));

      const saleData = {
        customerName: customerName || 'Walk-in Customer',
        customerTelephone: customerTelephone || '',
        paymentMethod: paymentMethod,
        subtotal: totals.subtotal,
        tax: totals.tax,
        total: totals.total,
        items: saleItems,
      };

      await axios.post(`${API_BASE}/sales`, saleData);

      alert(
        `Payment successful via ${paymentMethod === 'card' ? 'Card' : 'Cash'}!\nTotal: $${totals.total.toFixed(2)}`
      );
      onComplete();
    } catch (err) {
      console.error('Error saving sale:', err);
      alert('Payment processed but failed to save sale record.');
      onComplete();
    } finally {
      setProcessing(false);
    }
  };

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-content" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h2>Payment</h2>
          <button className="modal-close" onClick={onClose}>
            ×
          </button>
        </div>
        <div className="modal-body">
          <div className="payment-summary">
            <div className="totals-row">
              <span>Subtotal</span>
              <span>${totals.subtotal.toFixed(2)}</span>
            </div>
            <div className="totals-row">
              <span>Tax (7%)</span>
              <span>${totals.tax.toFixed(2)}</span>
            </div>
            <div className="totals-row total">
              <span>Total</span>
              <span>${totals.total.toFixed(2)}</span>
            </div>
          </div>

          <form className="form" onSubmit={handleSubmit}>
            <label className="field">
              <span>Payment method</span>
              <select
                value={paymentMethod}
                onChange={(e) => onPaymentMethodChange(e.target.value)}
              >
                <option value="cash">Cash</option>
                <option value="card">Card</option>
              </select>
            </label>

            {paymentMethod === 'card' && (
              <>
                <label className="field">
                  <span>Card number</span>
                  <input
                    type="text"
                    placeholder="1234 5678 9012 3456"
                    value={cardDetails.cardNumber}
                    onChange={(e) =>
                      onCardDetailsChange({
                        ...cardDetails,
                        cardNumber: e.target.value,
                      })
                    }
                    maxLength="19"
                    pattern="[0-9\s]{13,19}"
                  />
                </label>

                <div className="field-row">
                  <label className="field">
                    <span>Expiry date</span>
                    <input
                      type="text"
                      placeholder="MM/YY"
                      value={cardDetails.expiryDate}
                      onChange={(e) =>
                        onCardDetailsChange({
                          ...cardDetails,
                          expiryDate: e.target.value,
                        })
                      }
                      maxLength="5"
                      pattern="[0-9]{2}/[0-9]{2}"
                    />
                  </label>

                  <label className="field">
                    <span>CVV</span>
                    <input
                      type="text"
                      placeholder="123"
                      value={cardDetails.cvv}
                      onChange={(e) =>
                        onCardDetailsChange({
                          ...cardDetails,
                          cvv: e.target.value,
                        })
                      }
                      maxLength="4"
                      pattern="[0-9]{3,4}"
                    />
                  </label>
                </div>

                <label className="field">
                  <span>Cardholder name</span>
                  <input
                    type="text"
                    placeholder="John Doe"
                    value={cardDetails.cardholderName}
                    onChange={(e) =>
                      onCardDetailsChange({
                        ...cardDetails,
                        cardholderName: e.target.value,
                      })
                    }
                  />
                </label>
              </>
            )}

            <div className="form-actions">
              <button
                type="button"
                className="secondary-btn"
                onClick={onClose}
                disabled={processing}
              >
                Cancel
              </button>
              <button
                type="submit"
                className="primary-btn"
                disabled={processing}
              >
                {processing
                  ? 'Processing...'
                  : `Pay $${totals.total.toFixed(2)}`}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}

function UserManagement() {
  const [users, setUsers] = useState(() => loadUsers());
  const [form, setForm] = useState({
    username: '',
    password: '',
    role: 'CASHIER',
  });

  const handleChange = (field, value) => {
    setForm((prev) => ({ ...prev, [field]: value }));
  };

  const handleToggleActive = (id) => {
    const updated = users.map((u) =>
      u.id === id ? { ...u, active: !u.active } : u
    );
    setUsers(updated);
    saveUsers(updated);
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    const username = form.username.trim();
    if (!username || !form.password) return;

    if (users.some((u) => u.username === username)) {
      alert('Username already exists.');
      return;
    }

    const newUser = {
      id: `u-${Date.now()}`,
      username,
      password: form.password,
      role: form.role,
      active: true,
    };
    const updated = [...users, newUser];
    setUsers(updated);
    saveUsers(updated);
    setForm({ username: '', password: '', role: 'CASHIER' });
  };

  return (
    <div className="user-management">
      <div className="panel-header">
        <h2>User management</h2>
      </div>
      <div className="user-layout">
        <div className="table-wrapper">
          <table className="data-table">
            <thead>
              <tr>
                <th>Username</th>
                <th>Role</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {users.map((u) => (
                <tr key={u.id}>
                  <td>{u.username}</td>
                  <td>{u.role}</td>
                  <td>
                    <span
                      className={
                        u.active
                          ? 'status-pill status-active'
                          : 'status-pill status-inactive'
                      }
                    >
                      {u.active ? 'Active' : 'Inactive'}
                    </span>
                  </td>
                  <td>
                    <button
                      className="link-btn"
                      onClick={() => handleToggleActive(u.id)}
                    >
                      {u.active ? 'Deactivate' : 'Activate'}
                    </button>
                  </td>
                </tr>
              ))}
              {users.length === 0 && (
                <tr>
                  <td colSpan={4} className="empty-cell">
                    No users found.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
        <form className="form add-user-form" onSubmit={handleSubmit}>
          <label className="field">
            <span>Username</span>
            <input
              type="text"
              value={form.username}
              onChange={(e) => handleChange('username', e.target.value)}
              required
            />
          </label>
          <label className="field">
            <span>Password</span>
            <input
              type="password"
              value={form.password}
              onChange={(e) => handleChange('password', e.target.value)}
              required
            />
          </label>
          <label className="field">
            <span>Role</span>
            <select
              value={form.role}
              onChange={(e) => handleChange('role', e.target.value)}
            >
              <option value="CASHIER">Cashier</option>
              <option value="ADMIN">Admin</option>
            </select>
          </label>
          <div className="form-actions">
            <button type="submit" className="primary-btn">
              Add user
            </button>
          </div>
        </form>
      </div>
      </div>
  );
}

function SalesReport() {
  const [sales, setSales] = useState([]);
  const [loading, setLoading] = useState(false);
  const [startDate, setStartDate] = useState(
    new Date().toISOString().split('T')[0]
  );
  const [endDate, setEndDate] = useState(
    new Date().toISOString().split('T')[0]
  );
  const [summary, setSummary] = useState(null);

  const loadSales = async () => {
    setLoading(true);
    try {
      const res = await axios.get(
        `${API_BASE}/sales/range?startDate=${startDate}&endDate=${endDate}`
      );
      setSales(res.data || []);
    } catch (err) {
      console.error('Error loading sales:', err);
      setSales([]);
    } finally {
      setLoading(false);
    }
  };

  const loadSummary = async () => {
    try {
      const res = await axios.get(
        `${API_BASE}/sales/summary?startDate=${startDate}&endDate=${endDate}`
      );
      setSummary(res.data);
    } catch (err) {
      console.error('Error loading summary:', err);
    }
  };

  useEffect(() => {
    loadSales();
    loadSummary();
  }, [startDate, endDate]);

  const handleDateChange = () => {
    loadSales();
    loadSummary();
  };

  return (
    <div className="sales-report">
      <div className="panel-header">
        <h2>Sales Report</h2>
      </div>

      <div className="date-filters">
        <label className="field">
          <span>Start Date</span>
          <input
            type="date"
            value={startDate}
            onChange={(e) => setStartDate(e.target.value)}
            onBlur={handleDateChange}
          />
        </label>
        <label className="field">
          <span>End Date</span>
          <input
            type="date"
            value={endDate}
            onChange={(e) => setEndDate(e.target.value)}
            onBlur={handleDateChange}
          />
        </label>
        <button className="secondary-btn" onClick={handleDateChange}>
          Refresh
        </button>
      </div>

      {summary && (
        <div className="sales-summary">
          <div className="summary-card">
            <div className="summary-label">Total Sales</div>
            <div className="summary-value">{summary.salesCount}</div>
          </div>
          <div className="summary-card">
            <div className="summary-label">Total Revenue</div>
            <div className="summary-value">${summary.totalRevenue.toFixed(2)}</div>
          </div>
          <div className="summary-card">
            <div className="summary-label">Total Tax</div>
            <div className="summary-value">${summary.totalTax.toFixed(2)}</div>
          </div>
          <div className="summary-card">
            <div className="summary-label">Subtotal</div>
            <div className="summary-value">${summary.totalSubtotal.toFixed(2)}</div>
          </div>
        </div>
      )}

      <div className="table-wrapper">
        <table className="data-table">
          <thead>
            <tr>
              <th>Date & Time</th>
              <th>Customer</th>
              <th>Telephone</th>
              <th>Payment</th>
              <th className="numeric">Items</th>
              <th className="numeric">Total</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr>
                <td colSpan={6} className="empty-cell">
                  Loading sales...
                </td>
              </tr>
            ) : sales.length === 0 ? (
              <tr>
                <td colSpan={6} className="empty-cell">
                  No sales found for selected date range.
                </td>
              </tr>
            ) : (
              sales.map((sale) => (
                <tr key={sale.id}>
                  <td>
                    {new Date(sale.saleDate).toLocaleString()}
                  </td>
                  <td>{sale.customerName || 'Walk-in'}</td>
                  <td>{sale.customerTelephone || '-'}</td>
                  <td>
                    <span className="pill">
                      {sale.paymentMethod === 'card' ? '💳 Card' : '💵 Cash'}
                    </span>
                  </td>
                  <td className="numeric">
                    {sale.items?.length || 0}
                  </td>
                  <td className="numeric">
                    ${Number(sale.total || 0).toFixed(2)}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export default App;