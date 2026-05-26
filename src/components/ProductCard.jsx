import { ShoppingCart, Truck } from 'lucide-react';
import React, { useState } from 'react';
import { assetUrl } from '../api.js';
import { money } from '../utils/pricing.js';

export function ProductCard({ product, user, onAddToCart }) {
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
        <button
          className="primary-button"
          onClick={() => onAddToCart(product, quantity)}
          disabled={user?.role === 'seller' || user?.role === 'admin' || stock < 1}
        >
          <ShoppingCart size={17} /> {stock < 1 ? 'Out of stock' : 'Add to cart'}
        </button>
      </div>
    </article>
  );
}
