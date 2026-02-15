// --- KONFIGURACJA SUPABASE ---
const SUPABASE_URL = '<PLACEHOLDER>';
const SUPABASE_KEY = '<PLACEHOLDER>';


// Inicjalizacja Supabase
const supabaseClient = window.supabase.createClient(SUPABASE_URL, SUPABASE_KEY);

// Zmienne globalne
let allProducts = [];
let currentProductId = null;
let cart = [];
let activeCategory = 'all';
let chatHistory = []; 

// --- INITIALIZATION ---
window.onload = async () => {
    // 1. Age gate
    if (localStorage.getItem('ageConfirmedPL')) {
        const verifyModal = document.getElementById('age-verify');
        if (verifyModal) verifyModal.style.display = 'none';
    }

    // 2. Check user
    await checkUser();

    // 3. Load products
    await fetchProducts();
    setupFilters();
    loadCart();
};

// WERYFIKACJA WIEKU
function confirmAge() {
    localStorage.setItem('ageConfirmedPL', 'true');
    document.getElementById('age-verify').style.display = 'none';
}

// PRODUKTY 
async function fetchProducts() {
    const grid = document.getElementById('product-grid');
    grid.innerHTML = '<p class="text-white text-center w-full col-span-4">Ładowanie produktów...</p>';

    // Pobieramy produkty z widoku
    const { data, error } = await supabaseClient.from('products_with_ratings').select('*');

    if (error) {
        console.error('Błąd:', error);
        grid.innerHTML = '<p class="text-red-500 text-center w-full col-span-4">Wystąpił błąd pobierania danych.</p>';
        return;
    }

    allProducts = data;
    renderProducts(allProducts);
}

function renderProducts(products) {
    const grid = document.getElementById('product-grid');
    grid.innerHTML = ''; 

    if (!products || products.length === 0) {
        grid.innerHTML = '<p class="text-gray-400 text-center w-full">Brak produktów.</p>';
        return;
    }

    products.forEach(product => {
        const card = document.createElement('div');
        card.className = 'group relative bg-white/5 backdrop-blur-sm rounded-2xl overflow-hidden border border-white/10 hover:border-brand/50 transition-all duration-300 hover:shadow-neon hover:-translate-y-2';
        
        const displayRating = product.average_rating ? Number(product.average_rating).toFixed(1) : '0.0';

        card.innerHTML = `
            <div class="relative h-72 overflow-hidden bg-black/40">
                <img src="${product.image}" alt="${product.name}" class="w-full h-full object-cover group-hover:scale-110 transition duration-700">
                <div class="absolute top-3 right-3 bg-black/70 backdrop-blur-md px-3 py-1 rounded-full text-xs text-yellow-400 font-bold border border-white/10 flex items-center gap-1">★ ${displayRating}</div>
                <div class="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition duration-300 flex items-center justify-center">
                     <button onclick="addToCart(${product.id})" class="bg-brand text-white px-6 py-2 rounded-full font-bold transform translate-y-4 group-hover:translate-y-0 transition duration-300 shadow-lg">+ Do koszyka</button>
                </div>
            </div>
            <div class="p-6">
                <p class="text-[10px] text-brand uppercase font-bold tracking-[0.15em] mb-2 opacity-80">${product.category}</p>
                <h3 class="text-xl font-bold mb-2 text-white group-hover:text-brand transition">${product.name}</h3>
                <div class="flex justify-between items-end mt-4">
                    <div class="flex flex-col">
                        <span class="text-gray-400 text-xs line-through">${(product.price * 1.2).toFixed(2)} zł</span>
                        <span class="text-2xl font-bold text-white">${product.price.toFixed(2)} zł</span>
                    </div>
                </div>
                <button onclick="openProductDetails(${product.id})" class="mt-5 w-full py-2 rounded-lg border border-white/10 hover:bg-white/5 text-sm text-gray-400 hover:text-white transition flex justify-between items-center px-4">
                    <span>Opinie</span><span class="text-brand">➜</span>
                </button>
            </div>
        `;
        grid.appendChild(card);
    });
}

// KOSZYK 
function loadCart() {
    const savedCart = localStorage.getItem('vapeCart');
    if (savedCart) { cart = JSON.parse(savedCart); updateCartUI(); }
}

