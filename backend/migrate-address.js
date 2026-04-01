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
        ALTER TABLE orders 
        ADD COLUMN address TEXT, 
        ADD COLUMN city VARCHAR(100), 
        ADD COLUMN pincode VARCHAR(20), 
        ADD COLUMN phone VARCHAR(20)
    `;
    
    db.query(query, (err) => {
        if (err && err.code !== 'ER_DUP_FIELDNAME') {
            console.error("Migration failed:", err);
        } else {
            console.log("Orders table updated successfully with address columns.");
        }
        db.end();
    });
});
