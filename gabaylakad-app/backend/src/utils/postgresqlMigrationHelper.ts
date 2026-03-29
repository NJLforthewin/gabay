/**
 * PostgreSQL Migration Helper
 * 
 * Utility functions to convert MySQL query syntax to PostgreSQL syntax.
 * This helper facilitates migration from mysql2 to pg library.
 * 
 * @example
 * // Converting parameterized queries
 * const mysql = "SELECT * FROM users WHERE id = ? AND status = ?";
 * const result = convertQuery(mysql, [1, 'active']);
 * // Returns: { sql: "SELECT * FROM users WHERE id = $1 AND status = $2", params: [1, 'active'] }
 * 
 * @example
 * // Converting INSERT...SET pattern
 * const result = convertInsertSetQuery('users', { name: 'John', active: 1 });
 * // Returns: { sql: "INSERT INTO users (name, active) VALUES ($1, $2) RETURNING *", params: ['John', true] }
 */

/**
 * Converts MySQL parameterized query to PostgreSQL format
 * Replaces `?` placeholders with PostgreSQL-style `$1, $2, $3...` format
 * 
 * @param mysql_sql - SQL query with ? placeholders (MySQL syntax)
 * @param params - Array of parameters to bind
 * @returns Object with converted SQL and cleaned parameters
 * 
 * @example
 * convertQuery("SELECT * FROM users WHERE id = ? AND deleted_at IS NULL", [123])
 * // Returns: { sql: "SELECT * FROM users WHERE id = $1 AND deleted_at IS NULL", params: [123] }
 * 
 * @example
 * convertQuery("INSERT INTO logs (message, level) VALUES (?, ?)", ["Error occurred", "ERROR"])
 * // Returns: { sql: "INSERT INTO logs (message, level) VALUES ($1, $2)", params: ["Error occurred", "ERROR"] }
 */
export function convertQuery(
  mysql_sql: string,
  params: any[] = []
): { sql: string; params: any[] } {
  let paramIndex = 1;
  
  // Replace each ? placeholder with $1, $2, $3, etc.
  const sql = mysql_sql.replace(/\?/g, () => `$${paramIndex++}`);

  // Clean boolean values in params (convert 1/0 to true/false)
  const cleanedParams = params.map((param) => cleanBooleanValue(param));

  return { sql, params: cleanedParams };
}

/**
 * Converts MySQL INSERT...SET pattern to standard INSERT with explicit columns
 * 
 * MySQL:      INSERT INTO users SET id = ?, name = ?, email = ?
 * PostgreSQL: INSERT INTO users (id, name, email) VALUES ($1, $2, $3) RETURNING *
 * 
 * This function helps with the common pattern where MySQL uses SET for INSERT operations
 * and includes RETURNING clause for PostgreSQL to return inserted row(s)
 * 
 * @param table - Table name to insert into
 * @param data - Object containing column names and values
 * @param returnColumns - Specific columns to return (default: '*' for all)
 * @returns Object with SQL and parameters array
 * 
 * @example
 * // Simple insert
 * convertInsertSetQuery('users', { name: 'John Doe', email: 'john@example.com' })
 * // Returns: {
 * //   sql: "INSERT INTO users (name, email) VALUES ($1, $2) RETURNING *",
 * //   params: ['John Doe', 'john@example.com']
 * // }
 * 
 * @example
 * // With boolean conversion
 * convertInsertSetQuery('devices', { name: 'Device1', active: 1, is_online: 0 })
 * // Returns: {
 * //   sql: "INSERT INTO devices (name, active, is_online) VALUES ($1, $2, $3) RETURNING *",
 * //   params: ['Device1', true, false]
 * // }
 * 
 * @example
 * // Return specific columns
 * convertInsertSetQuery('alerts', { message: 'Low battery', level: 'WARNING' }, 'id, created_at')
 * // Returns: {
 * //   sql: "INSERT INTO alerts (message, level) VALUES ($1, $2) RETURNING id, created_at",
 * //   params: ['Low battery', 'WARNING']
 * // }
 */
export function convertInsertSetQuery(
  table: string,
  data: Record<string, any>,
  returnColumns: string = "*"
): { sql: string; params: any[] } {
  const columns = Object.keys(data);
  const values = Object.values(data);

  if (columns.length === 0) {
    throw new Error("convertInsertSetQuery: data object cannot be empty");
  }

  // Build column list: (col1, col2, col3)
  const columnList = columns.join(", ");

  // Build value placeholders: ($1, $2, $3)
  const placeholders = columns
    .map((_, index) => `$${index + 1}`)
    .join(", ");

  // Clean boolean values
  const cleanedParams = values.map((value) => cleanBooleanValue(value));

  // Build final SQL with RETURNING clause
  const sql = `INSERT INTO ${table} (${columnList}) VALUES (${placeholders}) RETURNING ${returnColumns}`;

  return { sql, params: cleanedParams };
}

/**
 * Converts MySQL boolean representation (1/0) to JavaScript boolean (true/false)
 * 
 * MySQL stores booleans as TINYINT(1):
 * - 1 represents true
 * - 0 represents false
 * 
 * PostgreSQL has native BOOLEAN type, so we need to convert these values.
 * This function also handles:
 * - String representations ('true', '1', 'false', '0')
 * - Already-boolean values (pass through unchanged)
 * - null/undefined (pass through unchanged)
 * - Other types (pass through unchanged)
 * 
 * @param value - Any value that might be a boolean representation
 * @returns Boolean value or original value if not a boolean-like type
 * 
 * @example
 * cleanBooleanValue(1)          // returns: true
 * cleanBooleanValue(0)          // returns: false
 * cleanBooleanValue('true')     // returns: true
 * cleanBooleanValue('false')    // returns: false
 * cleanBooleanValue('1')        // returns: true
 * cleanBooleanValue('0')        // returns: false
 * cleanBooleanValue(true)       // returns: true (unchanged)
 * cleanBooleanValue(false)      // returns: false (unchanged)
 * cleanBooleanValue(null)       // returns: null (unchanged)
 * cleanBooleanValue('active')   // returns: 'active' (unchanged)
 * cleanBooleanValue(42)         // returns: 42 (unchanged)
 */