function saveCart() { localStorage.setItem('vapeCart', JSON.stringify(cart)); }

function toggleCart() {
    const sidebar = document.getElementById('cart-sidebar');
    if (sidebar.classList.contains('translate-x-full')) sidebar.classList.remove('translate-x-full');
    else sidebar.classList.add('translate-x-full');
}

function addToCart(productId) {
    const product = allProducts.find(p => p.id === productId);
    const existingItem = cart.find(item => item.id === productId);

    if (existingItem) existingItem.quantity++;
    else cart.push({ id: product.id, name: product.name, price: product.price, image: product.image, quantity: 1 });

    saveCart();
    updateCartUI();
    document.getElementById('cart-sidebar').classList.remove('translate-x-full');
}

function removeFromCart(productId) {
    cart = cart.filter(item => item.id !== productId);
    saveCart();
    updateCartUI();
}

function changeQuantity(productId, change) {
    const item = cart.find(item => item.id === productId);
    if (item) {
        item.quantity += change;
        if (item.quantity <= 0) removeFromCart(productId);
        else { saveCart(); updateCartUI(); }
    }
}

function updateCartUI() {
    const container = document.getElementById('cart-items-container');
    const totalEl = document.getElementById('cart-total');
    const badge = document.getElementById('cart-badge');
    const headerCount = document.getElementById('cart-count-header');
    let total = 0; let count = 0;

    container.innerHTML = '';

    cart.forEach(item => {
        total += item.price * item.quantity;
        count += item.quantity;
        const el = document.createElement('div');
        el.className = "flex gap-4 bg-white/5 p-3 rounded-xl border border-white/5 items-center";
        el.innerHTML = `
            <img src="${item.image}" class="w-16 h-16 object-cover rounded-lg">
            <div class="flex-1">
                <h4 class="text-sm font-bold text-white line-clamp-1">${item.name}</h4>
                <p class="text-brand text-sm">${item.price.toFixed(2)} zł</p>
                <div class="flex items-center gap-3 mt-2">
                    <button onclick="changeQuantity(${item.id}, -1)" class="w-6 h-6 rounded bg-white/10 text-xs">-</button>
                    <span class="text-sm font-medium w-4 text-center">${item.quantity}</span>
                    <button onclick="changeQuantity(${item.id}, 1)" class="w-6 h-6 rounded bg-white/10 text-xs">+</button>
                </div>
            </div>
            <button onclick="removeFromCart(${item.id})" class="text-gray-500 hover:text-red-500 px-2">✕</button>
        `;
        container.appendChild(el);
    });

    if (cart.length === 0) {
        container.innerHTML = '<div class="text-center text-gray-500 mt-10"><p>Koszyk jest pusty</p><button onclick="toggleCart()" class="text-brand hover:underline mt-2 text-sm">Wróć do sklepu</button></div>';
        badge.classList.add('opacity-0');
    } else {
        badge.classList.remove('opacity-0');
        badge.innerText = count;
    }
    totalEl.innerText = total.toFixed(2) + ' zł';
    headerCount.innerText = `(${count})`;
}

async function checkout() {
    if (cart.length === 0) return;
    
    // 1. Sprawdzamy autoryzację
    const { data: { user } } = await supabaseClient.auth.getUser();
    if (!user) { 
        alert("Musisz się zalogować, aby dokonać rezerwacji!"); 
        openLogin(); 
        return; 
    }

    const totalAmount = document.getElementById('cart-total').innerText;

    if(confirm(`Potwierdzasz rezerwację produktów na kwotę ${totalAmount}? Płatność przy odbiorze.`)) {
        
        // 2. Dane zamówienia
        const orderData = {
            user_email: user.email,
            total_price: parseFloat(totalAmount),
            items: cart, 
            status: 'Oczekuje na odbiór'
        };

        // 3. Wysyłamy do Supabase
        const { error } = await supabaseClient.from('orders').insert(orderData);

        if (error) {
            console.error('Błąd zamówienia:', error);
            alert("Wystąpił błąd podczas rezerwacji. Spróbuj ponownie.");
        } else {
            alert("Dziękujemy! Towar został zarezerwowany. Zapraszamy po odbiór.");
            cart = []; 
            saveCart(); 
            updateCartUI(); 
            toggleCart();
            
            // Odśwież historię zamówień
            await loadOrders(); 
        }
    }
}

