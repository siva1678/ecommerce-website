// --- GLOBAL STATE ---
let allProducts = [];
let cart = JSON.parse(localStorage.getItem("cart")) || [];

// --- UTILITIES ---
function showToast(message, type = "info") {
    let container = document.getElementById("toast-container");
    if (!container) return alert(message);

    let toast = document.createElement("div");
    toast.className = `toast ${type}`;

    let icon = "fa-circle-info";
    if (type === "success") icon = "fa-circle-check";
    if (type === "error") icon = "fa-circle-xmark";

    toast.innerHTML = `<i class="fa-solid ${icon}"></i> <span>${message}</span>`;
    container.appendChild(toast);

    setTimeout(() => {
        toast.classList.add("fade-out");
        setTimeout(() => toast.remove(), 300);
    }, 3000);
}

// --- INITIALIZATION ---
document.addEventListener("DOMContentLoaded", function () {
    const path = window.location.pathname;

    checkLogin();
    updateCartCount();

    if (path.includes("index.html") || path === "/" || path.endsWith("USER/")) {
        loadProducts();
        loadCategories();
    }
    if (path.includes("cart.html")) {
        loadCart();
    }
    if (path.includes("profile.html")) {
        loadProfile();
    }
    if (path.includes("orders.html")) {
        loadUserOrders();
    }
});

// --- AUTHENTICATION ---
function checkLogin() {
    let user = JSON.parse(localStorage.getItem("user"));

    let loginLink = document.getElementById("loginLink");
    let signupLink = document.getElementById("signupLink");
    let profileLink = document.getElementById("profileLink");
    let logoutBtn = document.getElementById("logoutBtn");
    let userDisplay = document.getElementById("userName");

    if (user) {
        if (userDisplay) userDisplay.innerText = user.name;
        if (profileLink) profileLink.style.display = "flex";
        if (logoutBtn) logoutBtn.style.display = "flex";
        if (loginLink) loginLink.style.display = "none";
        if (signupLink) signupLink.style.display = "none";
    }
}

function handleLogin(e) {
    e.preventDefault();
    let email = document.getElementById("email").value;
    let password = document.getElementById("password").value;

    let btn = e.target.querySelector('button');
    let originalText = btn.innerHTML;
    btn.innerHTML = `<i class="fa-solid fa-spinner fa-spin"></i> Loading...`;
    btn.disabled = true;

    fetch("http://localhost:3000/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password })
    })
        .then(res => res.json())
        .then(data => {
            btn.innerHTML = originalText;
            btn.disabled = false;

            if (data.email) {
                localStorage.setItem("user", JSON.stringify(data));
                showToast("Welcome back!", "success");
                setTimeout(() => window.location.href = "/USER/index.html", 800);
            } else {
                showToast("Invalid Credentials", "error");
            }
        })
        .catch(err => {
            btn.innerHTML = originalText;
            btn.disabled = false;
            showToast("Server Error. Please try again.", "error");
        });
}

function handleSignup(e) {
    e.preventDefault();
    let name = document.getElementById("name").value;
    let email = document.getElementById("email").value;
    let password = document.getElementById("password").value;

    let btn = e.target.querySelector('button');
    let originalText = btn.innerHTML;
    btn.innerHTML = `<i class="fa-solid fa-spinner fa-spin"></i> Creating...`;
    btn.disabled = true;

    fetch("http://localhost:3000/signup", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, email, password })
    })
        .then(res => res.text())
        .then(data => {
            btn.innerHTML = originalText;
            btn.disabled = false;

            if (data.includes("successful")) {
                showToast("Account created successfully!", "success");
                setTimeout(() => window.location.href = "/USER/login.html", 1000);
            } else {
                showToast(data, "error");
            }
        });
}

function logout() {
    localStorage.removeItem("user");
    window.location.href = "/USER/index.html";
}

// --- PRODUCTS ---
function loadProducts() {
    let list = document.getElementById("product-list");
    if (!list) return;

    fetch("http://localhost:3000/products")
        .then(res => res.json())
        .then(data => {
            allProducts = data;
            displayProducts(data);
        })
        .catch(err => {
            list.innerHTML = `<div class="empty-state"><i class="fa-solid fa-triangle-exclamation"></i><h3>Connection Error</h3><p>Could not load products. Backend might be offline.</p></div>`;
        });
}

