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
        
        // 🏷️ DISCOUNT LOGIC
        let hasDiscount = p.discount_percent > 0;
        let finalPrice = p.price;
        let priceHtml = `<div class="product-price">₹${p.price.toLocaleString()}</div>`;
        let discountBadge = '';

        if (hasDiscount) {
            finalPrice = Math.round(p.price * (1 - p.discount_percent / 100));
            priceHtml = `
                <div class="product-price-wrapper" style="display: flex; flex-direction: column; align-items: flex-start;">
                    <div class="old-price" style="text-decoration: line-through; opacity: 0.5; font-size: 0.85rem; margin-bottom: -0.2rem;">₹${p.price.toLocaleString()}</div>
                    <div class="product-price" style="color: var(--clr-accent);">₹${finalPrice.toLocaleString()}</div>
                </div>
            `;
            discountBadge = `
                <div class="discount-badge" style="position:absolute; top:1rem; left:1rem; background:var(--clr-accent); color:#000; padding:0.2rem 0.6rem; border-radius:5px; font-size:0.7rem; font-weight:900; z-index:10; box-shadow:var(--shadow-md); letter-spacing: 0.5px;">
                    SAVE ${p.discount_percent}%
                </div>
            `;
        }

        let badgeHtml = index % 5 === 0 && !hasDiscount ? `<div style="position:absolute; top:1rem; right:1rem; background:rgba(99,102,241,0.2); color:var(--clr-primary-light); padding:0.2rem 0.8rem; border-radius:var(--radius-full); font-size:0.7rem; font-weight:800; z-index:10; backdrop-filter: blur(5px);">FEATURED</div>` : '';

        list.innerHTML += `
        <div class="product-card" style="animation: slideInUp ${0.3 + (index * 0.05)}s ease forwards; opacity: 0; transform: translateY(20px);">
            ${discountBadge || badgeHtml}
            <div class="product-img-wrapper">
                <img src="${imgSrc}" class="product-img" onerror="this.src='https://placehold.co/400x400/1e1e2e/6366f1?text=Error'">
            </div>
            <div class="product-cat">Premium Collection</div>
            <h3 class="product-name">${p.name}</h3>
            <div class="product-footer">
                ${priceHtml}
                <button class="add-btn" id="add-btn-${p.id}" onclick="handleAddToCart(event, ${p.id}, '${p.name.replace(/'/g, "\\'")}', ${finalPrice}, '${imgSrc}')">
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
    
    // Show address modal instead of proceeding directly to payment
    const modal = document.getElementById("address-modal");
    if (modal) {
        document.getElementById("final-amount").innerText = total.toLocaleString();
        modal.style.display = "flex";
        
        // Prefill name if available
        const nameInput = document.getElementById("ship-name");
        if (nameInput && !nameInput.value) nameInput.value = user.name || "";
    }
}

function closeAddressModal() {
    const modal = document.getElementById("address-modal");
    if (modal) modal.style.display = "none";
}

let pendingAddress = null;

function confirmAddress(event) {
    if (event) event.preventDefault();
    
    pendingAddress = {
        name: document.getElementById("ship-name").value,
        phone: document.getElementById("ship-phone").value,
        address: document.getElementById("ship-address").value,
        city: document.getElementById("ship-city").value,
        pincode: document.getElementById("ship-pincode").value
    };

    closeAddressModal();
    startPaymentFlow();
}

function startPaymentFlow() {
    let user = JSON.parse(localStorage.getItem("user"));
    let cart = JSON.parse(localStorage.getItem("cart")) || [];
    let total = cart.reduce((sum, item) => sum + (item.price * (item.qty || 1)), 0);

    let flattenedCart = [];
    cart.forEach(c => {
        let q = c.qty || 1;
        for (let i = 0; i < q; i++) flattenedCart.push(c);
    });

    fetch("http://localhost:3000/create-razorpay-order", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ amount: total })
    })
    .then(res => {
        if (!res.ok) return res.json().then(err => { throw new Error(err.error || "Failed to initialize payment"); });
        return res.json();
    })
    .then(orderData => {
        let options = {
            "key": orderData.key_id,
            "amount": orderData.amount,
            "currency": "INR",
            "name": "MyShop Premium",
            "description": "Store Purchase",
            "order_id": orderData.id,
            "handler": function (response){
                // Success: Confirm securely with backend
                fetch("http://localhost:3000/place-order", {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({
                        email: user.email,
                        cart: flattenedCart,
                        total: total,
                        razorpay_payment_id: response.razorpay_payment_id,
                        razorpay_order_id: response.razorpay_order_id,
                        razorpay_signature: response.razorpay_signature,
                        // NEW: Include shipping data
                        shipping_name: pendingAddress.name,
                        phone: pendingAddress.phone,
                        address: pendingAddress.address,
                        city: pendingAddress.city,
                        pincode: pendingAddress.pincode
                    })
                })
                .then(res => res.text())
                .then(data => {
                    if (data.includes("✅") || data.toLowerCase().includes("placed") || data.toLowerCase().includes("paid")) {
                        showToast("Payment Successful! Order placed.", "success");
                        localStorage.removeItem("cart");
                        setTimeout(() => window.location.href = "/USER/orders.html", 1500);
                    } else {
                        showToast(data || "Verification failed.", "error");
                    }
                })
                .catch(err => showToast("Server error during verification", "error"));
            },
            "prefill": {
                "name": pendingAddress.name,
                "email": user.email,
                "contact": pendingAddress.phone
            },
            "theme": { "color": "#6366f1" }
        };
        let rzp = new window.Razorpay(options);
        rzp.on('payment.failed', function (response){
            showToast("Payment Failed or Cancelled", "error");
        });
        rzp.open();
    })
    .catch(err => {
        showToast(err.message || "Failed to launch payment gateway", "error");
    });
}

// --- ORDERS ---
function loadUserOrders() {
    let user = JSON.parse(localStorage.getItem("user"));
    let list = document.getElementById("orders-list");
    if (!list) return;
    
    if (!user) {
        list.innerHTML = `
            <div class="empty-state" style="border:none; padding: 4rem 2rem;">
                <div style="background: rgba(99,102,241,0.1); width: 100px; height: 100px; border-radius: 50%; display: flex; align-items: center; justify-content: center; margin: 0 auto 1.5rem;">
                    <i class="fa-solid fa-lock" style="font-size: 3rem; color: var(--clr-primary-light);"></i>
                </div>
                <h3>Please log in to view your orders</h3>
                <p style="margin-bottom: 2rem;">You need to be signed in to access your order history.</p>
                <a href="/USER/login.html" class="btn btn-primary" style="padding: 1rem 2rem; font-size: 1.1rem;">Log In</a>
            </div>`;
        return;
    }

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
                            <div style="color:var(--clr-primary-light); font-size:0.85rem;">₹${(item.price || 0).toLocaleString()}</div>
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
                        Total: <span style="color:var(--clr-primary-light);">₹${(order.total || 0).toLocaleString()}</span>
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
            console.error("Orders load error:", err);
            list.innerHTML = `
                <div class="empty-state" style="border:none; padding: 4rem 2rem;">
                    <i class="fa-solid fa-triangle-exclamation" style="font-size:3rem; color:var(--error); margin-bottom:1rem;"></i>
                    <h3>Could not load orders</h3>
                    <p>Backend server may be offline. Please try again.</p>
                    <button class="btn btn-primary" onclick="loadUserOrders()" style="margin-top:1.5rem; padding:0.8rem 2rem;">
                        <i class="fa-solid fa-rotate-right"></i> Retry
                    </button>
                </div>`;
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

    // Show loading states for stats
    document.getElementById("stat-total-orders").innerHTML = `<i class="fa-solid fa-spinner fa-spin"></i>`;
    document.getElementById("stat-active-orders").innerHTML = `<i class="fa-solid fa-spinner fa-spin"></i>`;

    // Load stats
    fetch(`http://localhost:3000/user/orders/${user.email}`)
        .then(res => res.json())
        .then(data => {
            let activeOrders = data.filter(o => o.status !== "Delivered" && o.status !== "Cancelled").length;
            let totalSpent = data.reduce((sum, o) => sum + Number(o.total || 0), 0);

            document.getElementById("stat-total-orders").innerText = data.length;
            document.getElementById("stat-active-orders").innerText = activeOrders;
            document.getElementById("stat-total-spent").innerText = `₹${totalSpent.toLocaleString()}`;
            
            // NEW: Show last shipping address
            let lastWithAddress = data.find(o => o.address);
            if (lastWithAddress) {
                document.getElementById("stat-last-address").innerHTML = `
                    <div style="font-weight:600; color:var(--text-main); font-size: 1rem;">${lastWithAddress.shipping_name || 'Home'}</div>
                    <div style="margin-top: 0.3rem;">${lastWithAddress.address}</div>
                    <div>${lastWithAddress.city}, ${lastWithAddress.pincode}</div>
                `;
            }
        })
        .catch(() => {
            document.getElementById("stat-total-orders").innerText = "0";
            document.getElementById("stat-active-orders").innerText = "0";
            document.getElementById("stat-total-spent").innerText = "₹0";
        });
}