// FILTRY 
function setupFilters() {
    document.getElementById('search-input').addEventListener('input', applyFilters);
    document.getElementById('sort-select').addEventListener('change', applyFilters);
}

function filterByCategory(category) {
    activeCategory = category;
    document.querySelectorAll('.filter-btn').forEach(btn => {
        btn.className = "filter-btn bg-transparent border border-white/10 hover:border-brand text-gray-400 hover:text-white px-5 py-2 rounded-lg text-sm font-medium whitespace-nowrap transition";
        if (btn.getAttribute('onclick').includes(category)) {
             btn.className = "filter-btn active bg-brand text-white px-5 py-2 rounded-lg text-sm font-medium whitespace-nowrap transition shadow-neon";
        }
    });
    applyFilters();
}

function applyFilters() {
    let result = [...allProducts];
    if (activeCategory !== 'all') result = result.filter(p => p.category.toLowerCase().includes(activeCategory));
    
    const query = document.getElementById('search-input').value.toLowerCase();
    if (query) result = result.filter(p => p.name.toLowerCase().includes(query) || p.category.toLowerCase().includes(query));

    const sortValue = document.getElementById('sort-select').value;
    if (sortValue === 'price-asc') result.sort((a, b) => a.price - b.price);
    else if (sortValue === 'price-desc') result.sort((a, b) => b.price - a.price);
    else if (sortValue === 'rating') result.sort((a, b) => (b.average_rating || 0) - (a.average_rating || 0));

    renderProducts(result);
}

// AUTORYZACJA 
const loginModal = document.getElementById('login-modal');
function openLogin() { loginModal.classList.remove('hidden'); }
function closeLogin() { loginModal.classList.add('hidden'); }

async function handleLogin() {
    const email = document.getElementById('email').value;
    const password = document.getElementById('password').value;
    const { data, error } = await supabaseClient.auth.signInWithPassword({ email, password });
    
    if (error) { 
        document.getElementById('login-error').innerText = "Błąd: " + error.message; 
        document.getElementById('login-error').classList.remove('hidden'); 
    } else { 
        closeLogin(); 
        alert("Zalogowano pomyślnie!"); 
        updateUserUI(data.user); 
        window.location.reload(); 
    }
}

async function handleRegister() {
    const email = document.getElementById('email').value;
    const password = document.getElementById('password').value;
    const { data, error } = await supabaseClient.auth.signUp({ email, password });
    
    if (error) { 
        document.getElementById('login-error').innerText = "Błąd: " + error.message; 
        document.getElementById('login-error').classList.remove('hidden'); 
    } else { 
        document.getElementById('login-success').innerText = "Sprawdź email, aby potwierdzić konto!"; 
        document.getElementById('login-success').classList.remove('hidden'); 
    }
}

async function handleLogout() { 
    await supabaseClient.auth.signOut(); 
    window.location.reload(); 
}

async function checkUser() { 
    const { data: { user } } = await supabaseClient.auth.getUser(); 
    if (user) {
        updateUserUI(user);
        loadOrders();
    }
}

function updateUserUI(user) {
    const authContainer = document.getElementById('auth-container');
    if (user) {
        authContainer.innerHTML = `<button onclick="navigateTo('profile')" class="flex items-center gap-2 bg-white/10 hover:bg-white/20 border border-white/5 px-4 py-2 rounded-full transition text-sm font-medium"><span>👤</span><span class="hidden md:inline">Profil</span></button>`;
        const emailField = document.getElementById('profile-email');
        if (emailField) emailField.innerText = user.email;
    } else {
        authContainer.innerHTML = `<button onclick="openLogin()" class="bg-white/10 hover:bg-white/20 border border-white/5 px-6 py-2 rounded-full transition text-sm font-medium">Zaloguj</button>`;
    }
}

async function changePassword() {
    const newPass = document.getElementById('new-password').value;
    if (newPass.length < 6) { alert("Hasło min. 6 znaków"); return; }
    const { error } = await supabaseClient.auth.updateUser({ password: newPass });
    if (error) alert("Błąd: " + error.message); else { alert("Hasło zmienione!"); document.getElementById('new-password').value = ''; }
}

