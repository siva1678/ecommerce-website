const mysql = require("mysql");
require('dotenv').config();

const db = mysql.createConnection({
    host: process.env.DB_HOST || "localhost",
    user: process.env.DB_USER || "root",
    password: process.env.DB_PASSWORD || "Siva@123",
    database: process.env.DB_NAME || "ecommerce"
});

db.connect(async err => {
    if (err) throw err;
    console.log("Connected to database for cleanup.");

    try {
        // 1. Get all categories
        db.query("SELECT * FROM categories", (err, categories) => {
            if (err) throw err;

            const nameGroups = {};
            categories.forEach(cat => {
                const name = cat.name.trim().toLowerCase();
                if (!nameGroups[name]) nameGroups[name] = [];
                nameGroups[name].push(cat);
            });

            const duplicates = Object.values(nameGroups).filter(group => group.length > 1);

            if (duplicates.length === 0) {
                console.log("No duplicates found.");
                db.end();
                return;
            }

            console.log(`Found ${duplicates.length} duplicate category sets.`);

            let processed = 0;
            duplicates.forEach(group => {
                const keep = group[0];
                const others = group.slice(1);
                const otherIds = others.map(o => o.id);

                console.log(`Keeping "${keep.name}" (ID: ${keep.id}), removing IDs: ${otherIds.join(", ")}`);

                // 2. Update products to use the "keep" ID
                db.query("UPDATE products SET category_id = ? WHERE category_id IN (?)", [keep.id, otherIds], (err) => {
                    if (err) console.error("Error updating products:", err);

                    // 3. Remove duplicates
                    db.query("DELETE FROM categories WHERE id IN (?)", [otherIds], (err) => {
                        if (err) console.error("Error deleting categories:", err);
                        
                        processed++;
                        if (processed === duplicates.length) {
                            console.log("Cleanup complete!");
                            
                            // 4. Try to add unique constraint
                            db.query("ALTER TABLE categories ADD UNIQUE (name)", (err) => {
                                if (err) console.log("Unique constraint already exists or could not be added.");
                                else console.log("Added unique constraint to category names.");
                                db.end();
                            });
                        }
                    });
                });
            });
        });
    } catch (e) {
        console.error(e);
        db.end();
    }
});
