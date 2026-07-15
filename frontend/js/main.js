/* ================================================================ */
/*  iFreeCloud Pro — PRODUCTION FINAL                              */
/*  All features · Russian · Splash · Animated                    */
/* ================================================================ */

const API = 'http://localhost:3000/api';
let token = localStorage.getItem('if_token') || '';
let userData = null;
let currentResult = null;

async function api(path, opts = {}) {
    const headers = { 'Content-Type': 'application/json' };
    if (token) headers['Authorization'] = `Bearer ${token}`;
    const res = await fetch(API + path, { ...opts, headers });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Ошибка');
    return data;
}

function toast(msg, type = 'info') {
    const t = document.getElementById('toast');
    t.textContent = msg;
    t.className = 'toast ' + type + ' show';
    setTimeout(() => t.classList.remove('show'), 3000);
}

// ===================== SPLASH =====================
function initSplash() {
    const bar = document.getElementById('splashBar');
    let p = 0;
    const interval = setInterval(() => {
        p += Math.random() * 10 + 5;
        if (p > 100) p = 100;
        bar.style.width = p + '%';
        if (p >= 100) {
            clearInterval(interval);
            setTimeout(() => {
                document.getElementById('splashScreen').classList.add('hidden');
                setTimeout(() => {
                    document.getElementById('splashScreen').style.display = 'none';
                    if (token) {
                        enterApp().catch(() => {
                            token = ''; localStorage.removeItem('if_token');
                            document.getElementById('authScreen').style.display = 'flex';
                        });
                    } else {
                        document.getElementById('authScreen').style.display = 'flex';
                    }
                }, 600);
            }, 300);
        }
    }, 150);
}

// ===================== AUTH =====================
document.getElementById('showRegister').onclick = (e) => {
    e.preventDefault();
    document.getElementById('loginBox').style.display = 'none';
    document.getElementById('registerBox').style.display = 'block';
};

document.getElementById('showLogin').onclick = (e) => {
    e.preventDefault();
    document.getElementById('registerBox').style.display = 'none';
    document.getElementById('loginBox').style.display = 'block';
};

document.getElementById('loginForm').onsubmit = async (e) => {
    e.preventDefault();
    const login = document.getElementById('loginInput').value.trim();
    const password = document.getElementById('passwordInput').value;
    try {
        const res = await api('/auth/login', { method: 'POST', body: JSON.stringify({ login, password }) });
        token = res.token;
        localStorage.setItem('if_token', token);
        userData = res.user;
        enterApp();
        toast('Добро пожаловать, ' + (userData.nickname || login), 'success');
    } catch (err) { toast(err.message, 'error'); }
};

document.getElementById('registerForm').onsubmit = async (e) => {
    e.preventDefault();
    const login = document.getElementById('regLoginInput').value.trim();
    const password = document.getElementById('regPasswordInput').value;
    if (password.length < 4) { toast('Пароль минимум 4 символа', 'error'); return; }
    try {
        await api('/auth/register', { method: 'POST', body: JSON.stringify({ login, password }) });
        toast('Аккаунт создан! Войдите.', 'success');
        document.getElementById('showLogin').click();
    } catch (err) { toast(err.message, 'error'); }
};

document.getElementById('logoutBtn').onclick = () => {
    token = '';
    localStorage.removeItem('if_token');
    userData = null; currentResult = null;
    document.getElementById('appScreen').style.display = 'none';
    document.getElementById('authScreen').style.display = 'flex';
    document.getElementById('loginInput').value = '';
    document.getElementById('passwordInput').value = '';
};

// ===================== ENTER =====================
async function enterApp() {
    document.getElementById('authScreen').style.display = 'none';
    document.getElementById('appScreen').style.display = 'flex';
    await loadProfile();
    updateSidebar();
    loadDashboard();
    loadTariffs();
    switchPage('dashboard');
}

async function loadProfile() {
    try { const res = await api('/user/profile'); userData = res.user; } catch { toast('Ошибка загрузки', 'error'); }
}

