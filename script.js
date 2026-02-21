/**
 * อ้อร้อนัก ตามสั่ง - Vanilla JS Application Logic
 */

/* =========================================
   GLOBAL STATE & STORAGE
========================================= */

const STORAGE_KEY_MENU = 'savoria_menus';
const STORAGE_KEY_ORDER = 'savoria_orders';
const STORAGE_KEY_CART = 'savoria_customer_cart';

// Base mock menu data if localStorage is empty
const defaultMenu = [
    { id: 'm1', name: 'Classic Cheeseburger', price: 180, image_base64: 'https://images.unsplash.com/photo-1568901346375-23c9450c58cd?w=800&q=80', available: true, created_at: Date.now() },
    { id: 'm2', name: 'Healthy Salad Bowl', price: 150, image_base64: 'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?w=800&q=80', available: true, created_at: Date.now() },
    { id: 'm3', name: 'Truffle Pasta', price: 260, image_base64: 'https://images.unsplash.com/photo-1473093295043-cdd812d0e601?w=800&q=80', available: false, created_at: Date.now() }
];

function getMenus() {
    const data = localStorage.getItem(STORAGE_KEY_MENU);
    if (data) return JSON.parse(data);
    localStorage.setItem(STORAGE_KEY_MENU, JSON.stringify(defaultMenu));
    return defaultMenu;
}

function saveMenus(menus) {
    localStorage.setItem(STORAGE_KEY_MENU, JSON.stringify(menus));
}

function getOrders() {
    const data = localStorage.getItem(STORAGE_KEY_ORDER);
    return data ? JSON.parse(data) : [];
}

function saveOrders(orders) {
    localStorage.setItem(STORAGE_KEY_ORDER, JSON.stringify(orders));
}

/* =========================================
   UTILITIES
========================================= */

