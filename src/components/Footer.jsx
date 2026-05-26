import { Leaf } from 'lucide-react';
import React from 'react';

export function Footer({ user, onAdmin, onCart, onDashboard, onShop }) {
  return (
    <footer className="site-footer">
      <div className="footer-brand">
        <span className="brand-mark"><Leaf size={20} /></span>
        <div>
          <strong>Online Clothes Thrifting System</strong>
          <p>Nepal's circular clothes marketplace for buyers and sellers.</p>
        </div>
      </div>
      <div className="footer-links">
        {user?.role !== 'seller' && user?.role !== 'admin' ? (
          <button type="button" onClick={onShop}>Shop</button>
        ) : null}
        {user?.role === 'buyer' ? <button type="button" onClick={onCart}>Cart</button> : null}
        {user?.role === 'buyer' ? <button type="button" onClick={onDashboard}>Buyer Dashboard</button> : null}
        {user?.role === 'seller' ? <button type="button" onClick={onDashboard}>Seller Dashboard</button> : null}
        {user?.role === 'admin' ? <button type="button" onClick={onAdmin}>Admin</button> : null}
      </div>
      <div className="footer-meta">
        <span>Kathmandu, Nepal</span>
        <span>Fashion That Lives Longer</span>
        <span>(c) 2026 Online Clothes Thrifting System</span>
      </div>
    </footer>
  );
}
