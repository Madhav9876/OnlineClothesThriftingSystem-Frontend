import {
  BadgeCheck,
  ClipboardList,
  CreditCard,
  Filter,
  Leaf,
  LogOut,
  MapPin,
  PackageCheck,
  Plus,
  Search,
  ShoppingBag,
  ShoppingCart,
  Store,
  Trash2,
  Truck,
  UserRound
} from 'lucide-react';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { api, assetUrl, clearSession, getSession, saveSession } from './api.js';

const sizes = ['XS', 'S', 'M', 'L', 'XL', 'Free Size'];
const colors = ['Blue', 'Green', 'Black', 'White', 'Cream', 'Red', 'Pink'];
const types = ['Jacket', 'Shirt', 'Sweater', 'Dress', 'Pants', 'Kurta', 'Saree', 'Shoes'];
const genders = ['Men', 'Women', 'Kids', 'Unisex'];
const statuses = ['placed', 'in-progress', 'out-for-delivery', 'delivered'];
const paymentMethods = ['eSewa', 'Khalti', 'Cash on Delivery', 'Bank Transfer'];

function money(value) {
  return Math.round(Number(value || 0));
}

function getItemDeliveryCharge(item) {
  return money(item.product?.deliveryEstimate?.estimatedCost);
}

function getCartPricing(items, paymentMethod = '') {
  const subtotal = items.reduce((sum, item) => sum + money(item.product.price) * Number(item.quantity || 1), 0);
  const deliveryCharge = items.reduce((sum, item) => sum + getItemDeliveryCharge(item), 0);
  const serviceCharge = paymentMethod === 'Cash on Delivery' ? 10 : 0;
  return {
    subtotal,
    deliveryCharge,
    serviceCharge,
    total: subtotal + deliveryCharge + serviceCharge
  };
}

function getOrderPricing(order) {
  const subtotal = order.subtotal ?? money(order.product?.price) * Number(order.quantity || 1);
  const deliveryCharge = order.deliveryCharge ?? money(order.deliveryEstimate?.estimatedCost);
  const serviceCharge = order.serviceCharge ?? (order.paymentMethod === 'Cash on Delivery' ? 10 : 0);
  const total = order.total ?? subtotal + deliveryCharge + serviceCharge;
  return { subtotal, deliveryCharge, serviceCharge, total };
}

