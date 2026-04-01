const fs = require('fs');
const path = require('path');

const userDir = path.join(__dirname, 'USER');
const files = ['index.html', 'cart.html', 'orders.html', 'profile.html', 'login.html', 'signup.html'];

files.forEach(file => {
    let filePath = path.join(userDir, file);
    if (fs.existsSync(filePath)) {
        let content = fs.readFileSync(filePath, 'utf8');
        
        // Replace links
        content = content.replace(/href="index\.html"/g, 'href="/USER/index.html"');
        content = content.replace(/href="cart\.html"/g, 'href="/USER/cart.html"');
        content = content.replace(/href="orders\.html"/g, 'href="/USER/orders.html"');
        content = content.replace(/href="profile\.html"/g, 'href="/USER/profile.html"');
        content = content.replace(/href="login\.html"/g, 'href="/USER/login.html"');
        content = content.replace(/href="signup\.html"/g, 'href="/USER/signup.html"');
        
        // Footer # links
        content = content.replace(/href="#"/g, 'href="javascript:void(0)" onclick="if(typeof showToast !== \'undefined\') showToast(\'Coming Soon!\', \'info\');"');

        fs.writeFileSync(filePath, content, 'utf8');
        console.log(`Updated ${file}`);
    }
});
