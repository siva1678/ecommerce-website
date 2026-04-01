// --- GLOBAL STATE ---
let allProducts = [];

// --- UTILITIES ---
function showToast(message, type = "info") {
    let container = document.getElementById("toast-container");
    if (!container) return alert(message);
    
    let toast = document.createElement("div");
    toast.className = `toast ${type}`;
    
    let icon = "fa-circle-info";
    if(type === "success") icon = "fa-circle-check";
    if(type === "error") icon = "fa-circle-xmark";
    
    toast.innerHTML = `<i class="fa-solid ${icon}"></i> <span>${message}</span>`;
    container.appendChild(toast);
    
    setTimeout(() => {
        toast.classList.add("fade-out");
        setTimeout(() => toast.remove(), 300);
    }, 3000);
}

function getToken() {
    return localStorage.getItem("adminToken");
}

// --- INITIALIZATION ---
document.addEventListener("DOMContentLoaded", function () {
    const path = window.location.pathname;
    
    if (path.includes("admin.html")) {
        if (!getToken()) {
            window.location.href = "admin-login.html";
            return;
        }
        loadDashboardData();
        loadCategories();
    }
});

// --- NAVIGATION (TABS) ---
function switchTab(element, sectionId) {
    document.querySelectorAll(".menu-item").forEach(i => i.classList.remove("active"));
    document.querySelectorAll(".section").forEach(s => s.classList.remove("active"));
    
    element.classList.add("active");
    document.getElementById(sectionId).classList.add("active");
    
    let title = "Overview";
    if(sectionId === "products-section") title = "Inventory Management";
    if(sectionId === "orders-section") title = "Order Fulfillment";
    document.getElementById("page-title").innerText = title;

    if(sectionId === "products-section" && allProducts.length === 0) loadProducts();
    if(sectionId === "orders-section") loadOrders();
}

// --- AUTHENTICATION ---
function handleAdminLogin(e) {
    e.preventDefault();
    let username = document.getElementById("username").value;
    let password = document.getElementById("password").value;
    
    let btn = e.target.querySelector('button');
    let originalText = btn.innerHTML;
    btn.innerHTML = `<i class="fa-solid fa-spinner fa-spin"></i> Authenticating...`;
    btn.disabled = true;

    fetch("http://localhost:3000/admin/login", {
        method: "POST",
        headers: {"Content-Type": "application/json"},
        body: JSON.stringify({ username, password })
    })
    .then(res => res.json())
    .then(data => {
        btn.innerHTML = originalText;
        btn.disabled = false;
        
        if (data.token) {
            localStorage.setItem("adminToken", data.token);
            showToast("System Access Granted", "success");
            setTimeout(() => window.location.href = "admin.html", 800);
        } else {
            showToast("Authentication Failed", "error");
        }
    })
    .catch(()=> {
        btn.innerHTML = originalText;
        btn.disabled = false;
        showToast("System Error", "error");
    });
}

function logout() {
    localStorage.removeItem("adminToken");
    window.location.href = "admin-login.html";
}

// --- DASHBOARD DATA ---
function loadDashboardData() {
    loadProducts(true);
    loadOrders(true);
    
    // Attempt analytics load if route exists
    fetch("http://localhost:3000/admin/analytics", {
        headers: {"Authorization": getToken()}
    })
    .then(res => res.json())
    .then(data => {
        setupChart(data);
    })
    .catch(err => {
        // Fallback chart for empty state
        setupChart([]);
    });
}

// --- PRODUCTS MANAGEMENT ---
function loadProducts(isSilent = false) {
    fetch("http://localhost:3000/admin/products", {
        headers: {"Authorization": getToken()}
    })
    .then(res => res.json())
    .then(data => {
        allProducts = data;
        let tProducts = document.getElementById("total-products-stat");
        if(tProducts) tProducts.innerText = data.length;
        
        displayProducts(data);
    });
}