export function App() {
  const [session, setSession] = useState(getSession());
  const [products, setProducts] = useState([]);
  const [recommendations, setRecommendations] = useState([]);
  const [orders, setOrders] = useState([]);
  const [adminData, setAdminData] = useState({ users: [], products: [], orders: [] });
  const [sellerProducts, setSellerProducts] = useState([]);
  const [cart, setCart] = useState([]);
  const [filters, setFilters] = useState({ type: '', size: '', color: '', gender: '', brand: '', minPrice: '', maxPrice: '' });
  const [message, setMessage] = useState('');
  const [buyerNotice, setBuyerNotice] = useState('');
  const [sellerNotice, setSellerNotice] = useState('');
  const [isPublishing, setIsPublishing] = useState(false);
  const [activePage, setActivePage] = useState('shop');
  const notificationKeyRef = useRef('');
  const user = session?.user;
  const showToast = (text) => {
    setMessage(text);
    window.clearTimeout(window.puranaToastTimer);
    window.puranaToastTimer = window.setTimeout(() => setMessage(''), 3600);
  };

  const loadProducts = async () => {
    const data = await api.products(filters);
    setProducts(data);
  };

  const loadPrivateData = async () => {
    if (!user) return;
    if (user.role === 'admin') {
      setAdminData(await api.adminSummary());
      return;
    }

    const [orderData, listingData] = await Promise.all([
      api.orders(),
      user.role === 'seller' ? api.sellerProducts() : Promise.resolve([])
    ]);
    setOrders(orderData);
    setSellerProducts(listingData);

    if (user.role === 'seller') {
      const newOrders = orderData.filter((order) => order.status === 'placed');
      const key = `seller:${user.id}:${newOrders.map((order) => order.id).join(',')}`;
      if (newOrders.length && notificationKeyRef.current !== key) {
        notificationKeyRef.current = key;
        showToast(`${newOrders.length} new buyer order${newOrders.length > 1 ? 's' : ''} waiting in your seller dashboard.`);
      }
    }

    if (user.role === 'buyer') {
      const recommended = await api.recommendations(12);
      setRecommendations(recommended);

      const deliveryUpdates = orderData.filter((order) => order.status && order.status !== 'placed');
      const key = `buyer:${user.id}:${deliveryUpdates.map((order) => `${order.id}:${order.status}`).join(',')}`;
      if (deliveryUpdates.length && notificationKeyRef.current !== key) {
        notificationKeyRef.current = key;
        showToast(`${deliveryUpdates.length} ordered product${deliveryUpdates.length > 1 ? 's have' : ' has'} delivery status updates.`);
      }
    }
  };

  useEffect(() => {
    loadProducts().catch((error) => showToast(error.message));
  }, [filters]);

  useEffect(() => {
    loadPrivateData().catch((error) => showToast(error.message));
  }, [session]);

  const totals = useMemo(() => {
    const spent = orders.reduce((sum, order) => sum + Number(order.total || 0), 0);
    const inProgress = orders.filter((order) => order.status !== 'delivered').length;
    const listedValue = sellerProducts.reduce((sum, item) => sum + Number(item.price || 0), 0);
    const cartTotal = cart.reduce((sum, item) => sum + Number(item.product.price || 0) * item.quantity, 0);
    const cartCount = cart.reduce((sum, item) => sum + item.quantity, 0);
    return { spent, inProgress, listedValue, cartTotal, cartCount };
  }, [orders, sellerProducts, cart]);

  const handleAuth = (nextSession) => {
    saveSession(nextSession);
    setSession(nextSession);
    setActivePage(nextSession.user.role === 'seller' ? 'dashboard' : nextSession.user.role === 'admin' ? 'admin' : 'shop');
    showToast(`Welcome to Online Clothes Thrifting System, ${nextSession.user.name}`);
  };

  const logout = () => {
    clearSession();
    setSession(null);
    setActivePage('shop');
    setOrders([]);
    setAdminData({ users: [], products: [], orders: [] });
    setSellerProducts([]);
    setRecommendations([]);
    setCart([]);
    setMessage('');
    setBuyerNotice('');
    notificationKeyRef.current = '';
    showToast('Logged out successfully.');
  };

  const addToCart = (product, quantity) => {
    if (!user || user.role !== 'buyer') {
      showToast('Please login as a buyer to add items to cart.');
      return;
    }

    const stock = Math.max(0, Number(product.quantity || 0));
    if (stock < 1) {
      showToast(`${product.title} is out of stock.`);
      return;
    }

    const requestedQuantity = Math.min(stock, Math.max(1, Number(quantity || 1)));
    const currentCartItem = cart.find((item) => item.product.id === product.id);
    const currentQuantity = currentCartItem?.quantity || 0;
    const nextQuantity = Math.min(stock, currentQuantity + requestedQuantity);
    const addedQuantity = nextQuantity - currentQuantity;

    if (addedQuantity < 1) {
      showToast(`${product.title} is already at the maximum stock in your cart.`);
      return;
    }

    setCart((current) => {
      const exists = current.find((item) => item.product.id === product.id);
      if (exists) {
        return current.map((item) =>
          item.product.id === product.id ? { ...item, quantity: nextQuantity } : item
        );
      }
      return [...current, { product, quantity: nextQuantity }];
    });

    showToast(`${addedQuantity} x ${product.title} added to cart.`);
    setBuyerNotice(`${addedQuantity} x ${product.title} added to cart. Open your cart when you are ready to checkout.`);
  };

  const removeFromCart = (productId) => {
    setCart((current) => current.filter((item) => item.product.id !== productId));
  };

  const updateCartQuantity = (productId, quantity) => {
    setCart((current) =>
      current.map((item) => {
        if (item.product.id !== productId) return item;
        const stock = Math.max(1, Number(item.product.quantity || 1));
        const safeQuantity = Math.min(stock, Math.max(1, Number(quantity || 1)));
        return { ...item, quantity: safeQuantity };
      })
    );
  };

  const checkout = async ({ items, deliveryAddress, paymentMethod, paymentDetails }) => {
    if (!items.length) {
      showToast('Select at least one cart item before checkout.');
      return;
    }

    const placedOrders = [];
    for (const item of items) {
      const placed = await api.placeOrder({
        productId: item.product.id,
        quantity: item.quantity,
        deliveryAddress,
        paymentMethod,
        paymentDetails
      });
      placedOrders.push(placed);
    }

    const orderedIds = new Set(items.map((item) => item.product.id));
    setCart((current) => current.filter((item) => !orderedIds.has(item.product.id)));
    setActivePage('shop');
    const firstEstimate = placedOrders[0]?.deliveryEstimate?.estimatedText;
    const orderTotal = placedOrders.reduce((sum, order) => sum + money(order.total), 0);
    showToast(`Order confirmed with ${paymentMethod}. Total Rs. ${orderTotal}. ${firstEstimate ? `Estimated delivery: ${firstEstimate}.` : `Delivery address: ${deliveryAddress}`}`);
    await Promise.all([loadProducts(), loadPrivateData()]);
  };

  const createProduct = async (event) => {
    event.preventDefault();
    if (isPublishing) return;

    setIsPublishing(true);
    setSellerNotice('');
    const formData = new FormData(event.currentTarget);
    const form = event.currentTarget;

    try {
      const created = await api.createProduct(formData);
      form.reset();
      setSellerProducts((current) => [created, ...current.filter((item) => item.id !== created.id)]);
      setProducts((current) => [created, ...current.filter((item) => item.id !== created.id)]);
      showToast(`${created.title} listed successfully.`);
      setSellerNotice(`${created.title} has been published and added to your past listings.`);
      await Promise.all([loadProducts(), loadPrivateData()]);
    } catch (error) {
      showToast(error.message);
      setSellerNotice(error.message);
    } finally {
      setIsPublishing(false);
    }
  };

  const deleteProduct = async (product) => {
    const confirmed = window.confirm(`Remove "${product.title}" from your listings?`);
    if (!confirmed) return;

    try {
      await api.deleteProduct(product.id);
      setSellerProducts((current) => current.filter((item) => item.id !== product.id));
      setProducts((current) => current.filter((item) => item.id !== product.id));
      showToast(`${product.title} was removed from listings.`);
      setSellerNotice(`${product.title} has been removed.`);
      await Promise.all([loadProducts(), loadPrivateData()]);
    } catch (error) {
      showToast(error.message);
      setSellerNotice(error.message);
    }
  };

  const updateStatus = async (orderId, status) => {
    await api.updateOrderStatus(orderId, status);
    showToast(`Delivery status updated to ${status}. Buyer will see the update in their dashboard.`);
    await loadPrivateData();
  };

  const adminDeleteProduct = async (product) => {
    if (!window.confirm(`Remove product "${product.title}"?`)) return;
    await api.deleteProduct(product.id);
    showToast(`${product.title} removed.`);
    setAdminData(await api.adminSummary());
  };

  const adminDeleteUser = async (targetUser) => {
    if (!window.confirm(`Remove user "${targetUser.name}" and their listings?`)) return;
    await api.adminDeleteUser(targetUser.id);
    showToast(`${targetUser.name} removed.`);
    setAdminData(await api.adminSummary());
  };

  return (
    <div className="app-shell">
      <header className="topbar">
        <div className="brand-lockup">
          <span className="brand-mark"><Leaf size={22} /></span>
          <div>
            <h1>Online Clothes Thrifting System</h1>
            <p>Nepal's circular clothes marketplace</p>
          </div>
        </div>
        <nav>
          {user?.role !== 'seller' && user?.role !== 'admin' ? <button className="nav-link" onClick={() => setActivePage('shop')}>Shop</button> : null}
          {user?.role === 'seller' ? <a href="#dashboard">Past Listings</a> : null}
          {user?.role === 'admin' ? <button className="nav-link" onClick={() => setActivePage('admin')}>Admin</button> : null}
          {user?.role === 'buyer' ? (
            <button className="cart-nav" onClick={() => setActivePage('cart')} aria-label="Open cart">
              <ShoppingCart size={18} />Cart ({totals.cartCount})
            </button>
          ) : null}
          {user?.role === 'buyer' ? (
            <button className="nav-link" onClick={() => setActivePage('dashboard')}>Dashboard</button>
          ) : null}
          {!user ? <a className="nav-auth" href="#auth">Login / Signup</a> : null}
          {user ? (
            <button className="ghost-button" onClick={logout}><LogOut size={18} />Logout</button>
          ) : null}
        </nav>
      </header>

      <main>
        <section className="hero">
          <div className="hero-copy">
            <p className="eyebrow">Thrifted in Nepal</p>
            <h2>Give great clothes another life.</h2>
            <p>
              Online Clothes Thrifting System connects buyers looking for affordable style with sellers listing clean, quality pre-loved clothing
              across Kathmandu, Pokhara, Lalitpur and beyond.
            </p>
            <div className="hero-actions">
              {user?.role !== 'seller' && user?.role !== 'admin' ? <button className="primary-link" onClick={() => setActivePage('shop')}><ShoppingBag size={18} />Browse Clothes</button> : null}
              {user?.role === 'seller' ? <a className="primary-link" href="#dashboard"><Store size={18} />View Listings</a> : null}
              {!user ? <a className="secondary-link" href="#auth"><UserRound size={18} />Login or Signup</a> : null}
              {!user ? <a className="secondary-link" href="#auth"><Store size={18} />Start Selling</a> : null}
            </div>
          </div>
          <div className="hero-panel">
            <img
              src="https://images.unsplash.com/photo-1489987707025-afc232f7ea0f?auto=format&fit=crop&w=1200&q=80"
              alt="Curated thrift clothing rack"
            />
          </div>
        </section>

        {message ? <div className="toast-notice">{message}</div> : null}
        {!user ? <AuthPanel onAuth={handleAuth} /> : null}

        {user?.role === 'buyer' && activePage === 'cart' ? (
          <CartPage
            cart={cart}
            user={user}
            onQuantity={updateCartQuantity}
            onRemove={removeFromCart}
            onBack={() => setActivePage('shop')}
            onCheckout={checkout}
          />
        ) : null}

        {user?.role === 'admin' && activePage === 'admin' ? (
          <AdminDashboard data={adminData} onDeleteProduct={adminDeleteProduct} onDeleteUser={adminDeleteUser} />
        ) : null}

        {user?.role !== 'seller' && user?.role !== 'admin' && activePage === 'shop' ? (
          <section id="shop" className="shop-layout">
            <aside className="filters">
              <div className="section-title">
                <Filter size={20} />
                <h3>Filters</h3>
              </div>
              <label>
                Search brand
                <div className="input-icon"><Search size={16} /><input value={filters.brand} onChange={(e) => setFilters({ ...filters, brand: e.target.value })} placeholder="Nike, Zara..." /></div>
              </label>
              <label>Clothes type<Select value={filters.type} onChange={(e) => setFilters({ ...filters, type: e.target.value })} options={types} /></label>
              <label>Size<Select value={filters.size} onChange={(e) => setFilters({ ...filters, size: e.target.value })} options={sizes} /></label>
              <label>Color<Select value={filters.color} onChange={(e) => setFilters({ ...filters, color: e.target.value })} options={colors} /></label>
              <label>Gender<Select value={filters.gender} onChange={(e) => setFilters({ ...filters, gender: e.target.value })} options={genders} /></label>
              <div className="price-grid">
                <label>Min price<input type="number" value={filters.minPrice} onChange={(e) => setFilters({ ...filters, minPrice: e.target.value })} placeholder="Rs." /></label>
                <label>Max price<input type="number" value={filters.maxPrice} onChange={(e) => setFilters({ ...filters, maxPrice: e.target.value })} placeholder="Rs." /></label>
              </div>
              <button className="ghost-button wide" onClick={() => setFilters({ type: '', size: '', color: '', gender: '', brand: '', minPrice: '', maxPrice: '' })}>Clear</button>
            </aside>

            <section className="products">
              {user?.role === 'buyer' ? (
                <ShopRecommendations recommendations={recommendations.filter((product) => Number(product.recommendationScore || 0) >= 0.5)} onAddToCart={addToCart} />
              ) : null}
              <div className="section-heading">
                <div>
                  <p className="eyebrow">Available now</p>
                  <h3>Shop thrift clothes</h3>
                </div>
                <span>{products.length} items</span>
              </div>
              <div className="product-grid">
                {products.map((product) => (
                  <ProductCard key={product.id} product={product} user={user} onAddToCart={addToCart} />
                ))}
              </div>
            </section>
          </section>
        ) : null}

        {user && user.role !== 'admin' && (user.role === 'seller' || activePage === 'dashboard') ? (
          <section id="dashboard" className="dashboard">
            <div className="section-heading">
              <div>
                <p className="eyebrow">{user.role} dashboard</p>
                <h3>{user.role === 'buyer' ? 'Your buying activity' : 'Your seller studio'}</h3>
              </div>
              <UserRound size={26} />
            </div>
            {user.role === 'buyer' ? (
              <BuyerDashboard
                orders={orders}
                totals={totals}
                onShop={() => setActivePage('shop')}
                onCart={() => setActivePage('cart')}
              />
            ) : (
              <SellerDashboard
                orders={orders}
                products={sellerProducts}
                totals={totals}
                onCreate={createProduct}
                onStatus={updateStatus}
                onDeleteProduct={deleteProduct}
                notice={sellerNotice}
                isPublishing={isPublishing}
              />
            )}
          </section>
        ) : null}
      </main>
      <footer className="site-footer">
        <div className="footer-brand">
          <span className="brand-mark"><Leaf size={20} /></span>
          <div>
            <strong>Online Clothes Thrifting System</strong>
            <p>Nepal's circular clothes marketplace for buyers and sellers.</p>
          </div>
        </div>
        <div className="footer-links">
          <button type="button" onClick={() => setActivePage('shop')}>Shop</button>
          {user?.role === 'buyer' ? <button type="button" onClick={() => setActivePage('cart')}>Cart</button> : null}
          {user?.role === 'buyer' ? <button type="button" onClick={() => setActivePage('dashboard')}>Buyer Dashboard</button> : null}
          {user?.role === 'admin' ? <button type="button" onClick={() => setActivePage('admin')}>Admin</button> : null}
        </div>
        <div className="footer-meta">
          <span>Kathmandu, Nepal</span>
          <span>Fashion That Lives Longer</span>
          <span>© 2026 Online Clothes Thrifting System</span>
        </div>
      </footer>
    </div>
  );
}

