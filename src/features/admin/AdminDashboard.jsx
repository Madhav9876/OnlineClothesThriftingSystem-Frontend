import { ClipboardList, PackageCheck, Store, UserRound } from 'lucide-react';
import React from 'react';
import { OrderTable } from '../../components/OrderTable.jsx';
import { Stat } from '../../components/Stat.jsx';

export function AdminDashboard({ data, onDeleteProduct, onDeleteUser }) {
  return (
    <section id="admin-dashboard" className="dashboard admin-dashboard">
      <div className="section-heading">
        <div>
          <p className="eyebrow">Admin dashboard</p>
          <h3>Monitor users, listings and orders</h3>
        </div>
        <UserRound size={26} />
      </div>
      <div className="stats-grid">
        <Stat icon={<UserRound size={22} />} label="Users" value={data.users.length} />
        <Stat icon={<Store size={22} />} label="Listings" value={data.products.length} />
        <Stat icon={<ClipboardList size={22} />} label="Orders" value={data.orders.length} />
        <Stat icon={<PackageCheck size={22} />} label="Sellers" value={data.users.filter((user) => user.role === 'seller').length} />
      </div>
      <div className="admin-grid">
        <section>
          <h4 className="subheading">Users</h4>
          <div className="admin-list">
            {data.users.map((item) => (
              <div className="admin-row" key={item.id}>
                <div><strong>{item.name}</strong><span>{item.email} / {item.role}</span></div>
                {item.role !== 'admin' ? <button className="danger-button" type="button" onClick={() => onDeleteUser(item)}>Remove</button> : null}
              </div>
            ))}
          </div>
        </section>
        <section>
          <h4 className="subheading">Products</h4>
          <div className="admin-list">
            {data.products.map((item) => (
              <div className="admin-row" key={item.id}>
                <div><strong>{item.title}</strong><span>{item.sellerName} / Rs. {item.price} / Qty {item.quantity ?? 1}</span></div>
                <button className="danger-button" type="button" onClick={() => onDeleteProduct(item)}>Remove</button>
              </div>
            ))}
          </div>
        </section>
      </div>
      <h4 className="subheading">Orders</h4>
      <OrderTable orders={data.orders} empty="No orders yet." />
    </section>
  );
}
