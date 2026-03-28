import React, { useEffect, useState } from 'react';
import Layout from '../components/Layout';
import { api } from '../api/client';
import { useData } from '../context/DataContext';

interface IssuePayload {
  title: string;
  description: string;
  product_id?: string;
  order_id?: string;
  image_url?: string;
}

export default function ReportIssuePage() {
  const { products, orders, fetchProducts, fetchOrders } = useData();
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [productId, setProductId] = useState('');
  const [orderId, setOrderId] = useState('');
  const [imageUrl, setImageUrl] = useState('');
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    fetchProducts();
    fetchOrders();
  }, [fetchProducts, fetchOrders]);

  function handleFileChange(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) {
      setImageUrl('');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => setImageUrl(typeof reader.result === 'string' ? reader.result : '');
    reader.readAsDataURL(file);
  }

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    if (!title.trim() || !description.trim()) {
      setError('Issue title and description are required.');
      return;
    }

    const payload: IssuePayload = {
      title: title.trim(),
      description: description.trim(),
      product_id: productId || undefined,
      order_id: orderId || undefined,
      image_url: imageUrl || undefined,
    };

    setLoading(true);
    setError('');
    setSuccess('');
    try {
      await api.post('/issues', payload);
      setTitle('');
      setDescription('');
      setProductId('');
      setOrderId('');
      setImageUrl('');
      setSuccess('Issue submitted successfully. Our support team can review it from the issues module.');
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to submit issue');
    }
    setLoading(false);
  }

  return (
    <Layout title="Report Issue">
      <div className="dashboard-grid">
        <div className="card">
          <div className="card-header"><h2>Submit A Support Issue</h2></div>
          <div className="card-body">
            {error && <div className="alert alert-danger"><i className="fas fa-exclamation-circle" /> {error}</div>}
            {success && <div className="alert alert-success"><i className="fas fa-check-circle" /> {success}</div>}
            <form onSubmit={handleSubmit}>
              <div className="form-group">
                <label className="form-label">Issue Title *</label>
                <input className="form-control" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Briefly describe the issue" />
              </div>
              <div className="form-group">
                <label className="form-label">Description *</label>
                <textarea className="form-control" rows={5} value={description} onChange={(e) => setDescription(e.target.value)} placeholder="Tell us what went wrong, what you expected, and what happened instead." style={{ resize: 'vertical' }} />
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Product</label>
                  <select className="form-control" value={productId} onChange={(e) => setProductId(e.target.value)}>
                    <option value="">Select a product</option>
                    {products.filter((product) => product.is_active).map((product) => (
                      <option key={product.id} value={product.id}>{product.name}</option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Order</label>
                  <select className="form-control" value={orderId} onChange={(e) => setOrderId(e.target.value)}>
                    <option value="">Select an order</option>
                    {orders.map((order) => (
                      <option key={order.id} value={order.id}>{order.id} - {order.status}</option>
                    ))}
                  </select>
                </div>
              </div>
              <div className="form-group">
                <label className="form-label">Upload Image</label>
                <input type="file" className="form-control" accept="image/*" onChange={handleFileChange} />
                {imageUrl && <span className="text-muted text-sm">Image attached.</span>}
              </div>
              <button type="submit" className="btn btn-primary" disabled={loading}>
                {loading ? <><i className="fas fa-spinner fa-spin" /> Submitting...</> : <><i className="fas fa-paper-plane" /> Submit Issue</>}
              </button>
            </form>
          </div>
        </div>

        <div className="card">
          <div className="card-header"><h2>Helpful Tips</h2></div>
          <div className="card-body">
            <div style={{ display: 'grid', gap: 14 }}>
              <div>
                <div className="fw-600">Be specific</div>
                <div className="text-muted text-sm">Include the exact product or order when possible so support can resolve the issue faster.</div>
              </div>
              <div>
                <div className="fw-600">Add an image</div>
                <div className="text-muted text-sm">A screenshot or product photo can make troubleshooting much easier.</div>
              </div>
              <div>
                <div className="fw-600">Track status</div>
                <div className="text-muted text-sm">Support can move your issue from open to in progress and then resolved.</div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </Layout>
  );
}
