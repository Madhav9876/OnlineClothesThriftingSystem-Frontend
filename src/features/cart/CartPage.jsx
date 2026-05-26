import { CreditCard, MapPin, ShoppingBag, Trash2 } from 'lucide-react';
import React, { useEffect, useState } from 'react';
import { assetUrl } from '../../api.js';
import { paymentMethods } from '../../constants.js';
import { getCartPricing, getItemDeliveryCharge } from '../../utils/pricing.js';

export function CartPage({ cart, user, onQuantity, onRemove, onBack, onCheckout }) {
  const [step, setStep] = useState('select');
  const [selectedIds, setSelectedIds] = useState(() => cart.map((item) => item.product.id));
  const [deliveryAddress, setDeliveryAddress] = useState(user.location || '');
  const selectedItems = cart.filter((item) => selectedIds.includes(item.product.id));
  const selectedPricing = getCartPricing(selectedItems);

  useEffect(() => {
    setSelectedIds((current) => {
      const cartIds = cart.map((item) => item.product.id);
      const kept = current.filter((id) => cartIds.includes(id));
      return kept.length ? kept : cartIds;
    });
  }, [cart]);

  const toggleSelected = (productId) => {
    setSelectedIds((current) =>
      current.includes(productId) ? current.filter((id) => id !== productId) : [...current, productId]
    );
  };

  const goDelivery = () => {
    if (!selectedItems.length) return;
    setStep('delivery');
  };

  const goPayment = (event) => {
    event.preventDefault();
    setStep('payment');
  };

  const completePayment = (payment) => {
    onCheckout({ items: selectedItems, deliveryAddress, ...payment });
  };

  return (
    <section id="cart" className="cart-page">
      <div className="cart-page-header">
        <div>
          <p className="eyebrow">Buyer cart</p>
          <h3>{step === 'select' ? 'Select items to pay' : step === 'delivery' ? 'Delivery details' : 'Payment details'}</h3>
        </div>
        <button className="ghost-button" type="button" onClick={onBack}>Back to shop</button>
      </div>

      <div className="checkout-steps">
        <span className={step === 'select' ? 'active' : ''}>1. Cart</span>
        <span className={step === 'delivery' ? 'active' : ''}>2. Delivery</span>
        <span className={step === 'payment' ? 'active' : ''}>3. Payment</span>
      </div>

      {step === 'select' ? (
        <div className="cart-grid">
          <div className="cart-items">
            {!cart.length ? <p className="empty">Your cart is empty. Add clothes from the shop first.</p> : null}
            {cart.map((item) => (
              <div className="cart-row selectable-cart-row" key={item.product.id}>
                <label className="cart-select">
                  <input
                    type="checkbox"
                    checked={selectedIds.includes(item.product.id)}
                    onChange={() => toggleSelected(item.product.id)}
                  />
                </label>
                <img
                  src={assetUrl(item.product.imageUrl)}
                  alt={item.product.title}
                />
                <div>
                  <strong>{item.product.title}</strong>
                  <span>{item.product.brand} / {item.product.size} / Rs. {item.product.price}</span>
                  <span>Delivery charge Rs. {getItemDeliveryCharge(item)}</span>
                </div>
                <label>
                  Qty
                  <input
                    type="number"
                    min="1"
                    max={Math.max(1, Number(item.product.quantity || 1))}
                    value={item.quantity}
                    onChange={(event) => onQuantity(item.product.id, event.target.value)}
                  />
                </label>
                <strong>Rs. {item.product.price * item.quantity}</strong>
                <button className="icon-button" type="button" onClick={() => onRemove(item.product.id)} aria-label="Remove from cart">
                  <Trash2 size={18} />
                </button>
              </div>
            ))}
          </div>
          <CartSummary
            count={selectedItems.length}
            pricing={selectedPricing}
            buttonText="Proceed to delivery"
            disabled={!selectedItems.length}
            onNext={goDelivery}
          />
        </div>
      ) : null}

      {step === 'delivery' ? (
        <div className="cart-grid">
          <form className="checkout-form" onSubmit={goPayment}>
            <div className="section-title"><MapPin size={20} /><h3>Delivery address</h3></div>
            <label>
              Full delivery details
              <textarea
                value={deliveryAddress}
                onChange={(event) => setDeliveryAddress(event.target.value)}
                placeholder="House number, street, city, landmark and phone note"
                required
              />
            </label>
            <div className="checkout-actions">
              <button className="ghost-button" type="button" onClick={() => setStep('select')}>Back to cart</button>
              <button className="primary-button" type="submit">Proceed to payment</button>
            </div>
          </form>
          <CartSummary count={selectedItems.length} pricing={selectedPricing} />
        </div>
      ) : null}

      {step === 'payment' ? (
        <div className="cart-grid">
          <PaymentForm
            items={selectedItems}
            onBack={() => setStep('delivery')}
            onPay={completePayment}
          />
          <CartSummary count={selectedItems.length} pricing={selectedPricing} address={deliveryAddress} />
        </div>
      ) : null}
    </section>
  );
}

