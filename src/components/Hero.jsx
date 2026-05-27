import { ShoppingBag, Store, UserRound } from 'lucide-react';
import React from 'react';

export function Hero({ user, onDashboard, onShop }) {
  return (
    <section className="hero">
      <div className="hero-copy">
        <p className="eyebrow">Thrifted in Nepal</p>
        <h2>Give great clothes another life.</h2>
        <p>
          Online Clothes Thrifting System connects buyers looking for affordable style with sellers listing clean, quality pre-loved clothing
          across Kathmandu, Pokhara, bhairahawa,Lalitpur and beyond.
        </p>
        <div className="hero-actions">
          {user?.role !== 'seller' && user?.role !== 'admin' ? (
            <button className="primary-link" type="button" onClick={onShop}><ShoppingBag size={18} />Browse Clothes</button>
          ) : null}
          {user?.role === 'seller' ? (
            <button className="primary-link" type="button" onClick={onDashboard}><Store size={18} />View Listings</button>
          ) : null}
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
  );
}
