const mysql = require("mysql");
const db = mysql.createConnection({
    host: "localhost",
    user: "root",
    password: "Siva@123",
    database: "ecommerce"
});

db.connect(err => {
    if (err) throw err;
    db.query("ALTER TABLE orders ADD COLUMN razorpay_order_id VARCHAR(100), ADD COLUMN razorpay_payment_id VARCHAR(100)", (err) => {
        if(err && err.code !== 'ER_DUP_FIELDNAME') console.log("Error:", err);
        else console.log("Table 'orders' updated with razorpay columns successfully.");
        db.end();
    });
});
