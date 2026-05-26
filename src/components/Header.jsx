import { Leaf, LogOut, ShoppingCart } from 'lucide-react';
import React from 'react';

export function Header({ user, cartCount, onAdmin, onCart, onDashboard, onLogout, onShop }) {
  return (
    <header className="topbar">
      <div className="brand-lockup">
        <span className="brand-mark"><Leaf size={22} /></span>
        <div>
          <h1>Online Clothes Thrifting System</h1>
          <p>Nepal's circular clothes marketplace</p>
        </div>
      </div>
      <nav>
        {user?.role !== 'seller' && user?.role !== 'admin' ? (
          <button className="nav-link" type="button" onClick={onShop}>Shop</button>
        ) : null}
        {user?.role === 'seller' ? (
          <button className="nav-link" type="button" onClick={onDashboard}>Past Listings</button>
        ) : null}
        {user?.role === 'admin' ? (
          <button className="nav-link" type="button" onClick={onAdmin}>Admin</button>
        ) : null}
        {user?.role === 'buyer' ? (
          <button className="cart-nav" type="button" onClick={onCart} aria-label="Open cart">
            <ShoppingCart size={18} />Cart ({cartCount})
          </button>
        ) : null}
        {user?.role === 'buyer' ? (
          <button className="nav-link" type="button" onClick={onDashboard}>Dashboard</button>
        ) : null}
        {!user ? <a className="nav-auth" href="#auth">Login / Signup</a> : null}
        {user ? (
          <button className="ghost-button" type="button" onClick={onLogout}><LogOut size={18} />Logout</button>
        ) : null}
      </nav>
    </header>
  );
}