function displayProducts(products) {
    let list = document.getElementById("product-list");
    if (!list) return;
    list.innerHTML = "";

    if (products.length === 0) {
        list.innerHTML = `<div class="empty-state"><i class="fa-solid fa-box-open"></i><h3>No Products Found</h3><p>Try different search terms or categories.</p></div>`;
        return;
    }

    products.forEach((p, index) => {
        let imgSrc = p.image ? `data:image/jpeg;base64,${p.image}` : 'https://placehold.co/400x400/1e1e2e/6366f1?text=No+Image';
        let badgeHtml = index % 3 === 0 ? `<div style="position:absolute; top:1rem; right:1rem; background:var(--clr-accent); color:#000; padding:0.2rem 0.8rem; border-radius:var(--radius-full); font-size:0.75rem; font-weight:800; z-index:10; box-shadow:var(--shadow-md);">FEATURED</div>` : '';

        list.innerHTML += `
        <div class="product-card" style="animation: slideInUp ${0.3 + (index * 0.05)}s ease forwards; opacity: 0; transform: translateY(20px);">
            ${badgeHtml}
            <div class="product-img-wrapper">
                <img src="${imgSrc}" class="product-img" onerror="this.src='https://placehold.co/400x400/1e1e2e/6366f1?text=Error'">
            </div>
            <div class="product-cat">Premium Collection</div>
            <h3 class="product-name">${p.name}</h3>
            <div class="product-footer">
                <div class="product-price">₹${p.price.toLocaleString()}</div>
                <button class="add-btn" id="add-btn-${p.id}" onclick="handleAddToCart(event, ${p.id}, '${p.name.replace(/'/g, "\\'")}', ${p.price}, '${imgSrc}')">
                    <i class="fa-solid fa-cart-plus"></i>
                </button>
            </div>
        </div>`;
    });
}

function handleAddToCart(e, id, name, price, img) {
    let btn = e.currentTarget;
    let icon = btn.querySelector('i');

    // Animation
    btn.style.transform = 'scale(0.9)';
    btn.style.background = 'var(--success)';
    icon.className = 'fa-solid fa-check';

    setTimeout(() => {
        btn.style.transform = '';
        btn.style.background = '';
        icon.className = 'fa-solid fa-cart-plus';
    }, 800);

    addToCart(id, name, price, img);
}

function searchProducts() {
    let keyword = document.getElementById("search").value.toLowerCase();
    let filtered = allProducts.filter(p => p.name.toLowerCase().includes(keyword));
    displayProducts(filtered);

    // Reset category selection
    let catContainer = document.getElementById("category-list");
    if (catContainer) {
        catContainer.querySelectorAll(".category-card").forEach(c => c.classList.remove("active"));
        if (keyword === "") {
            catContainer.firstElementChild.classList.add("active");
        }
    }
}

// --- CATEGORIES ---
function loadCategories() {
    fetch("http://localhost:3000/categories")
        .then(res => res.json())
        .then(data => {
            let container = document.getElementById("category-list");
            if (!container) return;

            container.innerHTML = `<div class="category-card active" onclick="showAllProducts(this)"><i class="fa-solid fa-border-all cat-icon"></i><p>View All</p></div>`;

            data.forEach(cat => {
                container.innerHTML += `
                <div class="category-card" onclick="selectCategory(this, ${cat.id})">
                    <i class="fa-solid ${getCategoryIconClass(cat.name)} cat-icon"></i>
                    <p>${cat.name}</p>
                </div>`;
            });
        });
}

function getCategoryIconClass(name) {
    name = name.toLowerCase();
    if (name.includes("mobile")) return "fa-mobile-screen-button";
    if (name.includes("laptop")) return "fa-laptop";
    if (name.includes("cloth")) return "fa-shirt";
    if (name.includes("shoe")) return "fa-shoe-prints";
    if (name.includes("watch")) return "fa-stopwatch";
    if (name.includes("book")) return "fa-book";
    return "fa-tag";
}

function selectCategory(element, categoryId) {
    document.querySelectorAll(".category-card").forEach(c => c.classList.remove("active"));
    element.classList.add("active");
    let filtered = allProducts.filter(p => p.category_id == categoryId);
    displayProducts(filtered);
}

function showAllProducts(element) {
    document.querySelectorAll(".category-card").forEach(c => c.classList.remove("active"));
    element.classList.add("active");
    displayProducts(allProducts);
}

// --- CART ---
function addToCart(id, name, price, imageSrcBase64) {
    // Check if item already exists
    let existingItem = cart.find(item => item.name === name);

    if (existingItem) {
        existingItem.qty = (existingItem.qty || 1) + 1;
    } else {
        cart.push({ id, name, price, qty: 1, image: imageSrcBase64 });
    }

    localStorage.setItem("cart", JSON.stringify(cart));
    updateCartCount();
    showToast(`${name} added to cart`, "success");
}