function updateSidebar() {
    if (!userData) return;
    const display = userData.nickname || userData.login;
    document.getElementById('sidebarUserName').textContent = display;
    const t = userData.tariff;
    document.getElementById('sidebarTariff').textContent = t.charAt(0).toUpperCase() + t.slice(1);
    const initial = display.charAt(0).toUpperCase();
    const st = document.getElementById('sidebarAvatarText');
    const si = document.getElementById('sidebarAvatarImg');
    st.textContent = initial; st.style.display = 'block'; si.style.display = 'none';
    if (userData.avatar) { st.style.display = 'none'; si.src = userData.avatar; si.style.display = 'block'; }
}

// ===================== NAV =====================
function switchPage(page) {
    document.querySelectorAll('.nav-item').forEach(n => n.classList.remove('active'));
    document.querySelector(`.nav-item[data-page="${page}"]`).classList.add('active');
    document.querySelectorAll('.page').forEach(p => p.classList.remove('active'));
    document.getElementById('page-' + page).classList.add('active');
    if (page === 'dashboard') loadDashboard();
    if (page === 'history') loadHistory();
    if (page === 'favorites') loadFavorites();
    if (page === 'stats') loadStatistics();
    if (page === 'profile') loadProfilePage();
}

document.querySelectorAll('.nav-item').forEach(item => {
    item.onclick = (e) => { e.preventDefault(); switchPage(item.dataset.page); };
});

// ===================== DASHBOARD =====================
async function loadDashboard() {
    if (!userData) return;
    document.getElementById('statChecksLeft').textContent = userData.checks_left >= 999999 ? '∞' : userData.checks_left;
    document.getElementById('statTotalChecks').textContent = userData.total_checks;
    const t = userData.tariff;
    document.getElementById('statTariff').textContent = t.charAt(0).toUpperCase() + t.slice(1);
    document.getElementById('dashChecks').textContent = userData.checks_left >= 999999 ? '∞ проверок' : `${userData.checks_left} проверок`;
    
    try {
        const res = await api('/history?limit=5');
        const list = document.getElementById('dashRecentList');
        if (res.data.length === 0) {
            list.innerHTML = '<p class="empty-state">Проверок пока нет</p>';
            document.getElementById('statDevices').textContent = '—';
        } else {
            list.innerHTML = res.data.map(d => {
                let name = '—';
                try { const r = typeof d.result === 'string' ? JSON.parse(d.result) : d.result; name = r.name || '—'; } catch {}
                return `<div style="display:flex;justify-content:space-between;padding:10px 14px;border-bottom:1px solid var(--border);font-size:13px;">
                    <span style="font-family:monospace">${d.imei}</span>
                    <span style="color:var(--text-secondary)">${name}</span>
                </div>`;
            }).join('');
            try { const r = JSON.parse(res.data[0].result); document.getElementById('statDevices').textContent = r.name || '—'; } catch { document.getElementById('statDevices').textContent = '—'; }
        }
    } catch {}
}

// ===================== CHECK =====================
document.querySelectorAll('.check-tab').forEach(tab => {
    tab.onclick = () => {
        document.querySelectorAll('.check-tab').forEach(t => t.classList.remove('active'));
        tab.classList.add('active');
        document.getElementById('singleCheckArea').style.display = tab.dataset.mode === 'bulk' ? 'none' : 'flex';
        document.getElementById('bulkCheckArea').style.display = tab.dataset.mode === 'bulk' ? 'flex' : 'none';
    };
});

document.getElementById('checkBtn').onclick = async () => {
    const q = document.getElementById('imeiInput').value.trim();
    if (!q) { toast('Введите IMEI или Serial', 'error'); return; }
    await doCheck(q);
};

document.getElementById('imeiInput').onkeydown = (e) => {
    if (e.key === 'Enter') document.getElementById('checkBtn').click();
};

document.getElementById('bulkCheckBtn').onclick = async () => {
    const lines = document.getElementById('bulkInput').value.trim().split('\n').filter(l => l.trim());
    if (lines.length === 0) { toast('Введите IMEI', 'error'); return; }
    for (const line of lines) await doCheck(line.trim());
    toast(`Проверено ${lines.length} устройств`, 'success');
};

