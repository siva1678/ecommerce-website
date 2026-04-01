// 🛒 CART LOGIC (using localStorage)
function addToCart(name, price) {
    let cart = JSON.parse(localStorage.getItem("cart")) || [];

    cart.push({ name, price });

    localStorage.setItem("cart", JSON.stringify(cart));

    alert("Added to cart 🛒");
}

// ❌ REMOVE ITEM FROM CART
function removeFromCart(index) {
    let cart = JSON.parse(localStorage.getItem("cart")) || [];

    cart.splice(index, 1);

    localStorage.setItem("cart", JSON.stringify(cart));

    loadCart(); // Refresh the list on the cart page
}

// 🔐 LOGIN
function handleLogin(event) {
    event.preventDefault(); // 🚨 prevents page reload

    let email = document.getElementById("email").value;
    let password = document.getElementById("password").value;

    fetch("http://localhost:3000/login", {
        method: "POST",
        headers: {
            "Content-Type": "application/json"
        },
        body: JSON.stringify({ email, password })
    })
    .then(res => res.json())
    .then(data => {
        console.log(data); // DEBUG

        if (data.name) {
            localStorage.setItem("user", JSON.stringify(data));

            alert("Login Success ✅");

            window.location.href = "index.html";
        } else {
            alert("Invalid Credentials ❌");
        }
    })
    .catch(err => {
        console.log("Error:", err);
        alert("Server error ❌");
    });
}
// 📝 SIGNUP
function signup() {
    let name = document.getElementById("name").value;
    let email = document.getElementById("email").value;
    let password = document.getElementById("password").value;

    fetch("http://localhost:3000/signup", {
        method: "POST",
        headers: {
            "Content-Type": "application/json"
        },
        body: JSON.stringify({ name, email, password })
    })
    .then(res => res.text())
    .then(data => {
        alert(data);

        if (data.includes("successful")) {
            window.location.href = "login.html";
        }
    });
}

// 📦 LOAD PRODUCTS FROM BACKEND
function loadProducts() {
    let container = document.querySelector(".products");
    
    // Safety check: if we aren't on the shop page, don't run this
    if (!container) return; 

    fetch("http://localhost:3000/products")
        .then(res => res.json())
        .then(data => {
            container.innerHTML = "";

            data.forEach(product => {
                container.innerHTML += `
                    <div class="card">
                        <img src="${product.image}">
                        <h3>${product.name}</h3>
                        <p>₹${product.price}</p>
                        <button onclick="addToCart('${product.name}', ${product.price})">
                            Add to Cart
                        </button>
                    </div>
                `;
            });
        })
        .catch(err => console.log("Backend not connected? ", err));
}

// 🛒 LOAD CART PAGE
function loadCart() {
    let list = document.getElementById("cart-items");
    let totalElement = document.getElementById("total");

    // Safety check: if we aren't on the cart page, don't run this
    if (!list) return;

    let cart = JSON.parse(localStorage.getItem("cart")) || [];
    let total = 0;

    list.innerHTML = "";

    cart.forEach((item, index) => {
        list.innerHTML += `
            <li>
                ${item.name} - ₹${item.price}
                <button onclick="removeFromCart(${index})">❌</button>
            </li>
        `;
        total += item.price;
    });

    if (totalElement) {
        totalElement.innerText = "Total: ₹" + total;
    }
}

// 🚀 AUTO LOAD BASED ON PAGE
window.onload = function () {
    loadProducts();
    loadCart();
};
function loadCart() {
    let cart = JSON.parse(localStorage.getItem("cart")) || [];
    let list = document.getElementById("cart-items");
    let total = 0;

    if (!list) return;

    list.innerHTML = "";

    cart.forEach((item, index) => {
        list.innerHTML += `
            <li>
                ${item.name} - ₹${item.price}
                <button onclick="removeFromCart(${index})">❌</button>
            </li>
        `;
        total += item.price;
    });

    document.getElementById("total").innerText = "Total: ₹" + total;
}

function removeFromCart(index) {
    let cart = JSON.parse(localStorage.getItem("cart")) || [];

    cart.splice(index, 1);

    localStorage.setItem("cart", JSON.stringify(cart));

    loadCart();
}
window.onload = function () {
    loadProducts(); // for index page
    loadCart();     // for cart page
};
function checkUser() {
    let user = JSON.parse(localStorage.getItem("user"));

    if (user) {
        document.getElementById("user-name").innerText = "Hi, " + user.name;
    }
}

function logout() {
    localStorage.removeItem("user");
    window.location.href = "login.html";
}

window.onload = function () {
    loadProducts();
    loadCart();
    updateNavbar();
};
function updateNavbar() {
    let user = JSON.parse(localStorage.getItem("user"));
    let area = document.getElementById("user-area");

    if (!area) return;

    if (user) {
        area.innerHTML = `
            <span>Hi, ${user.name} 👋</span>
            <a href="#" onclick="logout()">Logout</a>
        `;
    } else {
        area.innerHTML = `
            <a href="login.html">Login</a>
            <a href="signup.html">Signup</a>
        `;
    }
}

function logout() {
    localStorage.removeItem("user");
    location.reload();
}




console.log("JS WORKING");