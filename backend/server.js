require('dotenv').config();
const express = require("express");
const mysql = require("mysql");
const cors = require("cors");
const multer = require("multer");
const jwt = require("jsonwebtoken");
const ExcelJS = require("exceljs");
const bcrypt = require("bcrypt");
const Razorpay = require("razorpay");
const crypto = require("crypto");
const nodemailer = require("nodemailer");

const app = express();

// 🛠️ MIDDLEWARE
app.use(cors());
app.use(express.json());

// 💾 DATABASE CONNECTION
const db = mysql.createConnection({
    host: process.env.DB_HOST || "localhost",
    user: process.env.DB_USER || "root",
    password: process.env.DB_PASSWORD || "Siva@123",
    database: process.env.DB_NAME || "ecommerce"
});

// CONNECT TO MYSQL
db.connect((err) => {
    if (err) {
        console.log("❌ Database Connection Failed:", err);
    } else {
        console.log("✅ MySQL Connected Successfully");
    }
});

// 📁 MULTER CONFIG (Storage for Product Images)
const storage = multer.memoryStorage();
const upload = multer({ storage: storage });

// 💳 RAZORPAY CONFIG
const razorpay = new Razorpay({
    key_id: process.env.RAZORPAY_KEY_ID || "rzp_test_YOUR_KEY_HERE",
    key_secret: process.env.RAZORPAY_KEY_SECRET || "YOUR_SECRET_HERE"
});

// 🔐 JWT MIDDLEWARE
const JWT_SECRET = process.env.JWT_SECRET || "fallback_unsafe_secret";

function verifyToken(req, res, next) {
    const token = req.headers["authorization"];
    if (!token) return res.status(401).send("Access Denied ❌");

    jwt.verify(token, JWT_SECRET, (err, decoded) => {
        if (err) return res.status(403).send("Invalid Token ❌");
        next();
    });
}

// 🚀 TEST ROUTE
app.get("/", (req, res) => {
    res.send("🚀 Server is running securely");
});

// ================= USER APIs =================

// SIGNUP
app.post("/signup", async (req, res) => {
    try {
        const { name, email, password } = req.body;
        
        if (!name || !email || !password) {
            return res.status(400).send("All fields are required");
        }

        db.query("SELECT * FROM users WHERE email=?", [email], async (err, result) => {
            if (err) return res.status(500).send("Database error");
            if (result.length > 0) return res.send("User already exists ❌");

            // Hash password
            const salt = await bcrypt.genSalt(10);
            const hashedPassword = await bcrypt.hash(password, salt);

            db.query(
                "INSERT INTO users (name, email, password) VALUES (?, ?, ?)",
                [name, email, hashedPassword],
                (err) => {
                    if (err) return res.status(500).send("Error creating user ❌");
                    res.send("Signup successful ✅");
                }
            );
        });
    } catch (error) {
        res.status(500).send("Server Error");
    }
});

// LOGIN
app.post("/login", (req, res) => {
    const { email, password } = req.body;
    
    if (!email || !password) {
        return res.status(400).json({ error: "Email and password required" });
    }

    db.query(
        "SELECT * FROM users WHERE email=?",
        [email],
        async (err, result) => {
            if (err) return res.status(500).json({});
            
            if (result.length > 0) {
                const user = result[0];
                
                // For backward compatibility: check if password is plain text
                // If the stored password isn't a bcrypt hash (length != 60), check plain text
                const isLegacy = user.password.length !== 60 && !user.password.startsWith('$2b$');
                
                let isMatch = false;
                if (isLegacy) {
                    isMatch = (password === user.password);
                    // Pro approach: We could auto-upgrade the password to hash here
                } else {
                    isMatch = await bcrypt.compare(password, user.password);
                }
                
                if (isMatch) {
                    // Don't send password back to client
                    const { password: pwd, ...safeUser } = user;
                    res.json(safeUser);
                } else {
                    res.json({});
                }
            } else {
                res.json({});
            }
        }
    );
});

// ================= PRODUCTS =================

// PUBLIC PRODUCTS
app.get("/products", (req, res) => {
    db.query("SELECT * FROM products ORDER BY id DESC", (err, result) => {
        if (err) return res.status(500).json([]);
        res.json(result);
    });
});

// CATEGORIES
app.get("/categories", (req, res) => {
    db.query("SELECT * FROM categories", (err, result) => {
        if(err) return res.status(500).json([]);
        res.json(result);
    });
});

// ADD PRODUCT (WITH IMAGE)
app.post("/add-product", verifyToken, upload.single("image"), (req, res) => {
    try {
        const { name, price, category_id, discount_percent } = req.body;
        if (!req.file || !name || !price) return res.status(400).send("Missing fields or image ❌");

        const image = req.file.buffer.toString("base64");

        db.query(
            "INSERT INTO products (name, price, image, category_id, discount_percent) VALUES (?, ?, ?, ?, ?)",
            [name, price, image, category_id, discount_percent || 0],
            (err) => {
                if (err) return res.status(500).send("DB Error ❌");
                res.send("Product Added ✅");
            }
        );
    } catch (error) {
        res.status(500).send("Server Error ❌");
    }
});