function updateCartCount() {
    let countEl = document.getElementById("cart-count");
    if (countEl) {
        // sum quantities
        let totalItems = cart.reduce((sum, item) => sum + (item.qty || 1), 0);
        countEl.innerText = totalItems;

        // Pulse animation
        countEl.style.transform = "scale(1.3)";
        setTimeout(() => countEl.style.transform = "scale(1)", 200);
    }
}

function loadCart() {
    let container = document.getElementById("cart-items");
    let summaryPanel = document.getElementById("cart-summary-panel");
    if (!container) return;

    if (cart.length === 0) {
        container.innerHTML = `
        <div class="empty-state" style="border:none; padding: 4rem 2rem;">
            <div style="background: rgba(99,102,241,0.1); width: 100px; height: 100px; border-radius: 50%; display: flex; align-items: center; justify-content: center; margin: 0 auto 1.5rem;">
                <i class="fa-solid fa-cart-arrow-down" style="font-size: 3rem; color: var(--clr-primary-light);"></i>
            </div>
            <h3>Your cart is empty</h3>
            <p style="margin-bottom: 2rem;">Looks like you haven't added anything to your cart yet.</p>
            <a href="index.html" class="btn btn-primary" style="padding: 1rem 2rem; font-size: 1.1rem;">Explore Products</a>
        </div>`;
        if (summaryPanel) summaryPanel.style.display = "none";
        return;
    }

    if (summaryPanel) summaryPanel.style.display = "block";

    let total = 0;
    container.innerHTML = "";

    cart.forEach((item, index) => {
        let itemQty = item.qty || 1;
        let itemTotal = item.price * itemQty;
        total += itemTotal;

        // Handle images
        let imgSrc = item.image ? item.image : 'https://placehold.co/100x100/1e1e2e/6366f1?text=img';

        container.innerHTML += `
        <div class="cart-item" style="animation: slideInUp 0.3s ease forwards;">
            <div class="cart-item-img">
                <img src="${imgSrc}" onerror="this.src='https://placehold.co/100x100/1e1e2e/6366f1?text=Err'">
            </div>
            <div class="cart-item-info">
                <h4 style="font-size: 1.2rem; margin-bottom: 0.5rem;">${item.name}</h4>
                <div class="cart-item-price" style="font-size: 0.95rem; opacity: 0.9;">₹${item.price.toLocaleString()} each</div>
            </div>
            
            <div class="qty-control" style="background: transparent; border-color: rgba(255,255,255,0.2);">
                <button class="qty-btn" onclick="updateQty(${index}, -1)"><i class="fa-solid fa-minus"></i></button>
                <span style="font-weight: 600; width: 20px; text-align: center;">${itemQty}</span>
                <button class="qty-btn" onclick="updateQty(${index}, 1)"><i class="fa-solid fa-plus"></i></button>
            </div>
            
            <div style="text-align:right">
                <div style="font-weight:800; font-size:1.3rem; margin-bottom:0.5rem; color: var(--text-main);">₹${itemTotal.toLocaleString()}</div>
                <button class="cart-item-remove" onclick="removeItem(${index})" title="Remove Item"><i class="fa-solid fa-trash-can"></i></button>
            </div>
        </div>`;
    });

    // Shipping Progress gamification
    let progressHtml = '';
    let threshold = 50000;
    if (total < threshold) {
        let percentage = (total / threshold) * 100;
        progressHtml = `
            <div style="margin-bottom: 2rem; padding: 1.5rem; background: rgba(59, 130, 246, 0.1); border-radius: var(--radius-md); border: 1px dashed rgba(59, 130, 246, 0.3);">
                <div style="display: flex; justify-content: space-between; margin-bottom: 0.5rem; font-size: 0.9rem; font-weight: 600;">
                    <span>Add ₹${(threshold - total).toLocaleString()} more for FREE shipping</span>
                    <i class="fa-solid fa-truck"></i>
                </div>
                <div style="width: 100%; height: 8px; background: rgba(255,255,255,0.1); border-radius: 4px; overflow: hidden;">
                    <div style="width: ${percentage}%; height: 100%; background: #3b82f6; transition: width 0.5s ease;"></div>
                </div>
            </div>
        `;
    } else {
        progressHtml = `
            <div style="margin-bottom: 2rem; padding: 1rem; background: var(--success-bg); color: var(--success); border-radius: var(--radius-md); border: 1px solid rgba(16, 185, 129, 0.3); font-weight: 600; display: flex; align-items: center; gap: 0.8rem;">
                <i class="fa-solid fa-truck-fast" style="font-size: 1.5rem;"></i> You have unlocked FREE shipping!
            </div>
        `;
    }

    container.innerHTML = progressHtml + container.innerHTML;

    document.getElementById("summary-subtotal").innerText = `₹${total.toLocaleString()}`;
    document.getElementById("total").innerText = `₹${total.toLocaleString()}`;
}