function displayProducts(products) {
    let list = document.getElementById("admin-product-list");
    if(!list) return;
    
    list.innerHTML = "";
    if(products.length === 0) {
        list.innerHTML = `<tr><td colspan="6" style="text-align:center; padding: 2rem; color:var(--text-muted);">No products found in inventory.</td></tr>`;
        return;
    }

    products.forEach(p => {
        let catName = p.category_name || "N/A";
        let imgSrc = p.image ? `data:image/jpeg;base64,${p.image}` : 'https://placehold.co/100x100/1e293b/3b82f6?text=img';
        
        list.innerHTML += `
        <tr>
            <td><img src="${imgSrc}" class="img-preview" onerror="this.src='https://placehold.co/100x100/1e293b/ef4444?text=X'"></td>
            <td style="color:var(--text-muted); font-family:monospace;">#${p.id}</td>
            <td style="font-weight:500;">${p.name}</td>
            <td><span style="background:rgba(255,255,255,0.05); padding:0.2rem 0.6rem; border-radius:50px; font-size:0.85rem;">${catName}</span></td>
            <td style="font-weight:600; font-family:'Outfit'">₹${p.price.toLocaleString()}</td>
            <td><span style="background:rgba(16, 185, 129, 0.1); color:#10b981; padding:0.2rem 0.6rem; border-radius:5px; font-weight:700;">${p.discount_percent || 0}%</span></td>
            <td>
                <div class="action-btns">
                    <button class="btn-action btn-edit" onclick="editProduct(${p.id}, '${p.name.replace(/'/g, "\\'")}', ${p.price}, ${p.discount_percent || 0})" title="Edit"><i class="fa-solid fa-pen-to-square"></i></button>
                    <button class="btn-action btn-del" onclick="deleteProduct(${p.id})" title="Delete"><i class="fa-solid fa-trash-can"></i></button>
                </div>
            </td>
        </tr>`;
    });
}

function handleAddProduct(e) {
    e.preventDefault();
    let name = document.getElementById("p-name").value;
    let price = document.getElementById("p-price").value;
    let discount = document.getElementById("p-discount").value || 0;
    let category_id = document.getElementById("p-category").value;
    let fileInput = document.getElementById("p-image");
    
    if (!fileInput.files[0]) {
        return showToast("Image is required", "error");
    }

    let formData = new FormData();
    formData.append("name", name);
    formData.append("price", price);
    formData.append("discount_percent", discount);
    formData.append("category_id", category_id);
    formData.append("image", fileInput.files[0]);

    let btn = e.target.querySelector("button[type='submit']");
    let oldBtn = btn.innerHTML;
    btn.innerHTML = `<i class="fa-solid fa-spinner fa-spin"></i> Adding`;
    btn.disabled = true;

    fetch("http://localhost:3000/add-product", {
        method: "POST",
        headers: {"Authorization": getToken()},
        body: formData
    })
    .then(res => res.text())
    .then(data => {
        btn.innerHTML = oldBtn; btn.disabled = false;
        e.target.reset();
        showToast("Product added successfully", "success");
        loadProducts();
    })
    .catch(err => {
        btn.innerHTML = oldBtn; btn.disabled = false;
        showToast("Failed to add product", "error");
    });
}

function deleteProduct(id) {
    if (!confirm("⚠️ This action is permanent. Delete this product?")) return;

    fetch(`http://localhost:3000/delete-product/${id}`, {
        method: "DELETE",
        headers: {"Authorization": getToken()}
    })
    .then(() => {
        showToast("Product deleted", "success");
        loadProducts();
    });
}

function editProduct(id, oldName, oldPrice, oldDiscount) {
    let newName = prompt("Update Product Name:", oldName);
    if (newName === null) return;
    
    let newPrice = prompt("Update Product Price:", oldPrice);
    if (newPrice === null) return;

    let newDiscount = prompt("Update Discount (%):", oldDiscount);
    if (newDiscount === null) return;
    
    newPrice = parseFloat(newPrice);
    newDiscount = parseInt(newDiscount);

    if (isNaN(newPrice) || newPrice <= 0) {
        return showToast("Invalid price entered", "error");
    }
    if (isNaN(newDiscount) || newDiscount < 0 || newDiscount > 99) {
        return showToast("Invalid discount percentage", "error");
    }

    fetch(`http://localhost:3000/update-product/${id}`, {
        method: "POST",
        headers: {
            "Content-Type": "application/json",
            "Authorization": getToken()
        },
        body: JSON.stringify({ name: newName, price: newPrice, discount_percent: newDiscount })
    })
    .then(() => {
        showToast("Product updated", "success");
        loadProducts();
    });
}

function filterProductTable() {
    let keyword = document.getElementById("search-product").value.toLowerCase();
    let filtered = allProducts.filter(p => p.name.toLowerCase().includes(keyword));
    displayProducts(filtered);
}

function loadCategories() {
    fetch("http://localhost:3000/categories")
    .then(res => res.json())
    .then(data => {
        let select = document.getElementById("p-category");
        if(!select) return;
        
        select.innerHTML = `<option value="">Select Category...</option>`;
        data.forEach(c => {
            select.innerHTML += `<option value="${c.id}">${c.name}</option>`;
        });
    });
}

// --- EXPORT ---
function exportProducts() {
    if(allProducts.length === 0) return showToast("No products to export", "error");
    
    fetch("http://localhost:3000/export-products", {
        headers: {"Authorization": getToken()}
    })
    .then(res => res.blob())
    .then(blob => {
        let link = document.createElement("a");
        link.href = URL.createObjectURL(blob);
        link.download = `MyShop_Inventory_${Date.now()}.xlsx`;
        link.click();
        showToast("Export download started", "success");
    })
    .catch(()=> showToast("Export failed", "error"));
}