async function doCheck(query) {
    const loading = document.getElementById('checkLoading');
    const card = document.getElementById('resultCard');
    const aiSection = document.getElementById('aiSection');
    loading.style.display = 'block'; card.style.display = 'none'; aiSection.style.display = 'none';
    document.getElementById('checkRemaining').textContent = `${userData.checks_left} проверок осталось`;
    
    try {
        const res = await api('/check', { method: 'POST', body: JSON.stringify({ imei: query }) });
        loading.style.display = 'none';
        currentResult = res.data;
        showResult(res.data);
        userData.checks_left = res.checks_left;
        document.getElementById('checkRemaining').textContent = res.checks_left >= 999999 ? '∞ проверок' : `${res.checks_left} проверок осталось`;
        document.getElementById('dashChecks').textContent = res.checks_left >= 999999 ? '∞ проверок' : `${res.checks_left} проверок`;
        document.getElementById('statChecksLeft').textContent = res.checks_left >= 999999 ? '∞' : res.checks_left;
        document.getElementById('statTotalChecks').textContent = (userData.total_checks || 0) + 1;
        toast('Проверка выполнена', 'success');
    } catch (err) { loading.style.display = 'none'; toast(err.message, 'error'); }
}

function showResult(d) {
    document.getElementById('resultDevice').textContent = d.name;
    document.getElementById('resImei').textContent = d.imei;
    document.getElementById('resSerial').textContent = d.serial;
    document.getElementById('resColor').textContent = d.color;
    document.getElementById('resStorage').textContent = d.storage;
    document.getElementById('resModel').textContent = d.model || '—';
    
    setStatus('statusIcloud', d.icloud, 'locked', 'unlocked');
    setStatus('statusSimlock', d.simlock, 'locked', 'unlocked');
    setStatus('statusFindmy', d.findmy, 'on', 'off');
    setStatus('statusBlacklist', d.blacklist, 'flagged', 'clean');
    document.getElementById('statusCarrier').textContent = d.carrier || '—';
    document.getElementById('statusWarranty').textContent = d.warranty || '—';
    
    document.getElementById('resultCard').style.display = 'block';
    document.getElementById('resultCard').scrollIntoView({ behavior: 'smooth', block: 'nearest' });
}

function setStatus(id, val, bad, good) {
    const el = document.getElementById(id);
    el.className = 'status-tag';
    if (val === bad) {
        el.textContent = bad === 'locked' ? '🔒 Заблокирован' : bad === 'on' ? '⚠ Включен' : bad === 'flagged' ? '🚫 В черном списке' : val;
        el.classList.add(bad === 'locked' ? 'locked' : bad === 'on' ? 'on' : 'flagged');
    } else if (val === good) {
        el.textContent = good === 'unlocked' ? '✅ Разблокирован' : good === 'off' ? '✅ Выключен' : good === 'clean' ? '✅ Чистый' : val;
        el.classList.add(good === 'unlocked' ? 'unlocked' : good === 'off' ? 'off' : 'clean');
    } else { el.textContent = val; }
}

// ===================== ADD TO FAVORITES =====================
document.getElementById('addToFavoritesBtn').onclick = async () => {
    if (!currentResult) { toast('Сначала проверьте IMEI', 'error'); return; }
    try {
        await api('/favorites', { 
            method: 'POST', 
            body: JSON.stringify({ 
                imei: currentResult.imei, 
                device_name: currentResult.name,
                note: ''
            }) 
        });
        toast('Добавлено в избранное', 'success');
    } catch (err) { toast(err.message, 'error'); }
};