function updateQty(index, change) {
    let item = cart[index];
    item.qty = (item.qty || 1) + change;

    if (item.qty <= 0) {
        removeItem(index);
    } else {
        localStorage.setItem("cart", JSON.stringify(cart));
        loadCart();
        updateCartCount();
    }
}

function removeItem(index) {
    let item = cart[index];
    cart.splice(index, 1);
    localStorage.setItem("cart", JSON.stringify(cart));
    loadCart();
    updateCartCount();
    showToast(`Removed from cart`, "info");
}

function checkout() {
    let user = JSON.parse(localStorage.getItem("user"));
    if (!user) {
        showToast("Please log in to checkout", "error");
        setTimeout(() => window.location.href = "/USER/login.html", 1500);
        return;
    }

    if (cart.length === 0) return showToast("Cart is empty!", "error");

    let total = cart.reduce((sum, item) => sum + (item.price * (item.qty || 1)), 0);

    // Send formatted cart (expanding items by qty for backend compatibility if it relies on length)
    // Actually backend expects array of items. We'll send it as is, backend just takes name/price.
    let flattenedCart = [];
    cart.forEach(c => {
        let q = c.qty || 1;
        for (let i = 0; i < q; i++) flattenedCart.push(c);
    });

    fetch("http://localhost:3000/place-order", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: user.email, cart: flattenedCart, total: total })
    })
        .then(res => res.text())
        .then(data => {
            if (data.includes("✅") || data.toLowerCase().includes("placed")) {
                showToast("Order placed successfully! 🎉", "success");
                localStorage.removeItem("cart");
                cart = [];
                setTimeout(() => window.location.href = "/USER/orders.html", 1500);
            } else {
                showToast("Failed to place order.", "error");
            }
        })
        .catch(err => showToast("Server error during checkout", "error"));
}