// UPDATE PRODUCT
app.post("/update-product/:id", verifyToken, (req, res) => {
    const { name, price, discount_percent } = req.body;
    db.query(
        "UPDATE products SET name=?, price=?, discount_percent=? WHERE id=?",
        [name, price, discount_percent || 0, req.params.id],
        (err) => {
            if(err) return res.status(500).send("Error");
            res.send("Updated ✅");
        }
    );
});

// DELETE PRODUCT
app.delete("/delete-product/:id", verifyToken, (req, res) => {
    db.query("DELETE FROM products WHERE id=?", [req.params.id], (err) => {
        if(err) return res.status(500).send("Error");
        res.send("Deleted ✅");
    });
});

// ================= ORDERS =================

app.post("/create-razorpay-order", async (req, res) => {
    try {
        const { amount } = req.body;
        // Check if using placeholder keys, and alert clearly
        if (!process.env.RAZORPAY_KEY_ID || process.env.RAZORPAY_KEY_ID === "rzp_test_YOUR_KEY_HERE") {
            return res.status(400).json({ error: "No Razorpay API Keys Provided in .env" });
        }
        
        const options = {
            amount: amount * 100, // amount in paise
            currency: "INR",
            receipt: "receipt_order_" + Date.now()
        };
        const order = await razorpay.orders.create(options);
        res.json({ ...order, key_id: process.env.RAZORPAY_KEY_ID });
    } catch (error) {
        console.error("Razorpay Error:", error);
        res.status(500).json({ error: "Failed to create Razorpay Order. Invalid Keys." });
    }
});

app.post("/place-order", (req, res) => {
    const { 
        email, cart, total, 
        razorpay_payment_id, razorpay_order_id, razorpay_signature,
        shipping_name, address, city, pincode, phone 
    } = req.body;
    
    if(!email || !cart || cart.length === 0) {
        return res.status(400).send("Invalid order data");
    }
    
    // Secure Signature Verification
    if (razorpay_payment_id && razorpay_signature && process.env.RAZORPAY_KEY_SECRET) {
        let hmac = crypto.createHmac('sha256', process.env.RAZORPAY_KEY_SECRET);
        hmac.update(razorpay_order_id + "|" + razorpay_payment_id);
        const generated_signature = hmac.digest('hex');
        if (generated_signature !== razorpay_signature) {
             return res.status(400).send("Payment signature verification failed");
        }
    }
    
    // Insert with new payment and shipping fields
    const sql = `
        INSERT INTO orders 
        (user_email, total, status, date, razorpay_order_id, razorpay_payment_id, shipping_name, address, city, pincode, phone) 
        VALUES (?, ?, 'Paid', NOW(), ?, ?, ?, ?, ?, ?, ?)
    `;
    const params = [
        email, total, 
        razorpay_order_id || null, razorpay_payment_id || null,
        shipping_name || null, address || null, city || null, pincode || null, phone || null
    ];

    db.query(sql, params, (err, result) => {
        if(err) {
            console.error("Order DB Error:", err);
            return res.status(500).send("Order DB insertion failed");
        }
        
        let orderId = result.insertId;
        cart.forEach(item => {
            db.query(
                "INSERT INTO order_items (order_id, product_name, price) VALUES (?, ?, ?)",
                [orderId, item.name, item.price]
            );
        });
        res.send("Order Placed ✅");
    });
});

// UPDATED USER ORDER HISTORY
app.get("/user/orders/:email", (req, res) => {
    const email = req.params.email;
    const sql = `
        SELECT o.id, o.total, o.status, o.date, o.address, o.city, o.pincode, o.shipping_name,
               oi.product_name, oi.price
        FROM orders o
        LEFT JOIN order_items oi ON o.id = oi.order_id
        WHERE o.user_email = ?
        ORDER BY o.id DESC
    `;

    db.query(sql, [email], (err, result) => {
        if (err) return res.status(500).json([]);

        let orders = {};
        result.forEach(row => {
            if (!orders[row.id]) {
                orders[row.id] = {
                    id: row.id,
                    total: row.total,
                    status: row.status || "Placed",
                    date: row.date,
                    address: row.address,
                    city: row.city,
                    pincode: row.pincode,
                    shipping_name: row.shipping_name,
                    items: []
                };
            }
            if (row.product_name) {
                orders[row.id].items.push({
                    name: row.product_name,
                    price: row.price
                });
            }
        });
        res.json(Object.values(orders));
    });
});

// ================= ADMIN =================

app.post("/admin/login", (req, res) => {
    const { username, password } = req.body;
    
    // In a real app, admin passwords should also be hashed
    db.query(
        "SELECT * FROM admin WHERE username=? AND password=?",
        [username, password],
        (err, result) => {
            if(err) return res.status(500).json({});
            
            if (result.length > 0) {
                const token = jwt.sign(
                    { id: result[0].id, role: 'admin' }, 
                    JWT_SECRET, 
                    { expiresIn: "8h" }
                );
                res.json({ token });
            } else {
                res.json({});
            }
        }
    );
});