// ===================== AI =====================
document.getElementById('aiAnalyzeBtn').onclick = async () => {
    if (!currentResult) { toast('Сначала проверьте IMEI', 'error'); return; }
    const section = document.getElementById('aiSection');
    const status = document.getElementById('aiStatus');
    const content = document.getElementById('aiContent');
    section.style.display = 'block';
    status.textContent = 'Анализируем...';
    content.textContent = 'Подключение к AI...';
    
    try {
        const res = await api('/ai/analyze', { method: 'POST', body: JSON.stringify({ imei: currentResult.imei, device_data: currentResult }) });
        content.textContent = res.analysis;
        status.textContent = '✓ Готово';
        toast('AI анализ завершен', 'success');
    } catch (err) {
        status.textContent = '✗ Ошибка';
        content.textContent = 'Не удалось получить анализ. Убедитесь что OpenAI ключ настроен в .env на сервере.';
        toast(err.message, 'error');
    }
};

// ===================== EXPORT =====================
document.getElementById('exportBtn').onclick = () => {
    if (!currentResult) { toast('Нет данных', 'error'); return; }
    const w = window.open('', '_blank');
    w.document.write(`<html><head><title>iFreeCloud Report</title><style>body{font-family:Inter,sans-serif;background:#1a1a1e;color:#f5f5f5;padding:40px;max-width:600px;margin:0 auto}pre{font-size:14px;line-height:1.6}h2{font-weight:600;margin-bottom:20px}button{margin-top:20px;padding:8px 20px;background:#f5f5f5;color:#1a1a1e;border:none;border-radius:8px;cursor:pointer}</style></head><body>
        <h2>iFreeCloud — Отчет</h2>
        <pre>${JSON.stringify(currentResult, null, 2)}</pre>
        <button onclick="window.print()">Печать / PDF</button>
    </body></html>`);
    w.document.close();
};

// ===================== FAVORITES =====================
async function loadFavorites() {
    try {
        const res = await api('/favorites');
        const list = document.getElementById('favoritesList');
        if (res.data.length === 0) {
            list.innerHTML = '<p class="empty-state">Нет избранных IMEI</p>';
            return;
        }
        list.innerHTML = res.data.map(f => `
            <div class="favorite-item" data-id="${f.id}" data-imei="${f.imei}">
                <div class="favorite-item-info">
                    <span class="favorite-item-imei">${f.imei}</span>
                    <span class="favorite-item-name">${f.device_name || 'Устройство'}</span>
                    ${f.note ? `<span class="favorite-item-note">${f.note}</span>` : ''}
                </div>
                <div class="favorite-item-actions">
                    <button class="btn btn-sm favorite-check-btn" data-imei="${f.imei}">Проверить</button>
                    <button class="btn btn-sm btn-danger favorite-delete-btn" data-id="${f.id}">Удалить</button>
                </div>
            </div>
        `).join('');
        
        list.querySelectorAll('.favorite-check-btn').forEach(btn => {
            btn.onclick = (e) => {
                e.stopPropagation();
                document.getElementById('imeiInput').value = btn.dataset.imei;
                switchPage('check');
                document.getElementById('checkBtn').click();
            };
        });
        
        list.querySelectorAll('.favorite-delete-btn').forEach(btn => {
            btn.onclick = async (e) => {
                e.stopPropagation();
                try {
                    await api('/favorites/' + btn.dataset.id, { method: 'DELETE' });
                    toast('Удалено из избранного', 'success');
                    loadFavorites();
                } catch { toast('Ошибка', 'error'); }
            };
        });
    } catch { toast('Ошибка загрузки избранного', 'error'); }
}

// ===================== HISTORY =====================
let allHistoryData = [];

async function loadHistory() {
    try {
        const res = await api('/history?limit=50');
        allHistoryData = res.data;
        applyHistoryFilters();
    } catch { toast('Ошибка загрузки истории', 'error'); }
}

