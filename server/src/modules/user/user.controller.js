import { queryOne } from '../../config/database.js';
import * as userService from './user.service.js';
import { toCamelCase } from '../../utils/helpers.js';

export async function list(req, res, next) {
  try {
    const options = { ...req.pagination };

    if (req.query.search) options.search = req.query.search;

    if (req.query.role) {
      const roleRow = await queryOne('SELECT id FROM roles WHERE name = ?', [req.query.role]);
      if (roleRow) options.roleId = roleRow.id;
    } else if (req.query.roleId) {
      options.roleId = req.query.roleId;
    }

    const result = await userService.listUsers(options);
    result.data = toCamelCase(result.data);
    res.json({ status: 'success', ...result });
  } catch (error) {
    next(error);
  }
}

export async function getById(req, res, next) {
  try {
    const user = await userService.getUserById(req.params.id);
    res.json({ status: 'success', data: toCamelCase(user) });
  } catch (error) {
    next(error);
  }
}

export async function create(req, res, next) {
  try {
    const user = await userService.createUser(req.body);
    res.status(201).json({ status: 'success', data: toCamelCase(user) });
  } catch (error) {
    next(error);
  }
}

export async function update(req, res, next) {
  try {
    const user = await userService.updateUser(req.params.id, req.body);
    res.json({ status: 'success', data: toCamelCase(user) });
  } catch (error) {
    next(error);
  }
}

export async function remove(req, res, next) {
  try {
    await userService.deleteUser(req.params.id);
    res.json({ status: 'success', message: 'User deleted successfully' });
  } catch (error) {
    next(error);
  }
}

export async function getRoles(req, res, next) {
  try {
    const roles = await userService.getRoles();
    res.json({ status: 'success', data: toCamelCase(roles) });
  } catch (error) {
    next(error);
  }
}