function AuthPanel({ onAuth }) {
  const [mode, setMode] = useState('login');
  const [role, setRole] = useState('buyer');
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const submit = async (event) => {
    event.preventDefault();
    setError('');
    setSuccess('');
    const values = Object.fromEntries(new FormData(event.currentTarget));
    try {
      if (mode === 'forgot') {
        const result = await api.forgotPassword({
          email: values.email,
          role,
          newPassword: values.newPassword
        });
        setSuccess(result.message);
        event.currentTarget.reset();
        setMode('login');
        return;
      }

      const payload = mode === 'login'
        ? { email: values.email, password: values.password }
        : { ...values, role };
      const session = mode === 'login' ? await api.login(payload) : await api.signup(payload);
      onAuth(session);
    } catch (caught) {
      setError(caught.message);
    }
  };

  return (
    <section id="auth" className="auth-panel">
      <div>
        <p className="eyebrow">Join Online Clothes Thrifting System</p>
        <h3>{mode === 'login' ? 'Login' : mode === 'signup' ? 'Create your account' : 'Reset your password'}</h3>
        <p className="muted">
          {mode === 'forgot'
            ? 'Select buyer or seller, enter your registered email, then set a new password.'
            : 'Use one login form. Online Clothes Thrifting System redirects buyers, sellers and admins by their registered role.'}
        </p>
      </div>
      <form onSubmit={submit}>
        {mode === 'signup' ? (
          <>
            <div className="segmented">
              <button type="button" className={role === 'buyer' ? 'active' : ''} onClick={() => setRole('buyer')}>Buyer</button>
              <button type="button" className={role === 'seller' ? 'active' : ''} onClick={() => setRole('seller')}>Seller</button>
            </div>
            <input name="name" placeholder="Full name" required />
            <input name="location" placeholder="Location in Nepal" defaultValue="Kathmandu, Nepal" />
            <input name="phone" placeholder="Phone number" />
          </>
        ) : null}
        <input name="email" type="email" placeholder="Email address" required />
        {mode === 'forgot' ? (
          <>
          <div className="segmented">
            <button type="button" className={role === 'buyer' ? 'active' : ''} onClick={() => setRole('buyer')}>Buyer</button>
            <button type="button" className={role === 'seller' ? 'active' : ''} onClick={() => setRole('seller')}>Seller</button>
          </div>
          <input name="newPassword" type="password" placeholder="New password" required minLength="6" />
          </>
        ) : (
          <input name="password" type="password" placeholder="Password" required minLength="6" />
        )}
        {error ? <p className="error">{error}</p> : null}
        {success ? <p className="success-text">{success}</p> : null}
        <button className="primary-button" type="submit">
          {mode === 'login' ? 'Login' : mode === 'signup' ? `Signup as ${role}` : `Reset ${role} password`}
        </button>
        <div className="auth-links">
          <button className="text-button" type="button" onClick={() => setMode(mode === 'login' ? 'signup' : 'login')}>
            {mode === 'login' ? 'Need an account?' : 'Already registered?'}
          </button>
          {mode === 'login' ? (
            <button className="text-button" type="button" onClick={() => setMode('forgot')}>
              Forgot password?
            </button>
          ) : null}
        </div>
      </form>
    </section>
  );
}