// NAWIGACJA SPA 
function navigateTo(pageName) {
    const header = document.querySelector('header');
    const main = document.querySelector('main');
    const extra = document.getElementById('extra-pages');
    
    document.querySelectorAll('.page-section').forEach(sec => sec.classList.add('hidden'));

    if (pageName === 'home') {
        header.classList.remove('hidden');
        main.classList.remove('hidden');
        extra.classList.add('hidden');
    } else {
        header.classList.add('hidden');
        main.classList.add('hidden');
        extra.classList.remove('hidden');
        const target = document.getElementById(`page-${pageName}`);
        if (target) target.classList.remove('hidden');
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
}

// OPINIE
async function openProductDetails(productId) {
    currentProductId = productId;
    const modal = document.getElementById('product-modal');
    const product = allProducts.find(p => p.id === productId);
    
    document.getElementById('modal-title').innerText = product.name;
    document.getElementById('modal-price').innerText = product.price.toFixed(2) + ' zł';
    document.getElementById('modal-img').src = product.image;
    

    const descriptionEl = document.getElementById('modal-description');
    
    descriptionEl.innerText = product.description ? product.description : "Brak szczegółowego opisu dla tego produktu.";

    document.getElementById('modal-rating-display').innerHTML = '';

    modal.classList.remove('hidden');
    
    checkUserForReview();
    await loadReviews(productId);
}
function closeProductModal() { document.getElementById('product-modal').classList.add('hidden'); }

async function checkUserForReview() {
    const { data: { user } } = await supabaseClient.auth.getUser();
    const form = document.getElementById('review-form-container');
    const warning = document.getElementById('login-to-review');
    if (user) { form.classList.remove('hidden'); warning.classList.add('hidden'); }
    else { form.classList.add('hidden'); warning.classList.remove('hidden'); }
}

function updateModalAverageRating(average, count = 0) {
    const el = document.getElementById('modal-rating-display');
    if (!el) return;
    if (average === null) el.innerHTML = `<span class="text-gray-500 text-sm">Brak ocen</span>`;
    else el.innerHTML = `<span class="text-yellow-400 text-xl font-bold">★ ${average.toFixed(1)}</span><span class="text-gray-400 text-sm ml-2">(${count} opinii)</span>`;
}

async function loadReviews(productId) {
    const list = document.getElementById('reviews-list');
    list.innerHTML = '<p class="text-gray-500 text-center">Ładowanie...</p>';
    
    const { data: reviews, error } = await supabaseClient.from('reviews').select('*').eq('product_id', productId).order('created_at', { ascending: false });

    if (error) { console.error(error); return; }
    list.innerHTML = '';
    
    if (!reviews || reviews.length === 0) {
        list.innerHTML = '<p class="text-gray-500 text-center mt-10">Brak opinii. Bądź pierwszy!</p>';
        updateModalAverageRating(null);
        return;
    }

    const total = reviews.reduce((sum, r) => sum + Number(r.rating), 0);
    updateModalAverageRating(total / reviews.length, reviews.length);

    reviews.forEach(review => {
        const item = document.createElement('div');
        item.className = "bg-black/40 p-4 rounded-xl border border-white/5";
        item.innerHTML = `
            <div class="flex justify-between items-start mb-1"><span class="text-xs text-brand font-bold">${review.user_email}</span><span class="text-xs text-gray-500">${new Date(review.created_at).toLocaleDateString()}</span></div>
            <div class="text-yellow-400 text-sm mb-2 tracking-widest">${'⭐'.repeat(Number(review.rating))}</div>
            <p class="text-sm text-gray-300">${review.content}</p>
        `;
        list.appendChild(item);
    });
}

async function submitReview() {
    const text = document.getElementById('new-review-text').value;
    const rating = document.getElementById('new-rating').value;
    
    if (!text) { alert("Wpisz treść!"); return; }

    const { data: { user } } = await supabaseClient.auth.getUser();
    if (!user) { alert("Zaloguj się!"); return; }

    const { data: existing } = await supabaseClient.from('reviews')
        .select('id')
        .eq('product_id', currentProductId)
        .eq('user_email', user.email);
        
    let errorOp;

    if (existing && existing.length > 0) {
        if(!confirm("Już oceniałeś ten produkt. Zaktualizować opinię?")) return;
        
        const { error } = await supabaseClient.from('reviews')
            .update({ 
                rating: parseInt(rating), 
                content: text 
            })
            .eq('id', existing[0].id);
        errorOp = error;
    } else {
        const { error } = await supabaseClient.from('reviews')
            .insert({ 
                product_id: currentProductId, 
                user_email: user.email, 
                rating: parseInt(rating), 
                content: text 
            });
        errorOp = error;
    }

    if (errorOp) { alert("Błąd: " + errorOp.message); return; }

    document.getElementById('new-review-text').value = '';
    await loadReviews(currentProductId);
    await fetchProducts();
    
    alert("Dziękujemy za opinię!");
}

// UTILS 
function subscribeNewsletter() {
    const inp = document.getElementById('newsletter-email');
    if(inp.value.includes('@')) { alert("Dziękujemy!"); inp.value = ''; } else alert("Błędny email");
}

window.addEventListener('scroll', () => {
    const btn = document.getElementById('scroll-top-btn');
    if (window.scrollY > 300) btn.classList.remove('opacity-0', 'invisible');
    else btn.classList.add('opacity-0', 'invisible');
});


//  AI CHAT LOGIC (SECURED VIA SUPABASE EDGE FUNCTION)
function toggleAIChat() {
    const chatWindow = document.getElementById('ai-chat-window');
    if (chatWindow.classList.contains('scale-0')) {
        chatWindow.classList.remove('scale-0', 'opacity-0', 'invisible');
        setTimeout(() => document.getElementById('chat-input').focus(), 300);
    } else {
        chatWindow.classList.add('scale-0', 'opacity-0', 'invisible');
    }
}

async function handleChatSubmit(e) {
    e.preventDefault();
    const input = document.getElementById('chat-input');
    const text = input.value.trim();
    if (!text) return;

    addMessageToChat(text, 'user');
    chatHistory.push({ sender: 'user', text: text }); 
    
    input.value = '';
    showTyping(true);

    try {
        const reply = await fetchGeminiResponse(text);
        
        showTyping(false);
        addMessageToChat(reply, 'bot');
        chatHistory.push({ sender: 'bot', text: reply }); 

    } catch (err) {
        console.error(err);
        showTyping(false);
        addMessageToChat("Błąd systemu.", 'bot');
    }
}

async function fetchGeminiResponse(userMessage) {
    // A. Kontekst towarów
    let productsContext = "Brak produktów w bazie.";
    if (allProducts && allProducts.length > 0) {
        productsContext = allProducts.map(p => {
            const stan = p.stock !== undefined ? p.stock : 'nieznany';
            const dostepnosc = (p.stock > 0) ? `Dostępny (${stan} szt.)` : "BRAK TOWARU";
            return `- ${p.name} (Kategoria: ${p.category}): Cena ${p.price} zł | Status: ${dostepnosc}`;
        }).join('\n');
    }

    // B. Historia czatu
    let historyText = "";
    chatHistory.forEach(msg => {
        const role = msg.sender === 'user' ? 'Klient' : 'Sprzedawca';
        historyText += `${role}: ${msg.text}\n`;
    });

    // C. Instrukcja
    const systemInstruction = `
Jesteś sprzedawcą w sklepie VapeStore. Twoim celem jest sprzedaż produktów z listy poniżej.

BAZA PRODUKTÓW I ICH STATUS:
${productsContext}

ZASADY:
1. Sprawdzaj pole "Status" przy każdym produkcie.
2. Jeśli produkt ma status "BRAK TOWARU" lub stan wynosi 0, poinformuj klienta, że produkt jest obecnie niedostępny i zaproponuj coś innego z tej samej kategorii.
3. Nigdy nie wymyślaj, że produkt jest dostępny, jeśli lista mówi co innego.
4. Podawaj ceny dokładnie tak, jak są na liście.
5. Bądź uprzejmy, krótki i konkretny.
6. Pamiętaj o kontekście rozmowy (poniżej).
`;

    // D. Prompt
    const fullPrompt = `${systemInstruction}

HISTORIA ROZMOWY:
${historyText}

OBECNE PYTANIE KLIENTA:
${userMessage}
`;

    try {
        // WYWOŁANIE SUPABASE EDGE FUNCTION
        // Upewnij się, że funkcja nazywa się "gemini-chat" w panelu Supabase
        const { data, error } = await supabaseClient.functions.invoke('gemini-chat', {
            body: { prompt: fullPrompt }
        });

        if (error) {
            console.error('Supabase function error:', error);
            return "Przepraszam, mam chwilowe problemy z połączeniem z serwerem asystenta.";
        }

        // Parsowanie odpowiedzi (zakładając, że funkcja zwraca strukturę Google)
        if (data && data.candidates && data.candidates[0].content) {
            return data.candidates[0].content.parts[0].text;
        } else if (data && data.error) {
             console.error('AI Error:', data.error);
             return "Wystąpił błąd po stronie AI.";
        } else {
            console.error('Unknown response format:', data);
            return "Błąd przetwarzania odpowiedzi.";
        }
    } catch (e) {
        console.error("Network/Client Error:", e);
        return "Błąd połączenia z siecią.";
    }
}

function addMessageToChat(text, sender) {
    const chatContainer = document.getElementById('chat-messages');
    const msgDiv = document.createElement('div');
    
    // Formatowanie Markdown (proste)
    const formattedText = text.replace(/\*\*(.*?)\*\*/g, '<b>$1</b>');

    if (sender === 'user') {
        msgDiv.className = "flex flex-col gap-1 items-end fade-in-up";
        msgDiv.innerHTML = `<div class="bg-brand text-white px-4 py-2 rounded-2xl rounded-tr-none text-sm max-w-[85%] shadow-neon">${formattedText}</div>`;
    } else {
        msgDiv.className = "flex flex-col gap-1 items-start fade-in-up";
        msgDiv.innerHTML = `<div class="bg-white/10 text-gray-200 px-4 py-2 rounded-2xl rounded-tl-none text-sm max-w-[85%] border border-white/5 leading-relaxed">${formattedText}</div><span class="text-[10px] text-gray-600 ml-1">AI Bot</span>`;
    }
    chatContainer.appendChild(msgDiv);
    chatContainer.scrollTop = chatContainer.scrollHeight;
}

function showTyping(show) {
    const indicator = document.getElementById('typing-indicator');
    const chatContainer = document.getElementById('chat-messages');
    if (show) { indicator.classList.remove('hidden'); chatContainer.scrollTop = chatContainer.scrollHeight; }
    else indicator.classList.add('hidden');
}

async function loadOrders() {
    const { data: { user } } = await supabaseClient.auth.getUser();
    if (!user) return;

    const list = document.getElementById('order-history-list');
    if (!list) return;

    list.innerHTML = '<p class="text-gray-500 text-sm">Ładowanie historii...</p>';

    // Pobieranie zamówień
    const { data: orders, error } = await supabaseClient
        .from('orders')
        .select('*')
        .eq('user_email', user.email)
        .order('created_at', { ascending: false });

    if (error) {
        console.error('Błąd historii:', error);
        list.innerHTML = '<p class="text-red-500 text-sm">Błąd ładowania.</p>';
        return;
    }

    if (!orders || orders.length === 0) {
        list.innerHTML = '<p class="text-gray-500 text-sm">Brak aktywnych rezerwacji.</p>';
        return;
    }

    // Renderowanie listy
    list.innerHTML = '';
    orders.forEach(order => {
        const date = new Date(order.created_at).toLocaleDateString();
        const itemsSummary = order.items.map(i => `${i.quantity}x ${i.name}`).join(', ');

        const itemDiv = document.createElement('div');
        itemDiv.className = "bg-black/40 p-4 rounded-xl border border-white/5 mb-3";
        itemDiv.innerHTML = `
            <div class="flex justify-between items-center mb-2">
                <span class="text-brand font-bold text-sm">#${order.id}</span>
                <span class="text-gray-500 text-xs">${date}</span>
            </div>
            <p class="text-gray-300 text-sm mb-2 line-clamp-2">${itemsSummary}</p>
            <div class="flex justify-between items-center pt-2 border-t border-white/5">
                <span class="text-white font-bold">${order.total_price.toFixed(2)} zł</span>
                <span class="text-xs px-2 py-1 rounded bg-yellow-500/20 text-yellow-400 border border-yellow-500/30">
                    ${order.status}
                </span>
            </div>
        `;
        list.appendChild(itemDiv);
    });
}