app.get("/admin/products", verifyToken, (req, res) => {
    const sql = `SELECT p.*, c.name AS category_name FROM products p LEFT JOIN categories c ON p.category_id = c.id ORDER BY p.id DESC`;
    db.query(sql, (err, result) => res.json(result));
});

app.get("/admin/orders", verifyToken, (req, res) => {
    db.query("SELECT * FROM orders ORDER BY id DESC", (err, result) => res.json(result));
});

app.put("/update-order/:id", verifyToken, (req, res) => {
    const { status } = req.body;
    db.query("UPDATE orders SET status=? WHERE id=?", [status, req.params.id], (err) => {
        if(err) return res.status(500).send("Error");
        res.send("Order Updated ✅");
    });
});

app.put("/cancel-order/:id", (req, res) => {
    db.query(
        "UPDATE orders SET status='Cancelled' WHERE id=?",
        [req.params.id],
        (err) => {
            if(err) return res.status(500).send("Error");
            res.send("Order Cancelled ❌");
        }
    );
});

// ================= EXPORT & ANALYTICS =================

app.get("/export-products", verifyToken, async (req, res) => {
    db.query("SELECT * FROM products", async (err, data) => {
        if(err) return res.status(500).send("Export failed");
        
        try {
            const workbook = new ExcelJS.Workbook();
            const sheet = workbook.addWorksheet("Inventory");
            
            sheet.columns = [
                { header: "ID", key: "id", width: 10 },
                { header: "Name", key: "name", width: 30 },
                { header: "Price (₹)", key: "price", width: 15 },
                { header: "Category ID", key: "category_id", width: 15 }
            ];
            
            // Add style to header
            sheet.getRow(1).font = { bold: true };
            
            data.forEach(p => sheet.addRow(p));
            
            res.setHeader("Content-Type", "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet");
            res.setHeader("Content-Disposition", "attachment; filename=MyShop_Inventory.xlsx");
            
            await workbook.xlsx.write(res);
            res.end();
        } catch(e) {
            res.status(500).send("File generation error");
        }
    });
});

app.get("/admin/analytics", verifyToken, (req, res) => {
    const sql = `SELECT MONTH(date) as month, SUM(total) as revenue FROM orders WHERE status != 'Cancelled' GROUP BY MONTH(date) ORDER BY month ASC`;
    db.query(sql, (err, result) => {
        if(err) return res.status(500).json([]);
        res.json(result);
    });
});

// 🚀 START SERVER
const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
    console.log(`🚀 Secure Server running on http://localhost:${PORT}`);
});

// UPDATE PROFILE
app.post('/update-profile', (req, res) => {
    const { oldEmail, newName, newEmail } = req.body;
    
    if (!oldEmail || !newName || !newEmail) {
        return res.status(400).json({ error: 'All fields are required' });
    }

    // 1. Update user table
    db.query(
        'UPDATE users SET name = ?, email = ? WHERE email = ?',
        [newName, newEmail, oldEmail],
        (err, result) => {
            if (err) {
                if (err.code === 'ER_DUP_ENTRY') return res.status(400).json({ error: 'Email already taken' });
                return res.status(500).json({ error: 'Database update failed' });
            }
            
            if (result.affectedRows === 0) return res.status(404).json({ error: 'User not found' });

            // 2. Update orders to preserve history if email changed
            if (oldEmail !== newEmail) {
                db.query('UPDATE orders SET user_email = ? WHERE user_email = ?', [newEmail, oldEmail]);
            }

            res.json({ name: newName, email: newEmail });
        }
    );
});

// PASSWORD RESET LOGIC

// 1. CHECK EMAIL EXISTENCE
app.post("/forgot-password", (req, res) => {
    const { email } = req.body;
    console.log("Forgot Password Attempt for email:", email);
    
    db.query("SELECT * FROM users WHERE email = ?", [email], (err, result) => {
        if (err) {
            console.error("DB Error in /forgot-password:", err);
            return res.status(500).json({ error: "Database error" });
        }
        if (result.length === 0) {
            console.log("Email not found in DB.");
            return res.status(404).json({ error: "Email not found" });
        }
        console.log("Email verified! Account exists.");
        res.json({ message: "Email verified. You can now reset your password." });
    });
});

// 2. DIRECT RESET PASSWORD
app.post("/reset-password", async (req, res) => {
    const { email, newPassword } = req.body;
    console.log("Reset Password Attempt for email:", email);

    try {
        // Hash new password
        const hashedPassword = await bcrypt.hash(newPassword, 10);

        db.query(
            "UPDATE users SET password = ? WHERE email = ?",
            [hashedPassword, email],
            (err) => {
                if (err) {
                    console.error("DB Error in /reset-password:", err);
                    return res.status(500).json({ error: "Reset failed" });
                }
                console.log("Password updated successfully for:", email);
                res.json({ message: "Password reset successful ✅" });
            }
        );
    } catch (e) {
        console.error("Bcrypt Error:", e);
        res.status(500).json({ error: "Server error" });
    }
});