// --- ORDERS MANAGEMENT ---
function loadOrders(dashboardOnly = false) {
    fetch("http://localhost:3000/admin/orders", {
        headers: {"Authorization": getToken()}
    })
    .then(res => res.json())
    .then(data => {
        // Update Dashboard Stats
        let tOrders = document.getElementById("total-orders-stat");
        let tRev = document.getElementById("total-revenue-stat");
        let aRev = document.getElementById("avg-revenue-stat");
        
        if(tOrders) tOrders.innerText = data.length;
        
        let revenue = data.reduce((sum, o) => sum + (o.total || 0), 0);
        if(tRev) tRev.innerText = revenue.toLocaleString();
        
        if(aRev && data.length > 0) {
            aRev.innerText = Math.round(revenue / data.length).toLocaleString();
        }
        
        if(dashboardOnly) return;
        
        // Update Table
        let list = document.getElementById("admin-orders-list");
        if(!list) return;
        list.innerHTML = "";
        
        if(data.length === 0) {
            list.innerHTML = `<tr><td colspan="5" style="text-align:center; padding:2rem;">No orders yet.</td></tr>`;
            return;
        }
        
        // Sort newest first
        data.sort((a,b)=> b.id - a.id);

        data.forEach(o => {
            let sRaw = (o.status || "Placed").toLowerCase();
            let dateStr = o.date ? new Date(o.date).toLocaleDateString() : "N/A";
            
            list.innerHTML += `
            <tr>
                <td style="font-family:monospace; color:var(--text-muted)">ORDER-${o.id}</td>
                <td style="font-weight:500;">${o.user_email}</td>
                <td style="font-family:'Outfit'; font-weight:600;">₹${o.total.toLocaleString()}</td>
                <td>
                    <select class="status-select s-${sRaw}" onchange="updateOrderStatus(${o.id}, this.value)">
                        <option value="Placed" ${sRaw==='placed'?'selected':''}>Placed</option>
                        <option value="Pending" ${sRaw==='pending'?'selected':''}>Pending</option>
                        <option value="Shipped" ${sRaw==='shipped'?'selected':''}>Shipped</option>
                        <option value="Delivered" ${sRaw==='delivered'?'selected':''}>Delivered</option>
                        <option value="Cancelled" ${sRaw==='cancelled'?'selected':''}>Cancelled</option>
                    </select>
                </td>
                <td style="font-size:0.85rem; color:var(--text-muted)">${dateStr}</td>
            </tr>`;
        });
    });
}

function updateOrderStatus(id, newStatus) {
    fetch(`http://localhost:3000/update-order/${id}`, {
        method: "PUT",
        headers: {
            "Content-Type": "application/json",
            "Authorization": getToken()
        },
        body: JSON.stringify({ status: newStatus })
    })
    .then(() => {
        showToast("Status updated", "success");
        loadOrders();
    });
}

// --- CHARTS ---
function setupChart(analyticsData) {
    let ctxEl = document.getElementById('revenueChart');
    if(!ctxEl) return;
    
    let ctx = ctxEl.getContext('2d');
    
    // Default placeholder data if no analytics array
    let labels = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun'];
    let dataPts = [12000, 19000, 15000, 25000, 22000, 30000];
    
    if(analyticsData && analyticsData.length > 0) {
        labels = analyticsData.map(d => `Month ${d.month}`);
        dataPts = analyticsData.map(d => d.revenue);
    }
    
    // Check if chart exists to destroy it first (refresh support)
    if(window.revChart) window.revChart.destroy();
    
    window.revChart = new Chart(ctx, {
        type: 'line',
        data: {
            labels: labels,
            datasets: [{
                label: 'Monthly Revenue (₹)',
                data: dataPts,
                borderColor: '#60a5fa',
                backgroundColor: 'rgba(59, 130, 246, 0.1)',
                borderWidth: 3,
                fill: true,
                tension: 0.4,
                pointBackgroundColor: '#2563eb',
                pointBorderColor: '#ffffff',
                pointBorderWidth: 2,
                pointRadius: 4
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: { display: false }
            },
            scales: {
                y: {
                    beginAtZero: true,
                    grid: { color: 'rgba(255, 255, 255, 0.05)' },
                    ticks: { color: '#94a3b8', font: {family: 'Inter'} }
                },
                x: {
                    grid: { display: false },
                    ticks: { color: '#94a3b8', font: {family: 'Inter'} }
                }
            }
        }
    });
}