export function cleanBooleanValue(value: any): any {
  // Handle null/undefined
  if (value === null || value === undefined) {
    return value;
  }

  // Already a boolean
  if (typeof value === "boolean") {
    return value;
  }

  // Handle numeric 1/0
  if (typeof value === "number") {
    if (value === 1) return true;
    if (value === 0) return false;
    return value; // Returns other numbers unchanged
  }

  // Handle string representations
  if (typeof value === "string") {
    const lower = value.toLowerCase().trim();
    if (lower === "true" || lower === "1" || lower === "yes") {
      return true;
    }
    if (lower === "false" || lower === "0" || lower === "no") {
      return false;
    }
    return value; // Returns other strings unchanged
  }

  // Return other types unchanged
  return value;
}

/**
 * Updates INSERT query to use RETURNING clause
 * Helper for converting MySQL .insertId to PostgreSQL RETURNING
 * 
 * @param sql - Insert SQL statement (with or without RETURNING)
 * @param returnId - Whether to return id (default: true)
 * @returns SQL with appropriate RETURNING clause
 * 
 * @example
 * updateInsertWithReturning("INSERT INTO users (name) VALUES ($1)")
 * // Returns: "INSERT INTO users (name) VALUES ($1) RETURNING id"
 * 
 * @example
 * updateInsertWithReturning("INSERT INTO logs (msg) VALUES ($1)", true)
 * // Returns: "INSERT INTO logs (msg) VALUES ($1) RETURNING id"
 */
export function updateInsertWithReturning(
  sql: string,
  returnId: boolean = true
): string {
  // Remove existing RETURNING clause if present
  const cleanSql = sql.replace(/\s+RETURNING\s+.*/i, "");

  if (returnId) {
    return `${cleanSql} RETURNING id`;
  }

  return cleanSql;
}

/**
 * Batch converts multiple MySQL queries at once
 * Useful for processing migration batches
 * 
 * @param queries - Array of { sql, params } objects in MySQL format
 * @returns Array of { sql, params } objects in PostgreSQL format
 * 
 * @example
 * const queries = [
 *   { sql: "SELECT * FROM users WHERE id = ?", params: [1] },
 *   { sql: "SELECT * FROM devices WHERE active = ?", params: [1] }
 * ];
 * const converted = batchConvertQueries(queries);
 */
export function batchConvertQueries(
  queries: Array<{ sql: string; params: any[] }>
): Array<{ sql: string; params: any[] }> {
  return queries.map((query) => convertQuery(query.sql, query.params));
}

/**
 * Real-world examples from the gabaylakad-app codebase
 * These show common patterns that need conversion
 * 
 * @example
 * // From deviceController.ts - Get device by serial
 * // BEFORE (MySQL):
 * const [rows] = await pool.query(
 *   "SELECT * FROM devices WHERE serial_number = ? LIMIT 1",
 *   [serialNumber]
 * );
 * 
 * // AFTER (PostgreSQL):
 * import { convertQuery } from './utils/postgresqlMigrationHelper';
 * const { sql, params } = convertQuery(
 *   "SELECT * FROM devices WHERE serial_number = ? LIMIT 1",
 *   [serialNumber]
 * );
 * const rows = await query(sql, params);
 * 
 * @example
 * // From authController.ts - Create user record
 * // BEFORE (MySQL):
 * const [result] = await pool.query(
 *   "INSERT INTO users SET ?",
 *   [{ username: 'john', email: 'john@example.com', is_admin: 1 }]
 * );
 * const userId = result.insertId;
 * 
 * // AFTER (PostgreSQL):
 * import { convertInsertSetQuery } from './utils/postgresqlMigrationHelper';
 * const { sql, params } = convertInsertSetQuery('users', {
 *   username: 'john',
 *   email: 'john@example.com',
 *   is_admin: 1
 * });
 * const [result] = await query(sql, params);
 * const userId = result[0].id;
 * 
 * @example
 * // From deviceController.ts - Update device status
 * // BEFORE (MySQL):
 * await pool.query(
 *   "UPDATE devices SET status = ?, last_seen = ? WHERE id = ?",
 *   ['online', new Date(), deviceId]
 * );
 * 
 * // AFTER (PostgreSQL):
 * import { convertQuery } from './utils/postgresqlMigrationHelper';
 * const { sql, params } = convertQuery(
 *   "UPDATE devices SET status = ?, last_seen = ? WHERE id = ?",
 *   ['online', new Date(), deviceId]
 * );
 * await query(sql, params);
 * 
 * @example
 * // From sensorController.ts - Handle boolean values
 * // BEFORE (MySQL):
 * const [rows] = await pool.query(
 *   "SELECT * FROM sensors WHERE is_active = ?",
 *   [1] // MySQL boolean as 1
 * );
 * 
 * // AFTER (PostgreSQL):
 * import { convertQuery } from './utils/postgresqlMigrationHelper';
 * const { sql, params } = convertQuery(
 *   "SELECT * FROM sensors WHERE is_active = ?",
 *   [1]
 * );
 * // params automatically converted to [true]
 * const rows = await query(sql, params);
 */

export default {
  convertQuery,
  convertInsertSetQuery,
  cleanBooleanValue,
  updateInsertWithReturning,
  batchConvertQueries,
};
