import mysql from 'mysql2/promise';
import env from './env.js';
import logger from './logger.js';

let pool;

export async function createPool() {
  pool = mysql.createPool({
    host: env.DB.HOST,
    port: env.DB.PORT,
    user: env.DB.USER,
    password: env.DB.PASSWORD,
    database: env.DB.NAME,
    waitForConnections: true,
    connectionLimit: 20,
    queueLimit: 0,
    enableKeepAlive: true,
    keepAliveInitialDelay: 0,
  });

  const connection = await pool.getConnection();
  connection.release();
  
  logger.info('Database pool created');
  return pool;
}

export function getPool() {
  if (!pool) {
    throw new Error('Database pool not initialized. Call createPool() first.');
  }
  return pool;
}

export async function query(sql, params) {
  const conn = getPool();
  const [results] = await conn.execute(sql, params);
  return results;
}

export async function queryOne(sql, params) {
  const rows = await query(sql, params);
  return rows[0] || null;
}

export async function transaction(callback) {
  const conn = getPool();
  const connection = await conn.getConnection();
  try {
    await connection.beginTransaction();
    const result = await callback(connection);
    await connection.commit();
    return result;
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
}

export default { createPool, getPool, query, queryOne, transaction };
