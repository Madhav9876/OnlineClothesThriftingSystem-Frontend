export function money(value) {
  return Math.round(Number(value || 0));
}

export function getItemDeliveryCharge(item) {
  return money(item.product?.deliveryEstimate?.estimatedCost);
}

export function getCartPricing(items, paymentMethod = '') {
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

export function getOrderPricing(order) {
  const subtotal = order.subtotal ?? money(order.product?.price) * Number(order.quantity || 1);
  const deliveryCharge = order.deliveryCharge ?? money(order.deliveryEstimate?.estimatedCost);
  const serviceCharge = order.serviceCharge ?? (order.paymentMethod === 'Cash on Delivery' ? 10 : 0);
  const total = order.total ?? subtotal + deliveryCharge + serviceCharge;

  return { subtotal, deliveryCharge, serviceCharge, total };
}
