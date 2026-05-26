import { BadgeCheck, PackageCheck, Pencil, Plus, Save, Store, Trash2, X } from 'lucide-react';
import React, { useState } from 'react';
import { assetUrl } from '../../api.js';
import { OrderTable } from '../../components/OrderTable.jsx';
import { Select } from '../../components/Select.jsx';
import { Stat } from '../../components/Stat.jsx';
import { colors, genders, sizes, types } from '../../constants.js';
import { getOrderPricing } from '../../utils/pricing.js';

export function SellerDashboard({
  orders,
  products,
  totals,
  onCreate,
  onStatus,
  onDeleteProduct,
  onUpdateProductDescription,
  notice,
  isPublishing
}) {
  const [editingId, setEditingId] = useState('');
  const [draftDescription, setDraftDescription] = useState('');
  const orderAlerts = orders.filter((order) => ['placed', 'cancelled'].includes(order.status)).slice(0, 5);

  const startEditing = (product) => {
    setEditingId(product.id);
    setDraftDescription(product.description || '');
  };

  const saveDescription = async (event, product) => {
    event.preventDefault();
    const updated = await onUpdateProductDescription(product, draftDescription);
    if (updated) {
      setEditingId('');
      setDraftDescription('');
    }
  };

  return (
    <div className="seller-grid">
      <div>
        <SellerOrderAlerts orders={orderAlerts} />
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
                {editingId === product.id ? (
                  <form className="listing-edit-form" onSubmit={(event) => saveDescription(event, product)}>
                    <label>
                      Product description
                      <textarea
                        value={draftDescription}
                        onChange={(event) => setDraftDescription(event.target.value)}
                        rows="3"
                        placeholder="Describe fabric, fit, flaws and pickup notes"
                      />
                    </label>
                    <div className="inline-actions">
                      <button className="primary-button" type="submit"><Save size={16} />Save</button>
                      <button className="ghost-button" type="button" onClick={() => setEditingId('')}><X size={16} />Cancel</button>
                    </div>
                  </form>
                ) : (
                  <p className="listing-description">{product.description || 'No description added yet.'}</p>
                )}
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
                {editingId !== product.id ? (
                  <button className="ghost-button" type="button" onClick={() => startEditing(product)}>
                    <Pencil size={16} />Edit
                  </button>
                ) : null}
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
      <div className="section-title"><PackageCheck size={20} /><h3>Order alerts</h3></div>
      {orders.map((order) => {
        const pricing = getOrderPricing(order);
        const cancelled = order.status === 'cancelled';

        return (
          <div className="alert-row" key={order.id}>
            <div>
              <strong>{order.product?.title || 'Product'}</strong>
              <span>
                {cancelled
                  ? `${order.buyerName} cancelled this order. Stock has been returned to your listing.`
                  : `${order.buyerName} ordered ${order.quantity || 1} item. Update delivery status when processing starts.`}
              </span>
            </div>
            <small>{cancelled ? 'Cancelled' : `Rs. ${pricing.total}`}</small>
          </div>
        );
      })}
    </section>
  );
}
