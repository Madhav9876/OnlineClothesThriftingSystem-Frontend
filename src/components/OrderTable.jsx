import React from 'react';
import { orderStatuses } from '../constants.js';
import { getOrderPricing } from '../utils/pricing.js';

function canBuyerCancel(order) {
  return !['delivered', 'cancelled'].includes(order.status);
}

export function OrderTable({ orders, seller = false, onStatus, onCancelOrder, empty }) {
  if (!orders.length) return <p className="empty">{empty}</p>;

  const showActions = Boolean(onCancelOrder);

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
            {showActions ? <th>Action</th> : null}
          </tr>
        </thead>
        <tbody>
          {orders.map((order) => {
            const pricing = getOrderPricing(order);
            const isCancelled = order.status === 'cancelled';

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
                  {seller && !isCancelled ? (
                    <select value={order.status} onChange={(event) => onStatus(order.id, event.target.value)}>
                      {orderStatuses.map((status) => <option key={status} value={status}>{status}</option>)}
                    </select>
                  ) : (
                    <span className="status-pill">{order.status}</span>
                  )}
                </td>
                <td>{order.deliveryEstimate?.estimatedText || 'Estimate unavailable'}</td>
                <td>{order.deliveryAddress}</td>
                {showActions ? (
                  <td>
                    {canBuyerCancel(order) ? (
                      <button className="danger-button" type="button" onClick={() => onCancelOrder(order)}>
                        Cancel order
                      </button>
                    ) : (
                      <span className="muted-cell">No action</span>
                    )}
                  </td>
                ) : null}
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
