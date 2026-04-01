const mysql = require("mysql");
require('dotenv').config();

const db = mysql.createConnection({
    host: process.env.DB_HOST || "localhost",
    user: process.env.DB_USER || "root",
    password: process.env.DB_PASSWORD || "Siva@123",
    database: process.env.DB_NAME || "ecommerce"
});

db.connect(err => {
    if (err) throw err;
    console.log("Connected to database.");
    
    const query = `
        ALTER TABLE users 
        ADD COLUMN reset_pin VARCHAR(6), 
        ADD COLUMN reset_expiry BIGINT
    `;
    
    db.query(query, (err) => {
        if (err && err.code !== 'ER_DUP_FIELDNAME') {
            console.error("Migration failed:", err);
        } else {
            console.log("Users table updated successfully with reset columns.");
        }
        db.end();
    });
});