function openEditProfileModal() {
    let user = JSON.parse(localStorage.getItem("user"));
    if (!user) return;
    
    document.getElementById("edit-name").value = user.name;
    document.getElementById("edit-email").value = user.email;
    document.getElementById("edit-profile-modal").style.display = "flex";
}

function closeEditProfileModal() {
    document.getElementById("edit-profile-modal").style.display = "none";
}

function handleUpdateProfile(e) {
    e.preventDefault();
    let oldUser = JSON.parse(localStorage.getItem("user"));
    let newName = document.getElementById("edit-name").value;
    let newEmail = document.getElementById("edit-email").value;
    let btn = document.getElementById("update-profile-btn");

    btn.innerHTML = `<i class="fa-solid fa-spinner fa-spin"></i> Updating...`;
    btn.disabled = true;

    fetch("http://localhost:3000/update-profile", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
            oldEmail: oldUser.email,
            newName: newName,
            newEmail: newEmail
        })
    })
    .then(res => {
        if (!res.ok) return res.json().then(err => { throw new Error(err.error || "Update failed"); });
        return res.json();
    })
    .then(data => {
        // Update local storage
        localStorage.setItem("user", JSON.stringify(data));
        showToast("Profile updated successfully!", "success");
        closeEditProfileModal();
        setTimeout(() => window.location.reload(), 1000);
    })
    .catch(err => {
        showToast(err.message, "error");
    })
    .finally(() => {
        btn.innerText = "Save Changes";
        btn.disabled = false;
    });
}