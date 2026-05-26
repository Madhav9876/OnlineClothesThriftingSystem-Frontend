import { Filter, Search } from 'lucide-react';
import React from 'react';
import { ProductCard } from '../../components/ProductCard.jsx';
import { Select } from '../../components/Select.jsx';
import { colors, genders, sizes, types } from '../../constants.js';

const emptyFilters = { type: '', size: '', color: '', gender: '', brand: '', minPrice: '', maxPrice: '' };

function recommendationLabel(product) {
  const reason = String(product.recommendationReason || '').toLowerCase();
  return reason.includes('order') || reason.includes('purchase') || reason.includes('buyer')
    ? 'Personalized from buyer order patterns'
    : 'Similar to your preferred clothes';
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
        <span>Personalized picks</span>
      </div>
      <div className="recommendation-grid">
        {recommendations.map((product) => (
          <div className="recommendation-card" key={product.id}>
            <ProductCard product={product} user={{ role: 'buyer' }} onAddToCart={onAddToCart} />
            <div className="recommendation-meta">
              <span>{recommendationLabel(product)}</span>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}

export function ShopPage({ filters, products, recommendations, setFilters, user, onAddToCart }) {
  const visibleRecommendations = recommendations.filter((product) => Number(product.recommendationScore || 0) >= 0.5);

  return (
    <section id="shop" className="shop-layout">
      <aside className="filters">
        <div className="section-title">
          <Filter size={20} />
          <h3>Filters</h3>
        </div>
        <label>
          Search brand
          <div className="input-icon">
            <Search size={16} />
            <input
              value={filters.brand}
              onChange={(event) => setFilters({ ...filters, brand: event.target.value })}
              placeholder="Nike, Zara..."
            />
          </div>
        </label>
        <label>
          Clothes type
          <Select value={filters.type} onChange={(event) => setFilters({ ...filters, type: event.target.value })} options={types} />
        </label>
        <label>
          Size
          <Select value={filters.size} onChange={(event) => setFilters({ ...filters, size: event.target.value })} options={sizes} />
        </label>
        <label>
          Color
          <Select value={filters.color} onChange={(event) => setFilters({ ...filters, color: event.target.value })} options={colors} />
        </label>
        <label>
          Gender
          <Select value={filters.gender} onChange={(event) => setFilters({ ...filters, gender: event.target.value })} options={genders} />
        </label>
        <div className="price-grid">
          <label>
            Min price
            <input
              type="number"
              value={filters.minPrice}
              onChange={(event) => setFilters({ ...filters, minPrice: event.target.value })}
              placeholder="Rs."
            />
          </label>
          <label>
            Max price
            <input
              type="number"
              value={filters.maxPrice}
              onChange={(event) => setFilters({ ...filters, maxPrice: event.target.value })}
              placeholder="Rs."
            />
          </label>
        </div>
        <button className="ghost-button wide" type="button" onClick={() => setFilters(emptyFilters)}>Clear</button>
      </aside>

      <section className="products">
        {user?.role === 'buyer' ? (
          <ShopRecommendations recommendations={visibleRecommendations} onAddToCart={onAddToCart} />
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
            <ProductCard key={product.id} product={product} user={user} onAddToCart={onAddToCart} />
          ))}
        </div>
      </section>
    </section>
  );
}
