import * as libraryService from './library.service.js';

export async function list(req, res, next) {
  try {
    const result = await libraryService.listItems(req.pagination, req.query);
    res.json({ status: 'success', ...result });
  } catch (error) { next(error); }
}

export async function getById(req, res, next) {
  try {
    const item = await libraryService.getItemById(req.params.id);
    res.json({ status: 'success', data: item });
  } catch (error) { next(error); }
}

export async function create(req, res, next) {
  try {
    const item = await libraryService.createItem(req.body);
    res.status(201).json({ status: 'success', data: item });
  } catch (error) { next(error); }
}

export async function update(req, res, next) {
  try {
    const item = await libraryService.updateItem(req.params.id, req.body);
    res.json({ status: 'success', data: item });
  } catch (error) { next(error); }
}

export async function remove(req, res, next) {
  try {
    await libraryService.deleteItem(req.params.id);
    res.json({ status: 'success', message: 'Library item deleted successfully' });
  } catch (error) { next(error); }
}

export async function getCategories(req, res, next) {
  try {
    const categories = await libraryService.getCategories();
    res.json({ status: 'success', data: categories });
  } catch (error) { next(error); }
}