function CartSummary({ count, pricing, address, buttonText, disabled, onNext }) {
  return (
    <aside className="cart-summary">
      <div className="section-title"><ShoppingBag size={20} /><h3>Order summary</h3></div>
      <div className="summary-line"><span>Selected items</span><strong>{count}</strong></div>
      <div className="summary-line"><span>Clothes subtotal</span><strong>Rs. {pricing.subtotal}</strong></div>
      <div className="summary-line"><span>Delivery charge</span><strong>Rs. {pricing.deliveryCharge}</strong></div>
      {pricing.serviceCharge ? <div className="summary-line"><span>COD service charge</span><strong>Rs. {pricing.serviceCharge}</strong></div> : null}
      <div className="summary-line total-line"><span>Total</span><strong>Rs. {pricing.total}</strong></div>
      {address ? <p className="summary-address">{address}</p> : null}
      {buttonText ? (
        <button className="primary-button" type="button" disabled={disabled} onClick={onNext}>
          {buttonText}
        </button>
      ) : null}
    </aside>
  );
}

function PaymentForm({ items, onBack, onPay }) {
  const [paymentMethod, setPaymentMethod] = useState('eSewa');
  const [walletId, setWalletId] = useState('');
  const [walletPassword, setWalletPassword] = useState('');
  const [walletMpin, setWalletMpin] = useState('');
  const [walletToken, setWalletToken] = useState('');
  const [bankName, setBankName] = useState('');
  const [accountName, setAccountName] = useState('');
  const [accountNumber, setAccountNumber] = useState('');
  const [branch, setBranch] = useState('');
  const pricing = getCartPricing(items, paymentMethod);

  const submit = (event) => {
    event.preventDefault();
    const paymentDetails = paymentMethod === 'eSewa'
      ? { walletId, password: walletPassword, mpin: walletMpin, token: walletToken }
      : paymentMethod === 'Khalti'
        ? { walletId, password: walletPassword }
        : { bankName, accountName, accountNumber, branch };
    onPay({ paymentMethod, paymentDetails });
  };

  return (
    <form className="checkout-form" onSubmit={submit}>
      <div className="section-title"><CreditCard size={20} /><h3>Payment</h3></div>
      <div className="payment-options">
        {paymentMethods.map((method) => (
          <label className={paymentMethod === method ? 'payment-option selected' : 'payment-option'} key={method}>
            <input
              type="radio"
              name="paymentMethod"
              value={method}
              checked={paymentMethod === method}
              onChange={(event) => setPaymentMethod(event.target.value)}
            />
            {method}
          </label>
        ))}
      </div>
      {paymentMethod === 'eSewa' ? (
        <div className="payment-detail-fields">
          <p className="payment-helper">Use test IDs 9806800001 to 9806800005, password Nepal@123, MPIN 1122, token 123456.</p>
          <label>
            eSewa ID
            <input
              value={walletId}
              onChange={(event) => setWalletId(event.target.value)}
              placeholder="9806800001"
              required
            />
          </label>
          <label>
            eSewa password
            <input
              type="password"
              value={walletPassword}
              onChange={(event) => setWalletPassword(event.target.value)}
              placeholder="Nepal@123"
              required
            />
          </label>
          <label>
            MPIN
            <input
              value={walletMpin}
              onChange={(event) => setWalletMpin(event.target.value)}
              placeholder="1122"
              required
            />
          </label>
          <label>
            Token
            <input
              value={walletToken}
              onChange={(event) => setWalletToken(event.target.value)}
              placeholder="123456"
              required
            />
          </label>
        </div>
      ) : null}
      {paymentMethod === 'Khalti' ? (
        <div className="payment-detail-fields">
          <label>
            Khalti ID
            <input
              value={walletId}
              onChange={(event) => setWalletId(event.target.value)}
              placeholder="98XXXXXXXX or Khalti ID"
              required
            />
          </label>
          <label>
            Khalti password
            <input
              type="password"
              value={walletPassword}
              onChange={(event) => setWalletPassword(event.target.value)}
              placeholder="Wallet password"
              required
            />
          </label>
        </div>
      ) : null}
      {paymentMethod === 'Bank Transfer' ? (
        <div className="payment-detail-fields">
          <label>
            Bank name
            <input value={bankName} onChange={(event) => setBankName(event.target.value)} placeholder="Nabil Bank" required />
          </label>
          <label>
            Account holder
            <input value={accountName} onChange={(event) => setAccountName(event.target.value)} placeholder="Full account name" required />
          </label>
          <label>
            Account number
            <input value={accountNumber} onChange={(event) => setAccountNumber(event.target.value)} placeholder="Bank account number" required />
          </label>
          <label>
            Branch
            <input value={branch} onChange={(event) => setBranch(event.target.value)} placeholder="Branch name" />
          </label>
        </div>
      ) : null}
      {paymentMethod === 'Cash on Delivery' ? (
        <p className="payment-note">Payment will be collected when the delivery reaches your address. A Rs. 10 Cash On Delivery service charge is added.</p>
      ) : null}
      <div className="price-breakdown">
        <div><span>Clothes subtotal</span><strong>Rs. {pricing.subtotal}</strong></div>
        <div><span>Delivery charge</span><strong>Rs. {pricing.deliveryCharge}</strong></div>
        {pricing.serviceCharge ? <div><span>COD service charge</span><strong>Rs. {pricing.serviceCharge}</strong></div> : null}
      </div>
      <div className="checkout-total">
        <span>Total</span>
        <strong>Rs. {pricing.total}</strong>
      </div>
      <div className="checkout-actions">
        <button className="ghost-button" type="button" onClick={onBack}>Back to delivery</button>
        <button className="primary-button" type="submit"><ShoppingBag size={17} />Place order</button>
      </div>
    </form>
  );
}