// Unique ID Generator
function generateId(prefix = 'id') {
    return `${prefix}_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
}

// Image to Base64 Encoder
function convertImageToBase64(file, callback) {
    const reader = new FileReader();
    reader.onloadend = () => callback(reader.result);
    reader.readAsDataURL(file);
}

// Toast Notifications
function showToast(message, type = 'success') {
    const container = document.getElementById('toast-container');
    if (!container) return;

    const toast = document.createElement('div');
    toast.className = `toast toast-${type}`;

    const icon = type === 'success' ? '✓' : '✕';

    toast.innerHTML = `
    <div class="font-bold text-lg px-2 rounded-full" style="background: ${type === 'success' ? 'var(--success)' : 'var(--danger)'}; color: white;">${icon}</div>
    <div class="font-medium">${message}</div>
  `;

    container.appendChild(toast);

    setTimeout(() => {
        toast.classList.add('toast-closing');
        setTimeout(() => toast.remove(), 300);
    }, 3000);
}

/* =========================================
   APP CONTROLLER
========================================= */

const app = {
    // Determine if we are on Admin or Customer page
    isAdminPage: window.location.pathname.includes('admin.html'),

    init() {
        if (this.isAdminPage) {
            this.admin.init();
        } else {
            this.customer.init();
        }
    },

    // Simple Hash Router for SPA feel
    router: {
        navigate(viewId) {
            window.location.hash = viewId;
            this.render();
        },
        render() {
            const hash = window.location.hash.replace('#', '') || 'home';
            document.querySelectorAll('.view-section').forEach(el => el.classList.remove('active'));
            const target = document.getElementById(`view-${hash}`);
            if (target) {
                target.classList.add('active');
                window.scrollTo({ top: 0, behavior: 'smooth' });

                // Context specific resets/renders
                if (hash === 'cart') app.customer.renderCartContent();
                if (hash === 'checkout') app.customer.renderCheckoutSummary();
            } else {
                // Fallback
                const defaultView = document.querySelector('.view-section');
                if (defaultView) defaultView.classList.add('active');
            }
        }
    }
};

/* =========================================
   CUSTOMER VIEW LOGIC (ROLE 1)
========================================= */

app.customer = {
    cart: [],

    init() {
        // Load persisted cart
        const savedCart = localStorage.getItem(STORAGE_KEY_CART);
        if (savedCart) this.cart = JSON.parse(savedCart);

        this.updateCartBadge();
        this.renderMenuGrid();

        // Bind Hash Router
        window.addEventListener('hashchange', () => app.router.render());
        app.router.render();

        this.bindCheckoutEvents();
    },

    renderMenuGrid() {
        const menus = getMenus();
        const grid = document.getElementById('menu-grid');
        if (!grid) return;

        grid.innerHTML = menus.map(item => {
            const isOut = !item.available;
            const btnState = isOut
                ? `<button disabled class="w-full mt-4 btn bg-gray-200 text-gray-500 cursor-not-allowed">Sold Out</button>`
                : `<button onclick="app.customer.addToCart('${item.id}')" class="w-full mt-4 btn btn-primary">Add to Cart</button>`;

            return `
        <div class="card flex flex-col transition-all">
          <div class="menu-image-wrap ${isOut ? 'menu-unavailable' : ''}">
             <img src="${item.image_base64}" class="menu-image" alt="${item.name}">
             ${isOut ? '<div class="menu-unavailable-overlay"><span class="menu-unavailable-text">Unavailable</span></div>' : ''}
          </div>
          <div class="p-5 flex flex-col flex-1">
             <div class="flex-1">
               <h3 class="font-bold text-lg">${item.name}</h3>
             </div>
             <div class="mt-4 menu-price">฿${item.price}</div>
             ${btnState}
          </div>
        </div>
      `;
        }).join('');
    },

    addToCart(menuId) {
        const menu = getMenus().find(m => m.id === menuId);
        if (!menu || !menu.available) return;

        const existing = this.cart.find(item => item.id === menuId);
        if (existing) {
            existing.quantity += 1;
        } else {
            this.cart.push({ ...menu, quantity: 1 });
        }

        this.saveCart();
        this.updateCartBadge();
        showToast(`Added ${menu.name} to cart`);
    },

    updateCartItem(id, change) {
        const item = this.cart.find(i => i.id === id);
        if (!item) return;

        item.quantity += change;

        if (item.quantity <= 0) {
            this.cart = this.cart.filter(i => i.id !== id);
        }

        this.saveCart();
        this.updateCartBadge();
        this.renderCartContent();
    },

    saveCart() {
        localStorage.setItem(STORAGE_KEY_CART, JSON.stringify(this.cart));
    },

    updateCartBadge() {
        const badge = document.getElementById('cart-badge');
        if (!badge) return;

        const count = this.cart.reduce((sum, item) => sum + item.quantity, 0);
        badge.innerText = count;
        badge.classList.toggle('hidden', count === 0);
    },

    getCartTotal() {
        return this.cart.reduce((sum, item) => sum + (item.price * item.quantity), 0);
    },

    renderCartContent() {
        const emptyState = document.getElementById('cart-empty-state');
        const contentArea = document.getElementById('cart-content');
        const itemsContainer = document.getElementById('cart-items-container');
        const subtotalEl = document.getElementById('cart-subtotal');
        const totalEl = document.getElementById('cart-total');

        if (this.cart.length === 0) {
            emptyState.classList.remove('hidden');
            contentArea.classList.add('hidden');
            return;
        }

        emptyState.classList.add('hidden');
        contentArea.classList.remove('hidden');
        contentArea.style.display = 'grid'; // Grid override from Tailwind hidden wrapper

        itemsContainer.innerHTML = this.cart.map(item => `
      <div class="cart-item-row">
        <img src="${item.image_base64}" class="cart-item-img" alt="${item.name}">
        <div class="flex-1">
          <h4 class="font-bold">${item.name}</h4>
          <div class="text-primary font-bold mt-1">฿${item.price}</div>
        </div>
        <div class="qty-control">
          <button class="qty-btn" onclick="app.customer.updateCartItem('${item.id}', -1)">-</button>
          <span class="qty-val">${item.quantity}</span>
          <button class="qty-btn" onclick="app.customer.updateCartItem('${item.id}', 1)">+</button>
        </div>
      </div>
    `).join('');

        const total = this.getCartTotal();
        subtotalEl.innerText = `฿${total}`;
        totalEl.innerText = `฿${total}`;
    },

    renderCheckoutSummary() {
        const list = document.getElementById('checkout-items-list');
        const totalEl = document.getElementById('checkout-total-val');
        const amountDisplay = document.getElementById('checkout-amount-display');

        if (this.cart.length === 0) {
            this.router.navigate('home');
            return;
        }

        list.innerHTML = this.cart.map(item => `
      <div class="flex justify-between items-center text-sm py-2">
        <span>${item.quantity}x ${item.name}</span>
        <span class="font-medium text-main">฿${item.price * item.quantity}</span>
      </div>
    `).join('');

        const total = this.getCartTotal();
        totalEl.innerText = `฿${total}`;
        if (amountDisplay) amountDisplay.innerText = `฿${total}`;
    },

    bindCheckoutEvents() {
        const slipInput = document.getElementById('slip-input');
        const slipPreviewArea = document.getElementById('slip-preview-area');
        const slipPreviewImg = document.getElementById('slip-preview-img');
        const slipRemoveBtn = document.getElementById('slip-remove-btn');
        const submitBtn = document.getElementById('btn-submit-order');

        let currentSlipBase64 = null;

        if (slipInput) {
            slipInput.addEventListener('change', (e) => {
                const file = e.target.files[0];
                if (file) {
                    convertImageToBase64(file, (base64) => {
                        currentSlipBase64 = base64;
                        slipPreviewImg.src = base64;
                        slipPreviewArea.classList.remove('hidden');
                    });
                }
            });

            // Makes the whole dotted box clickable
            document.getElementById('slip-upload-area').addEventListener('click', () => {
                slipInput.click();
            });
        }

        if (slipRemoveBtn) {
            slipRemoveBtn.addEventListener('click', () => {
                currentSlipBase64 = null;
                slipInput.value = '';
                slipPreviewArea.classList.add('hidden');
            });
        }

        if (submitBtn) {
            submitBtn.addEventListener('click', () => {
                const name = document.getElementById('cust-name').value.trim();
                const phone = document.getElementById('cust-phone').value.trim();
                const address = document.getElementById('cust-address').value.trim();

                if (!name || !phone || !address) {
                    return showToast('Please fill in all delivery details.', 'error');
                }
                if (!currentSlipBase64) {
                    return showToast('Please upload a payment slip.', 'error');
                }

                // Create Order Object
                const newOrder = {
                    id: generateId('ord'),
                    customer_name: name,
                    phone: phone,
                    address: address,
                    items: [...this.cart],
                    total_price: this.getCartTotal(),
                    slip_image_base64: currentSlipBase64,
                    payment_status: 'waiting_verify',
                    order_status: 'pending',
                    created_at: Date.now()
                };

                const currentOrders = getOrders();
                currentOrders.push(newOrder);
                saveOrders(currentOrders);

                // Reset
                this.cart = [];
                this.saveCart();
                this.updateCartBadge();
                currentSlipBase64 = null;
                slipPreviewArea.classList.add('hidden');
                document.getElementById('checkout-form').reset();

                showToast('Your order has been submitted. Waiting for verification.');
                setTimeout(() => this.router.navigate('home'), 2000);
            });
        }
    }
};

/* =========================================
   ADMIN PANEL LOGIC (ROLE 2)
========================================= */

app.admin = {
    isAuth: false,
    activeEditingMenuId: null,

    init() {
        this.checkAuth();
        this.bindEvents();
    },

    checkAuth() {
        const authStatus = sessionStorage.getItem('admin_auth');
        const loginView = document.getElementById('admin-login-view');
        const dashView = document.getElementById('admin-dashboard-view');

        if (authStatus === 'true') {
            this.isAuth = true;
            loginView.classList.replace('active', 'hidden');
            dashView.classList.remove('hidden');
            this.renderOrders(); // default tab
        } else {
            this.isAuth = false;
            loginView.classList.replace('hidden', 'active');
            dashView.classList.add('hidden');
        }
    },

    login(password) {
        if (password === 'admin123') {
            sessionStorage.setItem('admin_auth', 'true');
            this.checkAuth();
            showToast('Login successful');
        } else {
            showToast('Incorrect Password', 'error');
        }
    },

    logout() {
        sessionStorage.removeItem('admin_auth');
        this.checkAuth();
    },

    bindEvents() {
        const loginBtn = document.getElementById('btn-login');
        const logoutBtn = document.getElementById('btn-logout');

        if (loginBtn) {
            loginBtn.addEventListener('click', () => {
                const val = document.getElementById('admin-password').value;
                this.login(val);
            });
        }
        if (logoutBtn) {
            logoutBtn.addEventListener('click', () => this.logout());
        }

        // Tab Router
        document.querySelectorAll('.admin-nav-item').forEach(btn => {
            btn.addEventListener('click', (e) => {
                document.querySelectorAll('.admin-nav-item').forEach(b => b.classList.remove('active'));
                e.target.classList.add('active');

                const tab = e.target.dataset.tab;
                document.querySelectorAll('.admin-tab-content').forEach(c => c.classList.add('hidden'));
                document.getElementById(`tab-${tab}`).classList.remove('hidden');

                if (tab === 'orders') this.renderOrders();
                if (tab === 'menu') this.renderMenus();
            });
        });

        // Menu Form Modal Upload handler
        const menuUpload = document.getElementById('menu-image-input');
        if (menuUpload) {
            menuUpload.addEventListener('change', (e) => {
                const file = e.target.files[0];
                if (file) {
                    convertImageToBase64(file, (base64) => {
                        document.getElementById('menu-image-base64').value = base64;
                        const preview = document.getElementById('menu-image-preview');
                        preview.src = base64;
                        preview.classList.remove('hidden');
                    });
                }
            });
        }

        // Menu Form Submit
        const menuForm = document.getElementById('menu-form');
        if (menuForm) {
            menuForm.addEventListener('submit', (e) => {
                e.preventDefault();
                this.saveMenuForm();
            });
        }
    },

    // ---- ORDERS MAGAMENT ----

    renderOrders() {
        const tbody = document.getElementById('admin-orders-tbody');
        if (!tbody) return;

        const orders = getOrders().sort((a, b) => b.created_at - a.created_at);

        tbody.innerHTML = orders.map(ord => {
            const date = new Date(ord.created_at).toLocaleString();
            const statusBadge = ord.order_status === 'completed' ? 'badge-success'
                : ord.order_status === 'cancelled' ? 'badge-danger'
                    : 'badge-warning';

            return `
        <tr>
          <td>
             <div class="font-medium">#${ord.id.substring(4, 12).toUpperCase()}</div>
             <div class="text-xs text-muted mt-1">${date}</div>
          </td>
          <td>
            <div class="font-medium">${ord.customer_name}</div>
            <div class="text-sm mt-1">${ord.phone}</div>
            <div class="text-xs text-muted mt-1" style="max-width:200px; white-space:nowrap; overflow:hidden; text-overflow:ellipsis;">${ord.address}</div>
          </td>
          <td>
            <div class="text-sm font-medium">${ord.items.length} items</div>
          </td>
          <td class="font-bold text-primary">฿${ord.total_price}</td>
          <td>
             <div class="flex flex-col gap-1 items-start">
               <span class="badge ${statusBadge}">${ord.order_status}</span>
               <span class="badge ${ord.payment_status === 'paid' ? 'badge-success' : 'badge-info'} text-xs">${ord.payment_status}</span>
             </div>
          </td>
          <td class="text-right">
             <button class="btn btn-secondary text-sm mb-1 px-3 py-1" onclick="app.admin.viewSlip('${ord.slip_image_base64}')">View Slip</button>
             <select class="text-sm mt-1 p-1 rounded border border-gray-200" style="padding: 4px; max-width: 120px; text-transform: capitalize;" onchange="app.admin.updateOrderStatus('${ord.id}', this.value)">
               <option disabled selected>Update Status</option>
               <option value="paid_pending">Mark Paid, Pending Doc</option>
               <option value="completed">Complete Order</option>
               <option value="cancelled">Cancel Order</option>
             </select>
          </td>
        </tr>
      `;
        }).join('');

        if (orders.length === 0) {
            tbody.innerHTML = `<tr><td colspan="6" class="text-center p-8 text-muted">No orders found.</td></tr>`;
        }
    },

    updateOrderStatus(id, actionCode) {
        const orders = getOrders();
        const target = orders.find(o => o.id === id);
        if (!target) return;

        if (actionCode === 'paid_pending') {
            target.payment_status = 'paid';
            target.order_status = 'pending';
        } else if (actionCode === 'completed') {
            target.payment_status = 'paid';
            target.order_status = 'completed';
        } else if (actionCode === 'cancelled') {
            target.order_status = 'cancelled';
        }

        saveOrders(orders);
        this.renderOrders();
        showToast(`Order status updated`);
    },

    viewSlip(base64) {
        const modal = document.getElementById('modal-slip');
        const img = document.getElementById('modal-slip-img');
        img.src = base64;
        modal.classList.add('active');
    },

    closeModals() {
        document.querySelectorAll('.modal-overlay').forEach(m => m.classList.remove('active'));
    },

    // ---- MENU MAGAMENT ----

    renderMenus() {
        const tbody = document.getElementById('admin-menu-tbody');
        if (!tbody) return;

        const menus = getMenus();
        tbody.innerHTML = menus.map(m => `
      <tr>
        <td>
           <img src="${m.image_base64}" style="width: 50px; height: 50px; border-radius: 8px; object-fit: cover;">
        </td>
        <td class="font-medium">${m.name}</td>
        <td class="font-medium text-primary">฿${m.price}</td>
        <td>
           <span class="badge ${m.available ? 'badge-success' : 'badge-neutral'}">${m.available ? 'Available' : 'Disabled'}</span>
        </td>
        <td class="text-right">
           <button class="btn btn-secondary text-sm px-3 py-1 mr-1" onclick="app.admin.toggleMenuStatus('${m.id}')">Toggle</button>
           <button class="btn btn-danger text-sm px-3 py-1" onclick="app.admin.deleteMenu('${m.id}')">Delete</button>
        </td>
      </tr>
    `).join('');
    },

    openMenuModal() {
        this.activeEditingMenuId = null;
        document.getElementById('menu-form').reset();
        document.getElementById('menu-image-base64').value = '';
        document.getElementById('menu-image-preview').classList.add('hidden');
        document.getElementById('modal-menu').classList.add('active');
    },

    saveMenuForm() {
        const name = document.getElementById('menu-name').value.trim();
        const price = parseInt(document.getElementById('menu-price').value, 10);
        const available = document.getElementById('menu-available').checked;
        let base64 = document.getElementById('menu-image-base64').value;

        if (!base64 && !this.activeEditingMenuId) {
            return showToast('Please upload an image for the new menu', 'error');
        }

        // Default placeholder if none selected on edit
        if (!base64) base64 = 'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?w=400&q=80';

        const menus = getMenus();

        if (this.activeEditingMenuId) {
            // Edit mode logic goes here if implemented
        } else {
            // Add mode
            menus.push({
                id: generateId('menu'),
                name,
                price,
                image_base64: base64,
                available,
                created_at: Date.now()
            });
            showToast('Menu Item Added');
        }

        saveMenus(menus);
        this.closeModals();
        this.renderMenus();
    },

    deleteMenu(id) {
        if (!confirm('Are you sure you want to delete this menu item?')) return;

        let menus = getMenus();
        menus = menus.filter(m => m.id !== id);
        saveMenus(menus);
        this.renderMenus();
        showToast('Menu deleted', 'success');
    },

    toggleMenuStatus(id) {
        let menus = getMenus();
        const idx = menus.findIndex(m => m.id === id);
        if (idx > -1) {
            menus[idx].available = !menus[idx].available;
            saveMenus(menus);
            this.renderMenus();
            showToast(`Menu changed to ${menus[idx].available ? 'Available' : 'Disabled'}`);
        }
    }

};

/* =========================================
   INITIALIZATION
========================================= */

document.addEventListener('DOMContentLoaded', () => {
    app.init();
});
