const express = require('express');
const cors = require('cors');
const pool = require('./config/db');
require('dotenv').config();

const app = express();
app.use(cors());
app.use(express.json());

app.get('/', (req, res) => {
  res.send('Address Book API is running! Try /api/health or /api/contacts');
});

app.get('/api/health', async (req, res) => {
  try {
    await pool.query('SELECT 1');
    res.json({ status: 'ok', database: process.env.DB_NAME });
  } catch (err) {
    res.status(500).json({ status: 'error', message: err.message });
  }
});

// Helper: attach tags array to each contact
async function attachTags(contacts) {
  if (contacts.length === 0) return [];
  const ids = contacts.map((c) => c.id);
  const [rows] = await pool.query(
    `SELECT ct.contact_id, t.id, t.name
     FROM contact_tags ct
     JOIN tags t ON t.id = ct.tag_id
     WHERE ct.contact_id IN (?)`,
    [ids]
  );
  const map = {};
  for (const r of rows) {
    if (!map[r.contact_id]) map[r.contact_id] = [];
    map[r.contact_id].push({ id: r.id, name: r.name });
  }
  return contacts.map((c) => ({ ...c, tags: map[c.id] || [] }));
}

// Get all contacts (optional ?search= and ?tag_id=)
app.get('/api/contacts', async (req, res) => {
  const { search = '', tag_id = '' } = req.query;
  try {
    const term = `%${search}%`;
    let query = `
      SELECT DISTINCT c.* FROM contacts c
      LEFT JOIN contact_tags ct ON ct.contact_id = c.id
      WHERE (c.first_name LIKE ? OR c.last_name LIKE ? OR c.email LIKE ? OR c.phone LIKE ?)
    `;
    const params = [term, term, term, term];

    if (tag_id) {
      query += ' AND ct.tag_id = ?';
      params.push(Number(tag_id));
    }
    query += ' ORDER BY c.created_at DESC';

    const [rows] = await pool.query(query, params);
    const withTags = await attachTags(rows);
    res.json(withTags);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Add a new contact (with optional tag_ids array)
app.post('/api/contacts', async (req, res) => {
  const { first_name, last_name, email, phone, company_name, city, notes, tag_ids = [] } = req.body;
  if (!first_name || (!email && !phone)) {
    return res.status(400).json({ error: 'first_name and at least one of email or phone are required.' });
  }
  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();
    const [result] = await conn.query(
      `INSERT INTO contacts (first_name, last_name, email, phone, company_name, city, notes)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [first_name, last_name, email, phone, company_name, city, notes]
    );
    const contactId = result.insertId;

    if (Array.isArray(tag_ids) && tag_ids.length > 0) {
      const values = tag_ids.map((tid) => [contactId, Number(tid)]);
      await conn.query('INSERT IGNORE INTO contact_tags (contact_id, tag_id) VALUES ?', [values]);
    }
    await conn.commit();
    res.status(201).json({ id: contactId, message: 'Contact created' });
  } catch (err) {
    await conn.rollback();
    res.status(500).json({ error: err.message });
  } finally {
    conn.release();
  }
});

// Edit an existing contact (and replace its tags)
app.put('/api/contacts/:id', async (req, res) => {
  const { first_name, last_name, email, phone, company_name, city, notes, tag_ids = [] } = req.body;
  if (!first_name || (!email && !phone)) {
    return res.status(400).json({ error: 'first_name and at least one of email or phone are required.' });
  }
  const contactId = Number(req.params.id);
  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();
    await conn.query(
      `UPDATE contacts
       SET first_name = ?, last_name = ?, email = ?, phone = ?, company_name = ?, city = ?, notes = ?
       WHERE id = ?`,
      [first_name, last_name, email, phone, company_name, city, notes, contactId]
    );
    await conn.query('DELETE FROM contact_tags WHERE contact_id = ?', [contactId]);
    if (Array.isArray(tag_ids) && tag_ids.length > 0) {
      const values = tag_ids.map((tid) => [contactId, Number(tid)]);
      await conn.query('INSERT IGNORE INTO contact_tags (contact_id, tag_id) VALUES ?', [values]);
    }
    await conn.commit();
    res.json({ message: 'Contact updated' });
  } catch (err) {
    await conn.rollback();
    res.status(500).json({ error: err.message });
  } finally {
    conn.release();
  }
});

// Delete a contact
app.delete('/api/contacts/:id', async (req, res) => {
  try {
    await pool.query('DELETE FROM contacts WHERE id = ?', [req.params.id]);
    res.json({ message: 'Contact deleted' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Get all tags
app.get('/api/tags', async (req, res) => {
  try {
    const [rows] = await pool.query('SELECT * FROM tags ORDER BY name ASC');
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Create a new tag
app.post('/api/tags', async (req, res) => {
  const name = (req.body.name || '').trim();
  if (!name) return res.status(400).json({ error: 'Tag name is required.' });
  try {
    const [result] = await pool.query('INSERT INTO tags (name) VALUES (?)', [name]);
    res.status(201).json({ id: result.insertId, name });
  } catch (err) {
    if (err.code === 'ER_DUP_ENTRY') {
      return res.status(409).json({ error: 'Tag already exists.' });
    }
    res.status(500).json({ error: err.message });
  }
});

const PORT = process.env.PORT || 4000;
app.listen(PORT, () => console.log(`Server running on http://localhost:${PORT}`));