// --- ORDERS ---
function loadUserOrders() {
    let user = JSON.parse(localStorage.getItem("user"));
    let list = document.getElementById("orders-list");
    if (!list || !user) return;

    fetch(`http://localhost:3000/user/orders/${user.email}`)
        .then(res => res.json())
        .then(data => {
            list.innerHTML = "";

            if (data.length === 0) {
                list.innerHTML = `<div class="empty-state"><i class="fa-solid fa-box-open"></i><h3>No Orders Yet</h3><p>You haven't placed any orders.</p></div>`;
                return;
            }

            data.forEach((order, index) => {
                // Setup Timeline stages
                let statusRaw = (order.status || "Placed").toLowerCase();
                let isPlaced = true;
                let isPending = statusRaw === "pending" || statusRaw === "shipped" || statusRaw === "delivered";
                let isShipped = statusRaw === "shipped" || statusRaw === "delivered";
                let isDelivered = statusRaw === "delivered";
                let isCancelled = statusRaw === "cancelled";

                // Build items preview
                let itemsPreview = order.items.slice(0, 3).map(item => `
                <div class="order-item-mini">
                    <div class="item-mini-left">
                        <img src="https://placehold.co/100x100/1e1e2e/6366f1?text=${item.name.charAt(0)}">
                        <div>
                            <div style="font-weight:600; font-size:0.95rem;">${item.name}</div>
                            <div style="color:var(--clr-primary-light); font-size:0.85rem;">₹${item.price.toLocaleString()}</div>
                        </div>
                    </div>
                </div>
            `).join("");

                if (order.items.length > 3) {
                    itemsPreview += `<div style="text-align:center; padding:1rem 0; color:var(--text-muted); font-size:0.85rem;">+ ${order.items.length - 3} more items</div>`;
                }

                let timelineHTML = ``;
                if (isCancelled) {
                    timelineHTML = `<div style="padding: 1rem; background: var(--error-bg); color: var(--error); border-radius: var(--radius-md); text-align: center; font-weight: 600; margin: 2rem 0;"><i class="fa-solid fa-ban"></i> Order Cancelled</div>`;
                } else {
                    timelineHTML = `
                <div class="order-timeline">
                    <div class="timeline-step ${isPlaced ? 'completed' : ''}">
                        <div class="step-icon"><i class="fa-solid fa-check"></i></div>
                        <div class="step-label">Order Placed</div>
                    </div>
                    <div class="timeline-step ${isPending ? (statusRaw === 'pending' ? 'active' : 'completed') : ''}">
                        <div class="step-icon"><i class="fa-solid fa-box-open"></i></div>
                        <div class="step-label">Processing</div>
                    </div>
                    <div class="timeline-step ${isShipped ? (statusRaw === 'shipped' ? 'active' : 'completed') : ''}">
                        <div class="step-icon"><i class="fa-solid fa-truck-fast"></i></div>
                        <div class="step-label">Shipped</div>
                    </div>
                    <div class="timeline-step ${isDelivered ? 'completed' : ''}">
                        <div class="step-icon"><i class="fa-solid fa-house-chimney"></i></div>
                        <div class="step-label">Delivered</div>
                    </div>
                </div>`;
                }

                let displayDate = order.date ? new Date(order.date).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }) : "Recently";

                list.innerHTML += `
            <div class="order-card" style="animation-delay: ${index * 0.1}s">
                <div class="order-header">
                    <div class="order-meta">
                        <h3>Order #${order.id}</h3>
                        <p><i class="fa-regular fa-calendar"></i> Placed on ${displayDate}</p>
                    </div>
                    <div class="status-badge ${statusRaw}">
                        <i class="fa-solid fa-circle"></i> ${order.status || 'Placed'}
                    </div>
                </div>
                
                ${timelineHTML}
                
                <div class="order-items-preview">
                    ${itemsPreview}
                </div>
                
                <div class="order-footer">
                    <div class="order-total">
                        Total: <span style="color:var(--clr-primary-light);">₹${order.total.toLocaleString()}</span>
                    </div>
                    <div class="order-actions">
                        ${!isCancelled && !isDelivered ? `<button class="btn btn-outline" onclick="cancelOrder(${order.id})"><i class="fa-solid fa-xmark"></i> Cancel</button>` : ''}
                        <button class="btn btn-primary" onclick="downloadInvoice(${order.id}, ${order.total})"><i class="fa-solid fa-file-invoice"></i> Receipt</button>
                    </div>
                </div>
            </div>`;
            });
        })
        .catch(err => {
            list.innerHTML = `<div class="empty-state">Error loading orders</div>`;
        });
}

function cancelOrder(id) {
    if (!confirm("Are you sure you want to cancel this order?")) return;

    fetch(`http://localhost:3000/cancel-order/${id}`, { method: "PUT" })
        .then(() => {
            showToast("Order Cancelled", "info");
            setTimeout(() => loadUserOrders(), 500);
        });
}

function downloadInvoice(orderId, total) {
    let content = `=============================\n    MYSHOP RECEIPT\n=============================\n\nOrder ID: #${orderId}\nDate: ${new Date().toLocaleDateString()}\nStatus: Paid\n\n-----------------------------\nTOTAL: ₹${total}\n-----------------------------\n\nThank you for shopping!\n`;
    let blob = new Blob([content], { type: "text/plain" });
    let link = document.createElement("a");
    link.href = URL.createObjectURL(blob);
    link.download = `MyShop_Receipt_${orderId}.txt`;
    link.click();
    showToast("Receipt downloaded", "success");
}

// --- PROFILE ---
function loadProfile() {
    let user = JSON.parse(localStorage.getItem("user"));
    if (!user) {
        window.location.href = "/USER/login.html";
        return;
    }

    document.getElementById("p-name").innerText = user.name;
    document.getElementById("p-email").innerText = user.email;
    document.getElementById("avatar-initial").innerText = user.name.charAt(0).toUpperCase();

    // Load stats
    fetch(`http://localhost:3000/user/orders/${user.email}`)
        .then(res => res.json())
        .then(data => {
            let activeOrders = data.filter(o => o.status !== "Delivered" && o.status !== "Cancelled").length;
            let totalSpent = data.reduce((sum, o) => sum + o.total, 0);

            document.getElementById("stat-total-orders").innerText = data.length;
            document.getElementById("stat-active-orders").innerText = activeOrders;
            document.getElementById("stat-total-spent").innerText = `₹${totalSpent.toLocaleString()}`;
        })
        .catch(() => {
            document.getElementById("stat-total-orders").innerText = "0";
            document.getElementById("stat-active-orders").innerText = "0";
        });
}