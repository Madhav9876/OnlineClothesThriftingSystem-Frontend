import React, { useState } from 'react';
import { api } from '../../api.js';

export function AuthPanel({ onAuth }) {
  const [mode, setMode] = useState('login');
  const [role, setRole] = useState('buyer');
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const submit = async (event) => {
    event.preventDefault();
    setError('');
    setSuccess('');
    const values = Object.fromEntries(new FormData(event.currentTarget));

    try {
      if (mode === 'forgot') {
        const result = await api.forgotPassword({
          email: values.email,
          role,
          newPassword: values.newPassword
        });
        setSuccess(result.message);
        event.currentTarget.reset();
        setMode('login');
        return;
      }

      const payload = mode === 'login'
        ? { email: values.email, password: values.password }
        : { ...values, role };
      const session = mode === 'login' ? await api.login(payload) : await api.signup(payload);
      onAuth(session);
    } catch (caught) {
      setError(caught.message);
    }
  };

  return (
    <section id="auth" className="auth-panel">
      <div>
        <p className="eyebrow">Join Online Clothes Thrifting System</p>
        <h3>{mode === 'login' ? 'Login' : mode === 'signup' ? 'Create your account' : 'Reset your password'}</h3>
        <p className="muted">
          {mode === 'forgot'
            ? 'Select buyer or seller, enter your registered email, then set a new password.'
            : 'Use one login form. Online Clothes Thrifting System redirects buyers, sellers and admins by their registered role.'}
        </p>
      </div>
      <form onSubmit={submit}>
        {mode === 'signup' ? (
          <>
            <div className="segmented">
              <button type="button" className={role === 'buyer' ? 'active' : ''} onClick={() => setRole('buyer')}>Buyer</button>
              <button type="button" className={role === 'seller' ? 'active' : ''} onClick={() => setRole('seller')}>Seller</button>
            </div>
            <input name="name" placeholder="Full name" required />
            <input name="location" placeholder="Location in Nepal" defaultValue="Kathmandu, Nepal" />
            <input name="phone" placeholder="Phone number" />
          </>
        ) : null}
        <input name="email" type="email" placeholder="Email address" required />
        {mode === 'forgot' ? (
          <>
            <div className="segmented">
              <button type="button" className={role === 'buyer' ? 'active' : ''} onClick={() => setRole('buyer')}>Buyer</button>
              <button type="button" className={role === 'seller' ? 'active' : ''} onClick={() => setRole('seller')}>Seller</button>
            </div>
            <input name="newPassword" type="password" placeholder="New password" required minLength="6" />
          </>
        ) : (
          <input name="password" type="password" placeholder="Password" required minLength="6" />
        )}
        {error ? <p className="error">{error}</p> : null}
        {success ? <p className="success-text">{success}</p> : null}
        <button className="primary-button" type="submit">
          {mode === 'login' ? 'Login' : mode === 'signup' ? `Signup as ${role}` : `Reset ${role} password`}
        </button>
        <div className="auth-links">
          <button className="text-button" type="button" onClick={() => setMode(mode === 'login' ? 'signup' : 'login')}>
            {mode === 'login' ? 'Need an account?' : 'Already registered?'}
          </button>
          {mode === 'login' ? (
            <button className="text-button" type="button" onClick={() => setMode('forgot')}>
              Forgot password?
            </button>
          ) : null}
        </div>
      </form>
    </section>
  );
}