function applyHistoryFilters() {
    const search = document.getElementById('historySearch').value.toLowerCase();
    const filter = document.getElementById('historyFilter').value;
    const list = document.getElementById('historyList');
    
    let filtered = allHistoryData;
    
    if (search) {
        filtered = filtered.filter(d => d.imei.toLowerCase().includes(search));
    }
    
    if (filter !== 'all') {
        filtered = filtered.filter(d => {
            try {
                const r = typeof d.result === 'string' ? JSON.parse(d.result) : d.result;
                if (filter === 'clean') return r.blacklist !== 'flagged';
                if (filter === 'flagged') return r.blacklist === 'flagged';
                if (filter === 'locked') return r.icloud === 'locked';
            } catch {}
            return false;
        });
    }
    
    if (filtered.length === 0) {
        list.innerHTML = '<p class="empty-state">Ничего не найдено</p>';
        return;
    }
    
    list.innerHTML = filtered.map(d => {
        let status = 'clean';
        try { const r = typeof d.result === 'string' ? JSON.parse(d.result) : d.result; status = r.blacklist === 'flagged' ? 'flagged' : 'clean'; } catch {}
        return `<div class="history-item" data-imei="${d.imei}">
            <div class="history-item-info">
                <span class="history-item-imei">${d.imei}</span>
                <span class="history-item-date">${d.timestamp || ''}</span>
            </div>
            <span class="history-item-status ${status}">${status === 'clean' ? '✓ Чистый' : '⚠ В черном списке'}</span>
        </div>`;
    }).join('');
    
    list.querySelectorAll('.history-item').forEach(el => {
        el.onclick = () => { document.getElementById('imeiInput').value = el.dataset.imei; switchPage('check'); document.getElementById('checkBtn').click(); };
    });
}

document.getElementById('historySearch').oninput = () => applyHistoryFilters();
document.getElementById('historyFilter').onchange = () => applyHistoryFilters();

document.getElementById('clearHistoryBtn').onclick = async () => {
    try { await api('/history', { method: 'DELETE' }); allHistoryData = []; applyHistoryFilters(); toast('История очищена', 'info'); } catch { toast('Ошибка', 'error'); }
};

// ===================== TARIFFS =====================
function loadTariffs() {
    const grid = document.getElementById('tariffsGrid');
    const tariffs = {
        free:    { name: 'Free',      price: 0,   checks: 5,   desc: '5 проверок IMEI / месяц' },
        basic:   { name: 'Basic',     price: 15,  checks: 50,  desc: '50 проверок IMEI / месяц' },
        stand:   { name: 'Standart',  price: 35,  checks: 100, desc: '100 проверок IMEI / месяц' },
        premium: { name: 'Premium',   price: 65,  checks: 500, desc: '500 проверок IMEI / месяц' },
        elite:   { name: 'Elite',     price: 110, checks: -1,  desc: 'Безлимитно / месяц' }
    };
    
    document.getElementById('currentTariffBadge').textContent = 'Текущий: ' + (userData ? (userData.tariff.charAt(0).toUpperCase() + userData.tariff.slice(1)) : 'Free');
    
    grid.innerHTML = Object.entries(tariffs).map(([key, t]) => {
        const isActive = userData && userData.tariff === key;
        return `<div class="tariff-card ${isActive ? 'active-plan' : ''}">
            ${isActive ? '<div class="plan-badge">Активен</div>' : ''}
            <div class="tariff-name">${t.name}</div>
            <div class="tariff-checks">${t.checks === -1 ? '∞' : t.checks} проверок</div>
            <div class="tariff-price">${t.price === 0 ? 'Бесплатно' : '$' + t.price + ' <span>USD</span>'}</div>
            <div class="tariff-desc">${t.desc}</div>
            ${!isActive ? `<button class="btn btn-primary buy-tariff" data-key="${key}" style="width:100%">${t.price === 0 ? 'Выбрать' : 'Купить'}</button>` : '<button class="btn btn-sm" disabled style="width:100%">Текущий тариф</button>'}
        </div>`;
    }).join('');
    
    grid.querySelectorAll('.buy-tariff').forEach(btn => {
        btn.onclick = async () => {
            try {
                const res = await api('/tariffs/buy', { method: 'POST', body: JSON.stringify({ tariff_key: btn.dataset.key }) });
                toast(res.message || 'Тариф активирован!', 'success');
                await loadProfile();
                updateSidebar();
                loadDashboard();
                loadTariffs();
            } catch (err) { toast(err.message, 'error'); }
        };
    });
}