function Select({ options, ...props }) {
  return (
    <select {...props}>
      <option value="">All</option>
      {options.map((option) => <option key={option} value={option}>{option}</option>)}
    </select>
  );
}

function ProductCard({ product, user, onAddToCart }) {
  const [quantity, setQuantity] = useState(1);
  const stock = Math.max(0, Number(product.quantity || 0));
  const maxQuantity = Math.max(1, stock);

  return (
    <article className="product-card">
      <img src={assetUrl(product.imageUrl)} alt={product.title} />
      <div className="product-body">
        <div className="product-topline">
          <span>{product.type}</span>
          <strong>Rs. {product.price}</strong>
        </div>
        <h4>{product.title}</h4>
        <p>{product.description}</p>
        <div className="chips">
          <span>{product.brand}</span>
          <span>{product.size}</span>
          <span>{product.color}</span>
          <span>{product.gender || 'Unisex'}</span>
          <span>{product.condition}</span>
          <span>Stock: {stock}</span>
        </div>
        {product.deliveryEstimate?.estimatedText ? (
          <div className="delivery-estimate">
            <Truck size={16} />
            <span>{product.deliveryEstimate.estimatedText} / Delivery Rs. {money(product.deliveryEstimate.estimatedCost)}</span>
          </div>
        ) : null}
        <div className="quantity-row">
          <label>
            Quantity
            <input
              type="number"
              min="1"
              max={maxQuantity}
              value={quantity}
              onChange={(event) => setQuantity(Math.min(maxQuantity, Math.max(1, Number(event.target.value || 1))))}
            />
          </label>
        </div>
        <button className="primary-button" onClick={() => onAddToCart(product, quantity)} disabled={user?.role === 'seller' || user?.role === 'admin' || stock < 1}>
          <ShoppingCart size={17} /> {stock < 1 ? 'Out of stock' : 'Add to cart'}
        </button>
      </div>
    </article>
  );
}

