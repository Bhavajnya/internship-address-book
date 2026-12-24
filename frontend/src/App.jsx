import { useEffect, useState } from 'react';
import axios from 'axios';

const API_BASE = 'http://localhost:4000/api';

const emptyForm = {
  first_name: '',
  last_name: '',
  email: '',
  phone: '',
  company_name: '',
  city: '',
  notes: '',
  tag_ids: [],
};

function App() {
  const [contacts, setContacts] = useState([]);
  const [tags, setTags] = useState([]);
  const [newTag, setNewTag] = useState('');
  const [search, setSearch] = useState('');
  const [filterTagId, setFilterTagId] = useState('');
  const [form, setForm] = useState(emptyForm);
  const [editingId, setEditingId] = useState(null);
  const [error, setError] = useState('');

  const fetchContacts = async (query = search, tagId = filterTagId) => {
    try {
      const params = new URLSearchParams();
      if (query) params.append('search', query);
      if (tagId) params.append('tag_id', tagId);
      const res = await axios.get(`${API_BASE}/contacts?${params.toString()}`);
      setContacts(res.data);
    } catch (err) {
      console.error(err);
      setError('Could not load contacts. Make sure the backend is running.');
    }
  };

  const fetchTags = async () => {
    try {
      const res = await axios.get(`${API_BASE}/tags`);
      setTags(res.data);
    } catch (err) {
      console.error(err);
    }
  };

  useEffect(() => {
    fetchContacts('', '');
    fetchTags();
  }, []);

  const handleAddTag = async (e) => {
    e.preventDefault();
    if (!newTag.trim()) return;
    setError('');
    try {
      await axios.post(`${API_BASE}/tags`, { name: newTag.trim() });
      setNewTag('');
      fetchTags();
    } catch (err) {
      setError(err.response?.data?.error || 'Could not create tag.');
    }
  };

  const toggleFormTag = (tagId) => {
    setForm((prev) => ({
      ...prev,
      tag_ids: prev.tag_ids.includes(tagId)
        ? prev.tag_ids.filter((id) => id !== tagId)
        : [...prev.tag_ids, tagId],
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (!form.first_name || (!form.email && !form.phone)) {
      setError('First name and at least one of email or phone are required.');
      return;
    }
    try {
      if (editingId) {
        await axios.put(`${API_BASE}/contacts/${editingId}`, form);
        setEditingId(null);
      } else {
        await axios.post(`${API_BASE}/contacts`, form);
      }
      setForm(emptyForm);
      fetchContacts();
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to save contact.');
    }
  };

  const handleEdit = (c) => {
    setEditingId(c.id);
    setForm({
      first_name: c.first_name || '',
      last_name: c.last_name || '',
      email: c.email || '',
      phone: c.phone || '',
      company_name: c.company_name || '',
      city: c.city || '',
      notes: c.notes || '',
      tag_ids: (c.tags || []).map((t) => t.id),
    });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this contact?')) return;
    await axios.delete(`${API_BASE}/contacts/${id}`);
    fetchContacts();
  };

  return (
    <div style={{ maxWidth: 800, margin: '2rem auto', fontFamily: 'sans-serif', padding: '0 1rem' }}>
      <h1>Address Book</h1>

      {/* Tag Manager */}
      <form onSubmit={handleAddTag} style={{ display: 'flex', gap: '0.5rem', marginBottom: '1.5rem' }}>
        <input
          placeholder="New tag (e.g. Client, Team, Friend)"
          value={newTag}
          onChange={(e) => setNewTag(e.target.value)}
        />
        <button type="submit">Add Tag</button>
      </form>

      {/* Contact Add/Edit Form */}
      <form onSubmit={handleSubmit} style={{ display: 'grid', gap: '0.5rem', marginBottom: '2rem' }}>
        <div style={{ display: 'flex', gap: '0.5rem' }}>
          <input placeholder="First Name *" value={form.first_name} onChange={(e) => setForm({ ...form, first_name: e.target.value })} />
          <input placeholder="Last Name" value={form.last_name} onChange={(e) => setForm({ ...form, last_name: e.target.value })} />
        </div>
        <div style={{ display: 'flex', gap: '0.5rem' }}>
          <input placeholder="Email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
          <input placeholder="Phone" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
        </div>
        <div style={{ display: 'flex', gap: '0.5rem' }}>
          <input placeholder="Company" value={form.company_name} onChange={(e) => setForm({ ...form, company_name: e.target.value })} />
          <input placeholder="City" value={form.city} onChange={(e) => setForm({ ...form, city: e.target.value })} />
        </div>
        <input placeholder="Notes" value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} />

        {tags.length > 0 && (
          <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap', padding: '0.25rem 0' }}>
            {tags.map((t) => (
              <label key={t.id} style={{ display: 'flex', alignItems: 'center', gap: '0.25rem' }}>
                <input
                  type="checkbox"
                  checked={form.tag_ids.includes(t.id)}
                  onChange={() => toggleFormTag(t.id)}
                />
                {t.name}
              </label>
            ))}
          </div>
        )}

        <div style={{ display: 'flex', gap: '0.5rem' }}>
          <button type="submit" style={{ padding: '0.5rem 1rem' }}>
            {editingId ? 'Update Contact' : 'Add Contact'}
          </button>
          {editingId && (
            <button type="button" onClick={() => { setEditingId(null); setForm(emptyForm); }}>
              Cancel
            </button>
          )}
        </div>
        {error && <p style={{ color: 'red', margin: 0 }}>{error}</p>}
      </form>

      {/* Search + Tag Filter */}
      <div style={{ display: 'flex', gap: '0.5rem', marginBottom: '1rem' }}>
        <input
          placeholder="Search by name, email, or phone..."
          value={search}
          onChange={(e) => {
            setSearch(e.target.value);
            fetchContacts(e.target.value, filterTagId);
          }}
          style={{ flex: 1, padding: '0.5rem' }}
        />
        <select
          value={filterTagId}
          onChange={(e) => {
            setFilterTagId(e.target.value);
            fetchContacts(search, e.target.value);
          }}
          style={{ padding: '0.5rem' }}
        >
          <option value="">All Tags</option>
          {tags.map((t) => (
            <option key={t.id} value={t.id}>{t.name}</option>
          ))}
        </select>
      </div>

      {/* Contact List */}
      {contacts.length === 0 ? (
        <p>No contacts found.</p>
      ) : (
        <ul style={{ listStyle: 'none', padding: 0 }}>
          {contacts.map((c) => (
            <li key={c.id} style={{ border: '1px solid #555', padding: '0.75rem', marginBottom: '0.5rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div>
                <strong>{c.first_name} {c.last_name}</strong> {c.company_name && `(${c.company_name})`}
                <div style={{ fontSize: '0.9rem', color: '#aaa' }}>
                  {c.email && <span>{c.email} </span>}
                  {c.phone && <span>| {c.phone} </span>}
                  {c.city && <span>| {c.city}</span>}
                </div>
                {c.tags && c.tags.length > 0 && (
                  <div style={{ marginTop: '0.35rem', display: 'flex', gap: '0.35rem', flexWrap: 'wrap' }}>
                    {c.tags.map((t) => (
                      <span key={t.id} style={{ fontSize: '0.75rem', padding: '0.15rem 0.5rem', borderRadius: 12, background: '#2563eb', color: '#fff' }}>
                        {t.name}
                      </span>
                    ))}
                  </div>
                )}
              </div>
              <div style={{ display: 'flex', gap: '0.5rem' }}>
                <button onClick={() => handleEdit(c)}>Edit</button>
                <button onClick={() => handleDelete(c.id)}>Delete</button>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

export default App;