// ===================== STATISTICS =====================
async function loadStatistics() {
    try {
        const res = await api('/history?limit=50');
        const checks = res.data;
        
        const total = checks.length;
        let locked = 0, unlocked = 0, blacklisted = 0;
        let icloudLocked = 0, simLocked = 0, findMyOn = 0;
        
        checks.forEach(d => {
            try {
                const r = typeof d.result === 'string' ? JSON.parse(d.result) : d.result;
                if (r.icloud === 'locked') { icloudLocked++; locked++; }
                else { unlocked++; }
                if (r.simlock === 'locked') simLocked++;
                if (r.findmy === 'on') findMyOn++;
                if (r.blacklist === 'flagged') blacklisted++;
            } catch {}
        });
        
        document.getElementById('statsTotalChecks').textContent = total;
        document.getElementById('statsLockedCount').textContent = icloudLocked;
        document.getElementById('statsUnlockedCount').textContent = unlocked;
        document.getElementById('statsBlacklistedCount').textContent = blacklisted;
        
        if (total > 0) {
            const icloudPercent = Math.round((icloudLocked / total) * 100);
            const simPercent = Math.round((simLocked / total) * 100);
            const findMyPercent = Math.round((findMyOn / total) * 100);
            const blacklistPercent = Math.round((blacklisted / total) * 100);
            
            document.getElementById('statBarIcloud').style.width = icloudPercent + '%';
            document.getElementById('statBarIcloudValue').textContent = icloudPercent + '%';
            document.getElementById('statBarSimlock').style.width = simPercent + '%';
            document.getElementById('statBarSimlockValue').textContent = simPercent + '%';
            document.getElementById('statBarFindmy').style.width = findMyPercent + '%';
            document.getElementById('statBarFindmyValue').textContent = findMyPercent + '%';
            document.getElementById('statBarBlacklist').style.width = blacklistPercent + '%';
            document.getElementById('statBarBlacklistValue').textContent = blacklistPercent + '%';
        }
    } catch { toast('Ошибка загрузки статистики', 'error'); }
}

// ===================== PROFILE =====================
async function loadProfilePage() {
    await loadProfile();
    if (!userData) return;
    document.getElementById('profileLogin').value = userData.login;
    document.getElementById('profileNickname').value = userData.nickname || '';
    document.getElementById('profileEmail').value = userData.email || '';
    const t = userData.tariff;
    document.getElementById('profileTariff').value = t.charAt(0).toUpperCase() + t.slice(1);
    document.getElementById('profileChecks').value = userData.checks_left >= 999999 ? '∞' : userData.checks_left;
    
    const display = userData.nickname || userData.login;
    const initial = display.charAt(0).toUpperCase();
    const pt = document.getElementById('profileAvatarText');
    const pi = document.getElementById('profileAvatarImg');
    pt.textContent = initial; pt.style.display = 'block'; pi.style.display = 'none';
    if (userData.avatar) { pt.style.display = 'none'; pi.src = userData.avatar; pi.style.display = 'block'; }
}

document.getElementById('saveProfileBtn').onclick = async () => {
    const email = document.getElementById('profileEmail').value.trim();
    const nickname = document.getElementById('profileNickname').value.trim();
    try {
        await api('/user/update', { method: 'POST', body: JSON.stringify({ email, nickname }) });
        userData.nickname = nickname; userData.email = email;
        updateSidebar();
        toast('Профиль обновлен', 'success');
    } catch (err) { toast(err.message, 'error'); }
};

document.getElementById('avatarInput').onchange = async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    const form = new FormData();
    form.append('avatar', file);
    try {
        const res = await fetch(API + '/user/avatar', {
            method: 'POST', headers: { 'Authorization': `Bearer ${token}` }, body: form
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error);
        userData.avatar = data.avatar;
        updateSidebar(); loadProfilePage();
        toast('Фото обновлено', 'success');
    } catch (err) { toast(err.message, 'error'); }
};

// ===================== INIT =====================
document.addEventListener('DOMContentLoaded', initSplash);