function ShopRecommendations({ recommendations, onAddToCart }) {
  if (!recommendations.length) return null;

  return (
    <section className="shop-recommendations">
      <div className="section-heading">
        <div>
          <p className="eyebrow">Personalized suggestions</p>
          <h3>Picked for you</h3>
        </div>
        <span>Score 0.5+</span>
      </div>
      <div className="recommendation-grid">
        {recommendations.map((product) => (
          <div className="recommendation-card" key={product.id}>
            <ProductCard product={product} user={{ role: 'buyer' }} onAddToCart={onAddToCart} />
            <div className="recommendation-meta">
              <span>{product.recommendationReason}</span>
              <strong>Score {product.recommendationScore}</strong>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}

function CartPage({ cart, user, onQuantity, onRemove, onBack, onCheckout }) {
  const [step, setStep] = useState('select');
  const [selectedIds, setSelectedIds] = useState(() => cart.map((item) => item.product.id));
  const [deliveryAddress, setDeliveryAddress] = useState(user.location || '');
  const selectedItems = cart.filter((item) => selectedIds.includes(item.product.id));
  const selectedPricing = getCartPricing(selectedItems);

  useEffect(() => {
    setSelectedIds((current) => {
      const cartIds = cart.map((item) => item.product.id);
      const kept = current.filter((id) => cartIds.includes(id));
      return kept.length ? kept : cartIds;
    });
  }, [cart]);

  const toggleSelected = (productId) => {
    setSelectedIds((current) =>
      current.includes(productId) ? current.filter((id) => id !== productId) : [...current, productId]
    );
  };

  const goDelivery = () => {
    if (!selectedItems.length) return;
    setStep('delivery');
  };

  const goPayment = (event) => {
    event.preventDefault();
    setStep('payment');
  };

  const completePayment = (payment) => {
    onCheckout({ items: selectedItems, deliveryAddress, ...payment });
  };

  return (
    <section id="cart" className="cart-page">
      <div className="cart-page-header">
        <div>
          <p className="eyebrow">Buyer cart</p>
          <h3>{step === 'select' ? 'Select items to pay' : step === 'delivery' ? 'Delivery details' : 'Payment details'}</h3>
        </div>
        <button className="ghost-button" type="button" onClick={onBack}>Back to shop</button>
      </div>

      <div className="checkout-steps">
        <span className={step === 'select' ? 'active' : ''}>1. Cart</span>
        <span className={step === 'delivery' ? 'active' : ''}>2. Delivery</span>
        <span className={step === 'payment' ? 'active' : ''}>3. Payment</span>
      </div>

      {step === 'select' ? (
        <div className="cart-grid">
          <div className="cart-items">
            {!cart.length ? <p className="empty">Your cart is empty. Add clothes from the shop first.</p> : null}
            {cart.map((item) => (
              <div className="cart-row selectable-cart-row" key={item.product.id}>
                <label className="cart-select">
                  <input
                    type="checkbox"
                    checked={selectedIds.includes(item.product.id)}
                    onChange={() => toggleSelected(item.product.id)}
                  />
                </label>
                <img
                  src={assetUrl(item.product.imageUrl)}
                  alt={item.product.title}
                />
                <div>
                  <strong>{item.product.title}</strong>
                  <span>{item.product.brand} / {item.product.size} / Rs. {item.product.price}</span>
                  <span>Delivery charge Rs. {getItemDeliveryCharge(item)}</span>
                </div>
                <label>
                  Qty
                  <input
                  type="number"
                  min="1"
                  max={Math.max(1, Number(item.product.quantity || 1))}
                  value={item.quantity}
                    onChange={(event) => onQuantity(item.product.id, event.target.value)}
                  />
                </label>
                <strong>Rs. {item.product.price * item.quantity}</strong>
                <button className="icon-button" onClick={() => onRemove(item.product.id)} aria-label="Remove from cart">
                  <Trash2 size={18} />
                </button>
              </div>
            ))}
          </div>
          <CartSummary
            count={selectedItems.length}
            pricing={selectedPricing}
            buttonText="Proceed to delivery"
            disabled={!selectedItems.length}
            onNext={goDelivery}
          />
        </div>
      ) : null}

      {step === 'delivery' ? (
        <div className="cart-grid">
          <form className="checkout-form" onSubmit={goPayment}>
            <div className="section-title"><MapPin size={20} /><h3>Delivery address</h3></div>
            <label>
              Full delivery details
              <textarea
                value={deliveryAddress}
                onChange={(event) => setDeliveryAddress(event.target.value)}
                placeholder="House number, street, city, landmark and phone note"
                required
              />
            </label>
            <div className="checkout-actions">
              <button className="ghost-button" type="button" onClick={() => setStep('select')}>Back to cart</button>
              <button className="primary-button" type="submit">Proceed to payment</button>
            </div>
          </form>
          <CartSummary count={selectedItems.length} pricing={selectedPricing} />
        </div>
      ) : null}

      {step === 'payment' ? (
        <div className="cart-grid">
          <PaymentForm
            items={selectedItems}
            onBack={() => setStep('delivery')}
            onPay={completePayment}
          />
          <CartSummary count={selectedItems.length} pricing={selectedPricing} address={deliveryAddress} />
        </div>
      ) : null}
    </section>
  );
}

function CartSummary({ count, pricing, address, buttonText, disabled, onNext }) {
  return (
    <aside className="cart-summary">
      <div className="section-title"><ShoppingBag size={20} /><h3>Order summary</h3></div>
      <div className="summary-line"><span>Selected items</span><strong>{count}</strong></div>
      <div className="summary-line"><span>Clothes subtotal</span><strong>Rs. {pricing.subtotal}</strong></div>
      <div className="summary-line"><span>Delivery charge</span><strong>Rs. {pricing.deliveryCharge}</strong></div>
      {pricing.serviceCharge ? <div className="summary-line"><span>COD service charge</span><strong>Rs. {pricing.serviceCharge}</strong></div> : null}
      <div className="summary-line total-line"><span>Total</span><strong>Rs. {pricing.total}</strong></div>
      {address ? <p className="summary-address">{address}</p> : null}
      {buttonText ? (
        <button className="primary-button" type="button" disabled={disabled} onClick={onNext}>
          {buttonText}
        </button>
      ) : null}
    </aside>
  );
}

function PaymentForm({ items, onBack, onPay }) {
  const [paymentMethod, setPaymentMethod] = useState('eSewa');
  const [walletId, setWalletId] = useState('');
  const [walletPassword, setWalletPassword] = useState('');
  const [walletMpin, setWalletMpin] = useState('');
  const [walletToken, setWalletToken] = useState('');
  const [bankName, setBankName] = useState('');
  const [accountName, setAccountName] = useState('');
  const [accountNumber, setAccountNumber] = useState('');
  const [branch, setBranch] = useState('');
  const pricing = getCartPricing(items, paymentMethod);

  const submit = (event) => {
    event.preventDefault();
    const paymentDetails = paymentMethod === 'eSewa'
      ? { walletId, password: walletPassword, mpin: walletMpin, token: walletToken }
      : paymentMethod === 'Khalti'
        ? { walletId, password: walletPassword }
        : { bankName, accountName, accountNumber, branch };
    onPay({ paymentMethod, paymentDetails });
  };

  return (
        <form className="checkout-form" onSubmit={submit}>
          <div className="section-title"><CreditCard size={20} /><h3>Payment</h3></div>
          <div className="payment-options">
            {paymentMethods.map((method) => (
              <label className={paymentMethod === method ? 'payment-option selected' : 'payment-option'} key={method}>
                <input
                  type="radio"
                  name="paymentMethod"
                  value={method}
                  checked={paymentMethod === method}
                  onChange={(event) => setPaymentMethod(event.target.value)}
                />
                {method}
              </label>
            ))}
          </div>
          {paymentMethod === 'eSewa' ? (
            <div className="payment-detail-fields">
              <p className="payment-helper">Use test IDs 9806800001 to 9806800005, password Nepal@123, MPIN 1122, token 123456.</p>
              <label>
                eSewa ID
                <input
                  value={walletId}
                  onChange={(event) => setWalletId(event.target.value)}
                  placeholder="9806800001"
                  required
                />
              </label>
              <label>
                eSewa password
                <input
                  type="password"
                  value={walletPassword}
                  onChange={(event) => setWalletPassword(event.target.value)}
                  placeholder="Nepal@123"
                  required
                />
              </label>
              <label>
                MPIN
                <input
                  value={walletMpin}
                  onChange={(event) => setWalletMpin(event.target.value)}
                  placeholder="1122"
                  required
                />
              </label>
              <label>
                Token
                <input
                  value={walletToken}
                  onChange={(event) => setWalletToken(event.target.value)}
                  placeholder="123456"
                  required
                />
              </label>
            </div>
          ) : null}
          {paymentMethod === 'Khalti' ? (
            <div className="payment-detail-fields">
              <label>
                Khalti ID
                <input
                  value={walletId}
                  onChange={(event) => setWalletId(event.target.value)}
                  placeholder="98XXXXXXXX or Khalti ID"
                  required
                />
              </label>
              <label>
                Khalti password
                <input
                  type="password"
                  value={walletPassword}
                  onChange={(event) => setWalletPassword(event.target.value)}
                  placeholder="Wallet password"
                  required
                />
              </label>
            </div>
          ) : null}
          {paymentMethod === 'Bank Transfer' ? (
            <div className="payment-detail-fields">
              <label>
                Bank name
                <input value={bankName} onChange={(event) => setBankName(event.target.value)} placeholder="Nabil Bank" required />
              </label>
              <label>
                Account holder
                <input value={accountName} onChange={(event) => setAccountName(event.target.value)} placeholder="Full account name" required />
              </label>
              <label>
                Account number
                <input value={accountNumber} onChange={(event) => setAccountNumber(event.target.value)} placeholder="Bank account number" required />
              </label>
              <label>
                Branch
                <input value={branch} onChange={(event) => setBranch(event.target.value)} placeholder="Branch name" />
              </label>
            </div>
          ) : null}
          {paymentMethod === 'Cash on Delivery' ? (
            <p className="payment-note">Payment will be collected when the delivery reaches your address. A Rs. 10 Cash On Delivery service charge is added.</p>
          ) : null}
          <div className="price-breakdown">
            <div><span>Clothes subtotal</span><strong>Rs. {pricing.subtotal}</strong></div>
            <div><span>Delivery charge</span><strong>Rs. {pricing.deliveryCharge}</strong></div>
            {pricing.serviceCharge ? <div><span>COD service charge</span><strong>Rs. {pricing.serviceCharge}</strong></div> : null}
          </div>
          <div className="checkout-total">
            <span>Total</span>
            <strong>Rs. {pricing.total}</strong>
          </div>
          <div className="checkout-actions">
            <button className="ghost-button" type="button" onClick={onBack}>Back to delivery</button>
            <button className="primary-button" type="submit"><ShoppingBag size={17} />Place order</button>
          </div>
        </form>
  );
}

function Stat({ icon, label, value }) {
  return (
    <div className="stat">
      {icon}
      <span>{label}</span>
      <strong>{value}</strong>
    </div>
  );
}

function BuyerDashboard({ orders, totals, onShop, onCart }) {
  const latestOrders = orders.slice(0, 3);
  const deliveryUpdates = orders.filter((order) => order.status && order.status !== 'placed').slice(0, 4);

  return (
    <>
      <section className="buyer-dashboard-landing">
        <div className="buyer-welcome">
          <p className="eyebrow">Buyer home</p>
          <h3>Track orders, continue shopping, and checkout faster.</h3>
          <p>Keep an eye on active deliveries and return to your cart whenever you are ready to place an order.</p>
          <div className="dashboard-actions">
            <button className="primary-button" type="button" onClick={onShop}>
              <ShoppingBag size={17} />Shop clothes
            </button>
            <button className="ghost-button" type="button" onClick={onCart}>
              <ShoppingCart size={17} />Open cart
            </button>
          </div>
        </div>
        <div className="buyer-activity-card">
          <div className="section-title"><Truck size={20} /><h3>Recent activity</h3></div>
          {!latestOrders.length ? <p className="empty">No buyer orders yet. Add clothes to your cart to begin.</p> : null}
          {latestOrders.map((order) => (
            <div className="activity-row" key={order.id}>
              <div>
                <strong>{order.product?.title || 'Product'}</strong>
                <span>{order.status} / {order.paymentMethod || 'Cash on Delivery'}</span>
              </div>
              <strong>Rs. {order.total}</strong>
            </div>
          ))}
        </div>
      </section>
      <BuyerOrderAlerts orders={deliveryUpdates} />
      <div className="stats-grid">
        <Stat icon={<ClipboardList size={22} />} label="Past orders" value={orders.length} />
        <Stat icon={<Truck size={22} />} label="In progress" value={totals.inProgress} />
        <Stat icon={<BadgeCheck size={22} />} label="Total spent" value={`Rs. ${totals.spent}`} />
        <Stat icon={<ShoppingCart size={22} />} label="Cart items" value={totals.cartCount} />
      </div>
      <OrderTable orders={orders} empty="No purchases yet." />
    </>
  );
}

function BuyerOrderAlerts({ orders }) {
  if (!orders.length) return null;

  return (
    <section className="alert-panel">
      <div className="section-title"><Truck size={20} /><h3>Delivery updates</h3></div>
      {orders.map((order) => (
        <div className="alert-row" key={order.id}>
          <div>
            <strong>{order.product?.title || 'Product'}</strong>
            <span>Your seller updated this order to {order.status}.</span>
          </div>
          <small>{order.deliveryEstimate?.estimatedText || 'Estimate unavailable'}</small>
        </div>
      ))}
    </section>
  );
}

function SellerDashboard({ orders, products, totals, onCreate, onStatus, onDeleteProduct, notice, isPublishing }) {
  const newOrders = orders.filter((order) => order.status === 'placed').slice(0, 5);

  return (
    <div className="seller-grid">
      <div>
        <SellerOrderAlerts orders={newOrders} />
        <div className="stats-grid compact">
          <Stat icon={<Store size={22} />} label="Listings" value={products.length} />
          <Stat icon={<PackageCheck size={22} />} label="Orders" value={orders.length} />
          <Stat icon={<BadgeCheck size={22} />} label="Listed value" value={`Rs. ${totals.listedValue}`} />
        </div>
        <h4 className="subheading">Past listings</h4>
        <div className="listing-stack">
          {!products.length ? <p className="empty">No listed clothes yet. Add your first product from the form.</p> : null}
          {products.map((product) => (
            <div className="listing-row" key={product.id}>
              <img src={assetUrl(product.imageUrl)} alt={product.title} />
              <div>
                <strong>{product.title}</strong>
                <span>{product.brand} / Rs. {product.price}</span>
                <div className="mini-chips">
                  <small>Type: {product.type}</small>
                  <small>Size: {product.size}</small>
                  <small>Color: {product.color}</small>
                  <small>Gender: {product.gender || 'Unisex'}</small>
                  <small>Qty: {product.quantity ?? 1}</small>
                </div>
              </div>
              <div className="listing-actions">
                <small className="listing-status">{product.status}</small>
                <button className="danger-button" type="button" onClick={() => onDeleteProduct(product)}>
                  <Trash2 size={16} />Remove
                </button>
              </div>
            </div>
          ))}
        </div>
        <h4 className="subheading">Orders and delivery progress</h4>
        <OrderTable orders={orders} seller onStatus={onStatus} empty="No buyer orders yet." />
      </div>
      <form className="listing-form" onSubmit={onCreate}>
        <div className="section-title"><Plus size={20} /><h3>List product</h3></div>
        {notice ? <div className="seller-notice">{notice}</div> : null}
        <label>
          Product title
          <input name="title" placeholder="Vintage denim jacket" required />
        </label>
        <label>
          Brand
          <input name="brand" placeholder="Levis, H&M, local brand..." required />
        </label>
        <div className="two-col">
          <label>
            Clothes type
            <Select name="type" options={types} required />
          </label>
          <label>
            Size
            <Select name="size" options={sizes} required />
          </label>
        </div>
        <div className="two-col">
          <label>
            Color
            <Select name="color" options={colors} required />
          </label>
          <label>
            Gender
            <Select name="gender" options={genders} required />
          </label>
        </div>
        <div className="two-col">
          <label>
            Price
            <input name="price" type="number" min="1" placeholder="Price in NPR" required />
          </label>
          <label>
            Quantity
            <input name="quantity" type="number" min="1" placeholder="Available stock" defaultValue="1" required />
          </label>
        </div>
        <label>
          Condition
          <input name="condition" placeholder="Gently used, Like new, Good..." defaultValue="Gently used" />
        </label>
        <label>
          Product description
          <textarea name="description" placeholder="Describe fabric, fit, flaws and pickup notes" rows="4" />
        </label>
        <label>
          Product picture
          <input name="image" type="file" accept="image/*" />
        </label>
        <label>
          Image URL
          <input name="imageUrl" placeholder="Or paste image URL" />
        </label>
        <button className="primary-button" type="submit" disabled={isPublishing}>
          <Plus size={17} />{isPublishing ? 'Publishing...' : 'Publish listing'}
        </button>
      </form>
    </div>
  );
}

function SellerOrderAlerts({ orders }) {
  if (!orders.length) return null;

  return (
    <section className="alert-panel seller-alert-panel">
      <div className="section-title"><PackageCheck size={20} /><h3>New buyer orders</h3></div>
      {orders.map((order) => {
        const pricing = getOrderPricing(order);
        return (
          <div className="alert-row" key={order.id}>
            <div>
              <strong>{order.product?.title || 'Product'}</strong>
              <span>{order.buyerName} ordered {order.quantity || 1} item. Update delivery status when processing starts.</span>
            </div>
            <small>Rs. {pricing.total}</small>
          </div>
        );
      })}
    </section>
  );
}

function AdminDashboard({ data, onDeleteProduct, onDeleteUser }) {
  return (
    <section className="dashboard admin-dashboard">
      <div className="section-heading">
        <div>
          <p className="eyebrow">Admin dashboard</p>
          <h3>Monitor users, listings and orders</h3>
        </div>
        <UserRound size={26} />
      </div>
      <div className="stats-grid">
        <Stat icon={<UserRound size={22} />} label="Users" value={data.users.length} />
        <Stat icon={<Store size={22} />} label="Listings" value={data.products.length} />
        <Stat icon={<ClipboardList size={22} />} label="Orders" value={data.orders.length} />
        <Stat icon={<PackageCheck size={22} />} label="Sellers" value={data.users.filter((user) => user.role === 'seller').length} />
      </div>
      <div className="admin-grid">
        <section>
          <h4 className="subheading">Users</h4>
          <div className="admin-list">
            {data.users.map((item) => (
              <div className="admin-row" key={item.id}>
                <div><strong>{item.name}</strong><span>{item.email} / {item.role}</span></div>
                {item.role !== 'admin' ? <button className="danger-button" onClick={() => onDeleteUser(item)}>Remove</button> : null}
              </div>
            ))}
          </div>
        </section>
        <section>
          <h4 className="subheading">Products</h4>
          <div className="admin-list">
            {data.products.map((item) => (
              <div className="admin-row" key={item.id}>
                <div><strong>{item.title}</strong><span>{item.sellerName} / Rs. {item.price} / Qty {item.quantity ?? 1}</span></div>
                <button className="danger-button" onClick={() => onDeleteProduct(item)}>Remove</button>
              </div>
            ))}
          </div>
        </section>
      </div>
      <h4 className="subheading">Orders</h4>
      <OrderTable orders={data.orders} empty="No orders yet." />
    </section>
  );
}

function OrderTable({ orders, seller = false, onStatus, empty }) {
  if (!orders.length) return <p className="empty">{empty}</p>;

  return (
    <div className="table-wrap">
      <table>
        <thead>
          <tr>
            <th>Product</th>
            <th>{seller ? 'Buyer' : 'Seller'}</th>
            <th>Qty</th>
            <th>Charges</th>
            <th>Total</th>
            <th>Payment</th>
            <th>Status</th>
            <th>Estimate</th>
            <th>Delivery</th>
          </tr>
        </thead>
        <tbody>
          {orders.map((order) => {
            const pricing = getOrderPricing(order);
            return (
              <tr key={order.id}>
                <td>{order.product?.title || 'Product'}</td>
                <td>{seller ? order.buyerName : order.sellerName}</td>
                <td>{order.quantity || 1}</td>
                <td>
                  <div className="order-charges">
                    <span>Delivery Rs. {pricing.deliveryCharge}</span>
                    {pricing.serviceCharge ? <span>COD Rs. {pricing.serviceCharge}</span> : null}
                  </div>
                </td>
                <td>Rs. {pricing.total}</td>
                <td>{order.paymentMethod || 'Cash on Delivery'}</td>
                <td>
                  {seller ? (
                    <select value={order.status} onChange={(event) => onStatus(order.id, event.target.value)}>
                      {statuses.map((status) => <option key={status} value={status}>{status}</option>)}
                    </select>
                  ) : (
                    <span className="status-pill">{order.status}</span>
                  )}
                </td>
                <td>{order.deliveryEstimate?.estimatedText || 'Estimate unavailable'}</td>
                <td>{order.deliveryAddress}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
