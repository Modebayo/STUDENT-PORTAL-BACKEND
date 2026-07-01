import { query, queryOne } from '../../config/database.js';
import { NotFoundError } from '../../middleware/errorHandler.js';
import { paginatedResponse } from '../../utils/helpers.js';

export async function listItems(pagination, { search, category, itemType }) {
  const { page, limit, offset } = pagination;
  let where = 'WHERE li.is_active = TRUE';
  const params = [];

  if (search) {
    where += ' AND (li.title LIKE ? OR li.author LIKE ? OR li.isbn LIKE ?)';
    params.push(`%${search}%`, `%${search}%`, `%${search}%`);
  }
  if (category) { where += ' AND li.category = ?'; params.push(category); }
  if (itemType) { where += ' AND li.item_type = ?'; params.push(itemType); }

  const total = (await queryOne(`SELECT COUNT(*) as count FROM library_items li ${where}`, params))?.count || 0;

  const rows = await query(
    `SELECT li.* FROM library_items li ${where} ORDER BY li.title ASC LIMIT ? OFFSET ?`,
    [...params, limit, offset]
  );
  return paginatedResponse(rows, total, page, limit);
}

export async function getItemById(id) {
  const item = await queryOne('SELECT * FROM library_items WHERE id = ? AND is_active = TRUE', [id]);
  if (!item) throw new NotFoundError('Library item');
  return item;
}

export async function createItem(data) {
  const result = await query(
    `INSERT INTO library_items (title, author, isbn, publisher, category, item_type, file_url, is_physical, quantity, available)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [data.title, data.author || null, data.isbn || null, data.publisher || null,
     data.category || null, data.itemType || 'book', data.fileUrl || null,
     data.isPhysical || false, data.quantity || 1, data.quantity || 1]
  );
  return getItemById(result.insertId);
}

export async function updateItem(id, data) {
  const item = await queryOne('SELECT id FROM library_items WHERE id = ?', [id]);
  if (!item) throw new NotFoundError('Library item');

  const fields = []; const values = [];
  const map = { title: 'title', author: 'author', isbn: 'isbn', publisher: 'publisher',
    category: 'category', itemType: 'item_type', fileUrl: 'file_url', isPhysical: 'is_physical',
    quantity: 'quantity', available: 'available', isActive: 'is_active' };
  for (const [key, field] of Object.entries(map)) {
    if (data[key] !== undefined) { fields.push(`${field} = ?`); values.push(data[key]); }
  }
  if (fields.length > 0) { values.push(id); await query(`UPDATE library_items SET ${fields.join(', ')} WHERE id = ?`, values); }
  return getItemById(id);
}

export async function deleteItem(id) {
  const item = await queryOne('SELECT id FROM library_items WHERE id = ?', [id]);
  if (!item) throw new NotFoundError('Library item');
  await query('UPDATE library_items SET is_active = FALSE WHERE id = ?', [id]);
}

export async function getCategories() {
  const rows = await query('SELECT DISTINCT category FROM library_items WHERE category IS NOT NULL AND is_active = TRUE ORDER BY category');
  return rows.map(r => r.category);
}
