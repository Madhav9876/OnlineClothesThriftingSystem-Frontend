import { BadgeCheck, ClipboardList, ShoppingBag, ShoppingCart, Truck } from 'lucide-react';
import React from 'react';
import { OrderTable } from '../../components/OrderTable.jsx';
import { Stat } from '../../components/Stat.jsx';

export function BuyerDashboard({ orders, totals, onCancelOrder, onShop, onCart }) {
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
      <OrderTable orders={orders} onCancelOrder={onCancelOrder} empty="No purchases yet." />
    </>
  );
}

function BuyerOrderAlerts({ orders }) {
  if (!orders.length) return null;

  return (
    <section className="alert-panel">
      <div className="section-title"><Truck size={20} /><h3>Order updates</h3></div>
      {orders.map((order) => (
        <div className="alert-row" key={order.id}>
          <div>
            <strong>{order.product?.title || 'Product'}</strong>
            <span>
              {order.status === 'cancelled'
                ? 'This order was cancelled and the seller has been notified.'
                : `Your seller updated this order to ${order.status}.`}
            </span>
          </div>
          <small>{order.deliveryEstimate?.estimatedText || 'Estimate unavailable'}</small>
        </div>
      ))}
    </section>
  );
}
