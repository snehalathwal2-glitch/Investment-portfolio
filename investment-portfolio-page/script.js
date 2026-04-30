/**
 * FinTech Portfolio Dashboard Application
 * Vanilla JS, Modular, ES6+
 */

document.addEventListener('DOMContentLoaded', () => {
    // --- Initialize Lucide Icons ---
    lucide.createIcons();

    // --- State Management ---
    let defaultPortfolio = [
        { id: '1', name: 'AAPL', type: 'Stock', investedAmount: 5000, currentValue: 6500, date: '2023-01-15' },
        { id: '2', name: 'BTC', type: 'Crypto', investedAmount: 3000, currentValue: 8000, date: '2023-03-10' },
        { id: '3', name: 'Vanguard 500', type: 'Mutual Fund', investedAmount: 10000, currentValue: 11200, date: '2022-11-05' },
        { id: '4', name: 'QQQ', type: 'ETF', investedAmount: 4000, currentValue: 4800, date: '2023-06-20' },
        { id: '5', name: 'ETH', type: 'Crypto', investedAmount: 2000, currentValue: 1800, date: '2023-08-15' },
        { id: '6', name: 'TSLA', type: 'Stock', investedAmount: 3500, currentValue: 2900, date: '2023-09-01' },
        { id: '7', name: 'MSFT', type: 'Stock', investedAmount: 6000, currentValue: 7200, date: '2023-02-14' },
        { id: '8', name: 'Gold', type: 'Other', investedAmount: 1500, currentValue: 1650, date: '2023-05-11' },
        { id: '9', name: 'NVDA', type: 'Stock', investedAmount: 2000, currentValue: 4500, date: '2022-12-01' },
        { id: '10', name: 'AMZN', type: 'Stock', investedAmount: 4500, currentValue: 5200, date: '2023-04-12' }
    ];
    let portfolio = JSON.parse(localStorage.getItem('portfolio'));
    if (!portfolio || portfolio.length === 0) {
        portfolio = defaultPortfolio;
        localStorage.setItem('portfolio', JSON.stringify(portfolio));
    }
    let editingId = null;

    // --- DOM Elements ---
    const DOM = {
        loading: document.getElementById('loadingScreen'),
        themeToggle: document.getElementById('themeToggleBtn'),
        themeIcon: document.getElementById('themeIcon'),
        
        // Sidebar
        sidebar: document.getElementById('sidebar'),
        openSidebarBtn: document.getElementById('openSidebarBtn'),
        closeSidebarBtn: document.getElementById('closeSidebarBtn'),
        
        // Summary
        totalInvested: document.getElementById('totalInvested'),
        currentValue: document.getElementById('currentValue'),
        totalProfitLoss: document.getElementById('totalProfitLoss'),
        bestAsset: document.getElementById('bestAsset'),
        
        // Table & Controls
        tableBody: document.getElementById('portfolioBody'),
        emptyState: document.getElementById('emptyState'),
        searchInput: document.getElementById('searchInput'),
        filterType: document.getElementById('filterType'),
        sortType: document.getElementById('sortType'),
        
        // Modals
        modalOverlay: document.getElementById('investmentModal'),
        form: document.getElementById('investmentForm'),
        modalTitle: document.getElementById('modalTitle'),
        closeModalBtns: document.querySelectorAll('.close-modal'),
        addBtn: document.getElementById('addInvestmentBtn'),
        
        // Form Inputs
        assetId: document.getElementById('assetId'),
        assetName: document.getElementById('assetName'),
        assetType: document.getElementById('assetType'),
        investedAmount: document.getElementById('investedAmount'),
        currentValueInput: document.getElementById('currentValueInput'),
        investmentDate: document.getElementById('investmentDate'),

        // Delete Modal
        deleteModal: document.getElementById('deleteModal'),
        deleteAssetName: document.getElementById('deleteAssetName'),
        confirmDeleteBtn: document.getElementById('confirmDeleteBtn'),
        cancelDeleteBtn: document.getElementById('cancelDeleteBtn'),

        // Data Management
        exportBtn: document.getElementById('exportBtn'),
        importInput: document.getElementById('importInput'),
        clearDataBtn: document.getElementById('clearDataBtn'),

        // Toasts
        toastContainer: document.getElementById('toastContainer')
    };

    // --- Chart Instances ---
    let allocationChartInstance = null;
    let performanceChartInstance = null;

    // --- Initialization ---
    initApp();

    function initApp() {
        // Remove loading screen after a short delay
        setTimeout(() => {
            DOM.loading.classList.add('hidden');
        }, 800);

        initTheme();
        bindEvents();
        updateDashboard();
        initChatbot();
        initMarketTicker();
    }

    // --- Theme Management ---
    function initTheme() {
        const savedTheme = localStorage.getItem('theme') || 'dark-theme';
        document.body.className = savedTheme;
        updateThemeIcon(savedTheme);
    }

    function toggleTheme() {
        const isDark = document.body.classList.contains('dark-theme');
        const newTheme = isDark ? 'light-theme' : 'dark-theme';
        
        document.body.className = newTheme;
        localStorage.setItem('theme', newTheme);
        updateThemeIcon(newTheme);
        
        // Re-render charts to match theme
        renderCharts();
    }

    function updateThemeIcon(theme) {
        if (theme === 'dark-theme') {
            DOM.themeIcon.setAttribute('data-lucide', 'sun');
        } else {
            DOM.themeIcon.setAttribute('data-lucide', 'moon');
        }
        lucide.createIcons();
    }

    // --- Event Listeners ---
    function bindEvents() {
        DOM.themeToggle.addEventListener('click', toggleTheme);
        
        // Sidebar
        DOM.openSidebarBtn.addEventListener('click', () => DOM.sidebar.classList.add('open'));
        DOM.closeSidebarBtn.addEventListener('click', () => DOM.sidebar.classList.remove('open'));

        // Form Submission
        DOM.form.addEventListener('submit', handleFormSubmit);

        // Modals
        DOM.addBtn.addEventListener('click', () => openModal());
        DOM.closeModalBtns.forEach(btn => btn.addEventListener('click', closeModal));
        DOM.cancelDeleteBtn.addEventListener('click', closeDeleteModal);

        // Filters & Search
        DOM.searchInput.addEventListener('input', debounce(() => updateDashboard(), 300));
        DOM.filterType.addEventListener('change', () => updateDashboard());
        DOM.sortType.addEventListener('change', () => updateDashboard());

        // Data Management
        DOM.exportBtn.addEventListener('click', exportJSON);
        DOM.importInput.addEventListener('change', importJSON);
        DOM.clearDataBtn.addEventListener('click', clearAllData);
    }

    // --- Core Logic ---
    function savePortfolio() {
        localStorage.setItem('portfolio', JSON.stringify(portfolio));
        updateDashboard();
    }

    function updateDashboard() {
        let displayData = filterAndSortData();
        renderTable(displayData);
        renderSummaryCards();
        renderCharts();
    }

    // --- Data Operations ---
    function handleFormSubmit(e) {
        e.preventDefault();

        const newInvestment = {
            id: editingId || Date.now().toString(),
            name: DOM.assetName.value.toUpperCase().trim(),
            type: DOM.assetType.value,
            investedAmount: parseFloat(DOM.investedAmount.value),
            currentValue: parseFloat(DOM.currentValueInput.value),
            date: DOM.investmentDate.value
        };

        if (editingId) {
            const index = portfolio.findIndex(item => item.id === editingId);
            portfolio[index] = newInvestment;
            showToast('Asset updated successfully', 'success');
        } else {
            portfolio.push(newInvestment);
            showToast('Asset added successfully', 'success');
        }

        savePortfolio();
        closeModal();
    }

    function deleteAsset(id) {
        portfolio = portfolio.filter(item => item.id !== id);
        savePortfolio();
        showToast('Asset deleted', 'success');
        closeDeleteModal();
    }

    // --- Filters & Sorting ---
    function filterAndSortData() {
        let result = [...portfolio];
        const searchTerm = DOM.searchInput.value.toLowerCase();
        const filterType = DOM.filterType.value;
        const sortType = DOM.sortType.value;

        // Search
        if (searchTerm) {
            result = result.filter(item => item.name.toLowerCase().includes(searchTerm));
        }

        // Filter
        if (filterType !== 'All') {
            result = result.filter(item => item.type === filterType);
        }

        // Sort
        result.sort((a, b) => {
            const profitA = ((a.currentValue - a.investedAmount) / a.investedAmount) * 100;
            const profitB = ((b.currentValue - b.investedAmount) / b.investedAmount) * 100;

            switch (sortType) {
                case 'date-desc': return new Date(b.date) - new Date(a.date);
                case 'date-asc': return new Date(a.date) - new Date(b.date);
                case 'value-desc': return b.currentValue - a.currentValue;
                case 'value-asc': return a.currentValue - b.currentValue;
                case 'profit-desc': return profitB - profitA;
                case 'profit-asc': return profitA - profitB;
                default: return 0;
            }
        });

        return result;
    }

    // --- Rendering UI ---
    function renderTable(data) {
        DOM.tableBody.innerHTML = '';
        
        if (data.length === 0) {
            DOM.emptyState.classList.remove('hidden');
            DOM.tableBody.parentElement.style.display = 'none';
            return;
        }

        DOM.emptyState.classList.add('hidden');
        DOM.tableBody.parentElement.style.display = 'table';

        data.forEach(item => {
            const profitLoss = item.currentValue - item.investedAmount;
            const profitLossPct = (profitLoss / item.investedAmount) * 100;
            const plClass = profitLoss >= 0 ? 'text-success' : 'text-danger';
            const plSign = profitLoss >= 0 ? '+' : '';

            const tr = document.createElement('tr');
            tr.innerHTML = `
                <td><strong>${item.name}</strong></td>
                <td><span class="type-badge">${item.type}</span></td>
                <td>${formatCurrency(item.investedAmount)}</td>
                <td>${formatCurrency(item.currentValue)}</td>
                <td class="${plClass} font-medium">${plSign}${formatCurrency(profitLoss)} (${plSign}${profitLossPct.toFixed(2)}%)</td>
                <td>${formatDate(item.date)}</td>
                <td>
                    <button class="action-btn edit" onclick="window.editAsset('${item.id}')" title="Edit">
                        <i data-lucide="edit-2" style="width:16px;"></i>
                    </button>
                    <button class="action-btn delete" onclick="window.confirmDelete('${item.id}', '${item.name}')" title="Delete">
                        <i data-lucide="trash-2" style="width:16px;"></i>
                    </button>
                </td>
            `;
            DOM.tableBody.appendChild(tr);
        });

        lucide.createIcons();
    }

    function renderSummaryCards() {
        if (portfolio.length === 0) {
            animateValue(DOM.totalInvested, 0, true);
            animateValue(DOM.currentValue, 0, true);
            DOM.totalProfitLoss.innerHTML = '$0.00 (0.00%)';
            DOM.totalProfitLoss.className = 'text-neutral';
            DOM.bestAsset.textContent = '-';
            return;
        }

        const totalInv = portfolio.reduce((sum, item) => sum + item.investedAmount, 0);
        const totalCur = portfolio.reduce((sum, item) => sum + item.currentValue, 0);
        const totalPl = totalCur - totalInv;
        const totalPlPct = (totalPl / totalInv) * 100;

        animateValue(DOM.totalInvested, totalInv, true);
        animateValue(DOM.currentValue, totalCur, true);

        const plSign = totalPl >= 0 ? '+' : '';
        const plClass = totalPl >= 0 ? 'text-success' : 'text-danger';
        DOM.totalProfitLoss.innerHTML = `${plSign}${formatCurrency(totalPl)} (${plSign}${totalPlPct.toFixed(2)}%)`;
        DOM.totalProfitLoss.className = plClass;

        // Best Asset
        const best = portfolio.reduce((max, item) => {
            const pl = (item.currentValue - item.investedAmount) / item.investedAmount;
            return pl > max.pl ? { name: item.name, pl } : max;
        }, { name: '-', pl: -Infinity });

        DOM.bestAsset.textContent = best.name !== '-' ? `${best.name} (+${(best.pl * 100).toFixed(1)}%)` : '-';
    }

    function renderCharts() {
        if (portfolio.length === 0) return;

        const isDark = document.body.classList.contains('dark-theme');
        const textColor = isDark ? '#94a3b8' : '#6b7280';
        const gridColor = isDark ? 'rgba(255,255,255,0.1)' : 'rgba(0,0,0,0.1)';

        // Prepare Data for Allocation (Pie)
        const typeGroups = {};
        portfolio.forEach(item => {
            typeGroups[item.type] = (typeGroups[item.type] || 0) + item.currentValue;
        });

        const pieLabels = Object.keys(typeGroups);
        const pieData = Object.values(typeGroups);
        const pieColors = ['#8b5cf6', '#34d399', '#f59e0b', '#ec4899', '#0ea5e9', '#6366f1', '#fb7185', '#14b8a6', '#eab308'];

        if (allocationChartInstance) allocationChartInstance.destroy();
        const ctxPie = document.getElementById('allocationChart').getContext('2d');
        allocationChartInstance = new Chart(ctxPie, {
            type: 'doughnut',
            data: {
                labels: pieLabels,
                datasets: [{
                    data: pieData,
                    backgroundColor: pieColors,
                    borderWidth: 0
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                    legend: { position: 'right', labels: { color: textColor } }
                }
            }
        });

        // Prepare Data for Performance (Bar)
        const barLabels = portfolio.map(item => item.name);
        const barData = portfolio.map(item => ((item.currentValue - item.investedAmount) / item.investedAmount) * 100);

        if (performanceChartInstance) performanceChartInstance.destroy();
        const ctxBar = document.getElementById('performanceChart').getContext('2d');
        performanceChartInstance = new Chart(ctxBar, {
            type: 'bar',
            data: {
                labels: barLabels,
                datasets: [{
                    label: 'Profit/Loss (%)',
                    data: barData,
                    backgroundColor: barData.map(val => val >= 0 ? '#34d399' : '#fb7185'),
                    borderRadius: 4
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                scales: {
                    x: { ticks: { color: textColor }, grid: { display: false } },
                    y: { ticks: { color: textColor }, grid: { color: gridColor } }
                },
                plugins: {
                    legend: { display: false }
                }
            }
        });
    }

    // --- Modal Controls ---
    function openModal(asset = null) {
        editingId = asset ? asset.id : null;
        DOM.modalTitle.textContent = asset ? 'Edit Investment' : 'Add Investment';
        
        if (asset) {
            DOM.assetName.value = asset.name;
            DOM.assetType.value = asset.type;
            DOM.investedAmount.value = asset.investedAmount;
            DOM.currentValueInput.value = asset.currentValue;
            DOM.investmentDate.value = asset.date;
        } else {
            DOM.form.reset();
            DOM.investmentDate.valueAsDate = new Date();
        }

        DOM.modalOverlay.classList.add('active');
    }

    function closeModal() {
        DOM.modalOverlay.classList.remove('active');
        DOM.form.reset();
        editingId = null;
    }

    // Expose to window for inline onclick handlers
    window.editAsset = (id) => {
        const asset = portfolio.find(item => item.id === id);
        if (asset) openModal(asset);
    };

    let itemToDelete = null;
    window.confirmDelete = (id, name) => {
        itemToDelete = id;
        DOM.deleteAssetName.textContent = name;
        DOM.deleteModal.classList.add('active');
    };

    function closeDeleteModal() {
        DOM.deleteModal.classList.remove('active');
        itemToDelete = null;
    }

    DOM.confirmDeleteBtn.addEventListener('click', () => {
        if (itemToDelete) deleteAsset(itemToDelete);
    });

    // --- Data Management Functions ---
    function exportJSON() {
        const dataStr = JSON.stringify(portfolio, null, 2);
        const dataUri = 'data:application/json;charset=utf-8,'+ encodeURIComponent(dataStr);
        const exportFileDefaultName = 'portfolio_data.json';

        const linkElement = document.createElement('a');
        linkElement.setAttribute('href', dataUri);
        linkElement.setAttribute('download', exportFileDefaultName);
        linkElement.click();
        showToast('Data exported successfully', 'success');
    }

    function importJSON(e) {
        const file = e.target.files[0];
        if (!file) return;

        const reader = new FileReader();
        reader.onload = function(event) {
            try {
                const importedData = JSON.parse(event.target.result);
                if (Array.isArray(importedData)) {
                    portfolio = importedData;
                    savePortfolio();
                    showToast('Data imported successfully', 'success');
                } else {
                    showToast('Invalid JSON structure', 'error');
                }
            } catch (err) {
                showToast('Failed to parse JSON', 'error');
            }
        };
        reader.readAsText(file);
        e.target.value = ''; // Reset input
    }

    function clearAllData() {
        if(confirm("Are you sure you want to clear all data? This cannot be undone.")) {
            portfolio = [];
            savePortfolio();
            showToast('All data cleared', 'success');
        }
    }

    // --- Utilities ---
    function formatCurrency(num) {
        return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(num);
    }

    function formatDate(dateString) {
        return new Intl.DateTimeFormat('en-US', { year: 'numeric', month: 'short', day: 'numeric' }).format(new Date(dateString));
    }

    function debounce(func, timeout = 300) {
        let timer;
        return (...args) => {
            clearTimeout(timer);
            timer = setTimeout(() => { func.apply(this, args); }, timeout);
        };
    }

    function showToast(message, type = 'success') {
        const toast = document.createElement('div');
        toast.className = `toast ${type}`;
        const icon = type === 'success' ? 'check-circle' : 'alert-circle';
        
        toast.innerHTML = `
            <i data-lucide="${icon}"></i>
            <span>${message}</span>
        `;
        
        DOM.toastContainer.appendChild(toast);
        lucide.createIcons();

        // Animate in
        setTimeout(() => toast.classList.add('show'), 10);

        // Remove after 3s
        setTimeout(() => {
            toast.classList.remove('show');
            setTimeout(() => toast.remove(), 300);
        }, 3000);
    }

    // Counter animation
    function animateValue(obj, end, isCurrency = false) {
        // Simplified approach for immediate update to avoid complex state tracking
        obj.innerHTML = isCurrency ? formatCurrency(end) : end;
    }

    // --- Chatbot Logic ---
    function initChatbot() {
        const chatbotToggleBtn = document.getElementById('chatbotToggleBtn');
        const chatbotWindow = document.getElementById('chatbotWindow');
        const chatbotCloseBtn = document.getElementById('chatbotCloseBtn');
        const chatbotSendBtn = document.getElementById('chatbotSendBtn');
        const chatbotInput = document.getElementById('chatbotInput');
        const chatbotMessages = document.getElementById('chatbotMessages');

        if (!chatbotToggleBtn || !chatbotWindow) return;

        // Toggle Chat Window
        chatbotToggleBtn.addEventListener('click', () => {
            chatbotWindow.classList.add('open');
            setTimeout(() => chatbotInput.focus(), 300);
        });

        chatbotCloseBtn.addEventListener('click', () => {
            chatbotWindow.classList.remove('open');
        });

        // Handle Send Message
        const sendMessage = () => {
            const text = chatbotInput.value.trim();
            if (!text) return;

            addMessage(text, 'user');
            chatbotInput.value = '';

            showTypingIndicator();

            setTimeout(() => {
                removeTypingIndicator();
                const botResponse = getBotResponse(text);
                addMessage(botResponse, 'bot');
            }, 1500 + Math.random() * 1000); 
        };

        chatbotSendBtn.addEventListener('click', sendMessage);
        chatbotInput.addEventListener('keypress', (e) => {
            if (e.key === 'Enter') sendMessage();
        });

        function addMessage(text, sender) {
            const messageDiv = document.createElement('div');
            messageDiv.classList.add('chat-message', sender);
            
            const bubble = document.createElement('div');
            bubble.classList.add('message-bubble');
            bubble.textContent = text;
            
            messageDiv.appendChild(bubble);
            chatbotMessages.appendChild(messageDiv);
            
            chatbotMessages.scrollTop = chatbotMessages.scrollHeight;
        }

        function showTypingIndicator() {
            const messageDiv = document.createElement('div');
            messageDiv.classList.add('chat-message', 'bot', 'typing-container');
            messageDiv.id = 'typingIndicator';
            
            const bubble = document.createElement('div');
            bubble.classList.add('message-bubble', 'typing-indicator');
            bubble.innerHTML = '<div class="typing-dot"></div><div class="typing-dot"></div><div class="typing-dot"></div>';
            
            messageDiv.appendChild(bubble);
            chatbotMessages.appendChild(messageDiv);
            chatbotMessages.scrollTop = chatbotMessages.scrollHeight;
        }

        function removeTypingIndicator() {
            const indicator = document.getElementById('typingIndicator');
            if (indicator) indicator.remove();
        }

        function getBotResponse(text) {
            text = text.toLowerCase();
            if (text.includes('portfolio') || text.includes('balance') || text.includes('value')) {
                const totalCur = portfolio.reduce((sum, item) => sum + item.currentValue, 0);
                return `Your current portfolio value is ${formatCurrency(totalCur)}. Is there a specific asset you'd like to analyze?`;
            } else if (text.includes('market') || text.includes('nifty') || text.includes('sensex')) {
                return "The market is currently showing a bullish trend. It's a good day for your allocations!";
            } else if (text.includes('hello') || text.includes('hi') || text.includes('hey')) {
                return "Hello! How can I assist you with your Aura Wealth dashboard today?";
            } else {
                return "I'm analyzing that request... Please check your portfolio table for detailed insights.";
            }
        }
    }

    // --- Market Ticker Logic ---
    function initMarketTicker() {
        const tickerContainer = document.getElementById('marketTicker');
        if (!tickerContainer) return;

        const marketData = [
            { symbol: 'SENSEX', price: 72450.32, change: 0.85 },
            { symbol: 'NIFTY 50', price: 22120.15, change: 0.72 },
            { symbol: 'AAPL', price: 178.25, change: -1.2 },
            { symbol: 'MSFT', price: 405.10, change: 1.5 },
            { symbol: 'NVDA', price: 875.20, change: 3.4 },
            { symbol: 'TSLA', price: 202.15, change: -2.1 },
            { symbol: 'AMZN', price: 145.60, change: 0.9 },
            { symbol: 'META', price: 485.30, change: 1.2 },
            { symbol: 'BTC/USD', price: 62450.00, change: 4.2 },
            { symbol: 'ETH/USD', price: 3450.75, change: 2.1 },
            { symbol: 'SOL/USD', price: 145.20, change: 5.6 },
            { symbol: 'GOLD', price: 2035.40, change: -0.5 },
            { symbol: 'SILVER', price: 24.50, change: -0.2 },
            { symbol: 'USD/INR', price: 82.94, change: 0.1 },
            { symbol: 'EUR/USD', price: 1.08, change: -0.15 }
        ];

        function renderTicker() {
            let html = '';
            // Duplicate array to make scrolling seamless
            const displayData = [...marketData, ...marketData, ...marketData];
            
            displayData.forEach(item => {
                const isPositive = item.change >= 0;
                const changeClass = isPositive ? 'success' : 'danger';
                const changeSign = isPositive ? '+' : '';
                
                html += `
                    <div class="ticker-item">
                        <span class="ticker-label">${item.symbol}</span>
                        <span class="ticker-value">${item.price.toLocaleString(undefined, {minimumFractionDigits: 2, maximumFractionDigits: 2})}</span>
                        <span class="ticker-change ${changeClass}">${changeSign}${item.change.toFixed(2)}%</span>
                    </div>
                `;
            });
            tickerContainer.innerHTML = html;
        }

        renderTicker();

        // Simulate live price updates every 3 seconds
        setInterval(() => {
            marketData.forEach(item => {
                // Random fluctuation between -0.1% and 0.1%
                const fluctuation = (Math.random() - 0.5) / 500;
                item.price = item.price * (1 + fluctuation);
                
                // Update change percentage slightly
                item.change = parseFloat((item.change + fluctuation * 100).toFixed(2));
            });
            renderTicker();
        }, 3000);
    }
});
