const { Pool } = require('pg');
require('dotenv').config();

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: { rejectUnauthorized: false } // Required for Neon
});

const db = {
  query: async (text, params) => {
    // Convert MySQL '?' placeholders to Postgres '$1, $2'
    let paramIndex = 1;
    const pgText = text.replace(/\?/g, () => `$${paramIndex++}`);

    let finalText = pgText;
    // Automatically add RETURNING id to INSERT statements to mimic MySQL's insertId
    if (finalText.trim().toUpperCase().startsWith('INSERT') && !finalText.toUpperCase().includes('RETURNING')) {
      finalText += ' RETURNING id';
    }

    const result = await pool.query(finalText, params);
    
    if (finalText.toUpperCase().includes('RETURNING id') && result.rows.length > 0) {
       return [{ insertId: result.rows[0].id }, result.fields];
    }
    return [result.rows, result.fields];
  }
};

module.exports = db;