import { UserRound } from 'lucide-react';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { api, clearSession, getSession, saveSession } from './api.js';
import { Footer } from './components/Footer.jsx';
import { Header } from './components/Header.jsx';
import { Hero } from './components/Hero.jsx';
import { AdminDashboard } from './features/admin/AdminDashboard.jsx';
import { AuthPanel } from './features/auth/AuthPanel.jsx';
import { BuyerDashboard } from './features/buyer/BuyerDashboard.jsx';
import { CartPage } from './features/cart/CartPage.jsx';
import { SellerDashboard } from './features/seller/SellerDashboard.jsx';
import { ShopPage } from './features/shop/ShopPage.jsx';
import { money } from './utils/pricing.js';

const emptyFilters = { type: '', size: '', color: '', gender: '', brand: '', minPrice: '', maxPrice: '' };

export function App() {
  const [session, setSession] = useState(getSession());
  const [products, setProducts] = useState([]);
  const [recommendations, setRecommendations] = useState([]);
  const [orders, setOrders] = useState([]);
  const [adminData, setAdminData] = useState({ users: [], products: [], orders: [] });
  const [sellerProducts, setSellerProducts] = useState([]);
  const [cart, setCart] = useState([]);
  const [filters, setFilters] = useState(emptyFilters);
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

  const scrollToSection = (id) => {
    window.requestAnimationFrame(() => {
      document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
  };

  const goToShop = () => {
    setActivePage('shop');
    scrollToSection('shop');
  };

  const goToCart = () => {
    setActivePage('cart');
    scrollToSection('cart');
  };

  const goToDashboard = () => {
    setActivePage('dashboard');
    scrollToSection('dashboard');
  };

  const goToAdmin = () => {
    setActivePage('admin');
    scrollToSection('admin-dashboard');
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
      const alertOrders = orderData.filter((order) => ['placed', 'cancelled'].includes(order.status));
      const key = `seller:${user.id}:${alertOrders.map((order) => `${order.id}:${order.status}`).join(',')}`;
      if (alertOrders.length && notificationKeyRef.current !== key) {
        notificationKeyRef.current = key;
        const cancelled = alertOrders.filter((order) => order.status === 'cancelled').length;
        const placed = alertOrders.length - cancelled;
        const pieces = [
          placed ? `${placed} new buyer order${placed > 1 ? 's' : ''}` : '',
          cancelled ? `${cancelled} cancelled order${cancelled > 1 ? 's' : ''}` : ''
        ].filter(Boolean);
        showToast(`${pieces.join(' and ')} waiting in your seller dashboard.`);
      }
    }

    if (user.role === 'buyer') {
      const recommended = await api.recommendations(12);
      setRecommendations(recommended);

      const orderUpdates = orderData.filter((order) => order.status && order.status !== 'placed');
      const key = `buyer:${user.id}:${orderUpdates.map((order) => `${order.id}:${order.status}`).join(',')}`;
      if (orderUpdates.length && notificationKeyRef.current !== key) {
        notificationKeyRef.current = key;
        showToast(`${orderUpdates.length} ordered product${orderUpdates.length > 1 ? 's have' : ' has'} status updates.`);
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
    const spent = orders.reduce((sum, order) => order.status === 'cancelled' ? sum : sum + Number(order.total || 0), 0);
    const inProgress = orders.filter((order) => !['delivered', 'cancelled'].includes(order.status)).length;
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
    setSellerNotice('');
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
    setActivePage('dashboard');
    const firstEstimate = placedOrders[0]?.deliveryEstimate?.estimatedText;
    const orderTotal = placedOrders.reduce((sum, order) => sum + money(order.total), 0);
    const confirmation = `Order confirmed with ${paymentMethod}. Total Rs. ${orderTotal}. ${firstEstimate ? `Estimated delivery: ${firstEstimate}.` : `Delivery address: ${deliveryAddress}`}`;
    showToast(confirmation);
    setBuyerNotice(`${confirmation} You can cancel an order from your buyer dashboard before it is delivered.`);
    await Promise.all([loadProducts(), loadPrivateData()]);
  };

  const cancelOrder = async (order) => {
    const confirmed = window.confirm(`Cancel order for "${order.product?.title || 'this product'}"?`);
    if (!confirmed) return;

    try {
      await api.cancelOrder(order.id);
      await Promise.all([loadProducts(), loadPrivateData()]);
      showToast('Order cancelled. The seller has been notified and stock was returned to the listing.');
      setBuyerNotice('Order cancelled. Stock has been restored for that product.');
    } catch (error) {
      showToast(error.message);
      setBuyerNotice(error.message);
    }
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

  const updateProductDescription = async (product, description) => {
    try {
      const updated = await api.updateProductDescription(product.id, description);
      setSellerProducts((current) => current.map((item) => item.id === updated.id ? updated : item));
      setProducts((current) => current.map((item) => item.id === updated.id ? updated : item));
      showToast(`${updated.title} description updated.`);
      setSellerNotice(`${updated.title} description was updated successfully.`);
      await Promise.all([loadProducts(), loadPrivateData()]);
      return true;
    } catch (error) {
      showToast(error.message);
      setSellerNotice(error.message);
      return false;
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
      <Header
        user={user}
        cartCount={totals.cartCount}
        onAdmin={goToAdmin}
        onCart={goToCart}
        onDashboard={goToDashboard}
        onLogout={logout}
        onShop={goToShop}
      />

      <main>
        <Hero user={user} onDashboard={goToDashboard} onShop={goToShop} />

        {message ? <div className="toast-notice">{message}</div> : null}
        {!user ? <AuthPanel onAuth={handleAuth} /> : null}
        {user?.role === 'buyer' && buyerNotice ? (
          <div className="buyer-notice">
            <span>{buyerNotice}</span>
            <button className="ghost-button" type="button" onClick={() => setBuyerNotice('')}>Dismiss</button>
          </div>
        ) : null}

        {user?.role === 'buyer' && activePage === 'cart' ? (
          <CartPage
            cart={cart}
            user={user}
            onQuantity={updateCartQuantity}
            onRemove={removeFromCart}
            onBack={goToShop}
            onCheckout={checkout}
          />
        ) : null}

        {user?.role === 'admin' && activePage === 'admin' ? (
          <AdminDashboard data={adminData} onDeleteProduct={adminDeleteProduct} onDeleteUser={adminDeleteUser} />
        ) : null}

        {user?.role !== 'seller' && user?.role !== 'admin' && activePage === 'shop' ? (
          <ShopPage
            filters={filters}
            products={products}
            recommendations={recommendations}
            setFilters={setFilters}
            user={user}
            onAddToCart={addToCart}
          />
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
                onCancelOrder={cancelOrder}
                onShop={goToShop}
                onCart={goToCart}
              />
            ) : (
              <SellerDashboard
                orders={orders}
                products={sellerProducts}
                totals={totals}
                onCreate={createProduct}
                onStatus={updateStatus}
                onDeleteProduct={deleteProduct}
                onUpdateProductDescription={updateProductDescription}
                notice={sellerNotice}
                isPublishing={isPublishing}
              />
            )}
          </section>
        ) : null}
      </main>

      <Footer
        user={user}
        onAdmin={goToAdmin}
        onCart={goToCart}
        onDashboard={goToDashboard}
        onShop={goToShop}
      />
    </div>
  );
}
