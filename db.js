const { Pool } = require('pg');
require('dotenv').config();

// Create the PostgreSQL pool
const pool = new Pool({
  connectionString: process.env.DATABASE_URL, // You will get this from Neon
  ssl: {
    rejectUnauthorized: false // Neon requires SSL
  }
});

// Wrapper to mimic MySQL's db.query() behavior so we don't have to change all routes
const db = {
  query: async (text, params) => {
    // Convert MySQL '?' placeholders to Postgres '$1, $2'
    let paramIndex = 1;
    const pgText = text.replace(/\?/g, () => `$${paramIndex++}`);

    // Append RETURNING id to INSERT statements to get the insertId
    let finalText = pgText;
    if (finalText.trim().toUpperCase().startsWith('INSERT')) {
      if (!finalText.toUpperCase().includes('RETURNING')) {
        finalText += ' RETURNING id';
      }
    }

    const result = await pool.query(finalText, params);
    
    // Mimic MySQL's [rows, fields] return format
    // If it's an INSERT, mimic { insertId: x }
    if (finalText.toUpperCase().includes('RETURNING id') && result.rows.length > 0) {
       return [{ insertId: result.rows[0].id }, result.fields];
    }
    
    return [result.rows, result.fields];
  }
};

module.exports = db;