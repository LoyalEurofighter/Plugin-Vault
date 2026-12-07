const state = {
  tab: 'files', // 'files' | 'profiles' | 'accounts'
  user: null,
  setupRequired: false,
  config: { setupRequired: false, maxFileSizeMb: 250, defaultCategories: [] },

  // Vault items
  items: [],
  allItemsCache: [],
  stats: { totalItems: 0, totalProfiles: 0, totalSize: 0, totalDownloads: 0, categoryCounts: {} },
  category: 'All',
  query: '',
  sort: 'newest',
  selectedFiles: [],

  // Profiles / Modpacks
  profiles: [],
  profileQuery: '',
  profileSort: 'newest',
  profilePickerSelected: new Set(),

  // Accounts (admin)
  users: [],

  // Pending delete action
  pendingDelete: null, // { type: 'item'|'profile'|'user', id, label }
};

const els = {
  statsSummary: document.getElementById('stats-summary'),
  maxSizeLabel: document.getElementById('max-size-label'),
  navFilesCount: document.getElementById('nav-files-count'),
  navProfilesCount: document.getElementById('nav-profiles-count'),
  tabFiles: document.getElementById('tab-files'),
  tabProfiles: document.getElementById('tab-profiles'),
  tabAccounts: document.getElementById('tab-accounts'),
  viewFiles: document.getElementById('view-files'),
  viewProfiles: document.getElementById('view-profiles'),
  viewAccounts: document.getElementById('view-accounts'),

  setupBanner: document.getElementById('setup-banner'),
  bannerSetupBtn: document.getElementById('banner-setup-btn'),
  setupBtn: document.getElementById('setup-btn'),
  loginBtn: document.getElementById('login-btn'),
  userMenuBtn: document.getElementById('user-menu-btn'),
  userAvatar: document.getElementById('user-avatar'),
  userChipName: document.getElementById('user-chip-name'),
  userChipRole: document.getElementById('user-chip-role'),
  primaryActionBtn: document.getElementById('primary-action-btn'),
  primaryActionLabel: document.getElementById('primary-action-label'),

  // Files view
  quickDropzone: document.getElementById('quick-dropzone'),
  searchInput: document.getElementById('search-input'),
  sortSelect: document.getElementById('sort-select'),
  categoryBar: document.getElementById('category-bar'),
  itemList: document.getElementById('item-list'),
  emptyState: document.getElementById('empty-state'),
  emptyTitle: document.getElementById('empty-title'),
  emptyDesc: document.getElementById('empty-desc'),
  emptyUploadBtn: document.getElementById('empty-upload-btn'),
  dragOverlay: document.getElementById('drag-overlay'),

  // Profiles view
  newProfileBtn: document.getElementById('new-profile-btn'),
  emptyProfileBtn: document.getElementById('empty-profile-btn'),
  profileSearchInput: document.getElementById('profile-search-input'),
  profileSortSelect: document.getElementById('profile-sort-select'),
  profileList: document.getElementById('profile-list'),
  profileEmptyState: document.getElementById('profile-empty-state'),
  profileEmptyTitle: document.getElementById('profile-empty-title'),
  profileEmptyDesc: document.getElementById('profile-empty-desc'),

  // Accounts view
  newUserBtn: document.getElementById('new-user-btn'),
  usersList: document.getElementById('users-list'),

  // Upload modal
  uploadModal: document.getElementById('upload-modal'),
  uploadForm: document.getElementById('upload-form'),
  modalDropzone: document.getElementById('modal-dropzone'),
  modalDropzonePrompt: document.getElementById('modal-dropzone-prompt'),
  selectedFilesList: document.getElementById('selected-files-list'),
  fileInput: document.getElementById('file-input'),
  singleFileFields: document.getElementById('single-file-fields'),
  uploadName: document.getElementById('upload-name'),
  uploadVersion: document.getElementById('upload-version'),
  uploadCategory: document.getElementById('upload-category'),
  uploadTags: document.getElementById('upload-tags'),
  uploadDescription: document.getElementById('upload-description'),
  uploadProgressWrap: document.getElementById('upload-progress-wrap'),
  uploadProgressLabel: document.getElementById('upload-progress-label'),
  uploadProgressPct: document.getElementById('upload-progress-pct'),
  uploadProgressBar: document.getElementById('upload-progress-bar'),
  uploadError: document.getElementById('upload-error'),
  uploadSubmitBtn: document.getElementById('upload-submit-btn'),

  // Edit item modal
  editModal: document.getElementById('edit-modal'),
  editForm: document.getElementById('edit-form'),
  editId: document.getElementById('edit-id'),
  editName: document.getElementById('edit-name'),
  editVersion: document.getElementById('edit-version'),
  editCategory: document.getElementById('edit-category'),
  editTags: document.getElementById('edit-tags'),
  editDescription: document.getElementById('edit-description'),
  editError: document.getElementById('edit-error'),
  editSubmitBtn: document.getElementById('edit-submit-btn'),

  // Profile modal
  profileModal: document.getElementById('profile-modal'),
  profileModalTitle: document.getElementById('profile-modal-title'),
  profileForm: document.getElementById('profile-form'),
  profileEditId: document.getElementById('profile-edit-id'),
  profileName: document.getElementById('profile-name'),
  profileVersion: document.getElementById('profile-version'),
  profileTags: document.getElementById('profile-tags'),
  profileDescription: document.getElementById('profile-description'),
  profileItemFilter: document.getElementById('profile-item-filter'),
  profileItemPicker: document.getElementById('profile-item-picker'),
  profileSelectedSummary: document.getElementById('profile-selected-summary'),
  profileError: document.getElementById('profile-error'),
  profileSubmitBtn: document.getElementById('profile-submit-btn'),

  // Setup modal
  setupModal: document.getElementById('setup-modal'),
  setupForm: document.getElementById('setup-form'),
  setupUsername: document.getElementById('setup-username'),
  setupDisplayName: document.getElementById('setup-display-name'),
  setupPassword: document.getElementById('setup-password'),
  setupError: document.getElementById('setup-error'),

  // Login modal
  loginModal: document.getElementById('login-modal'),
  loginForm: document.getElementById('login-form'),
  loginUsername: document.getElementById('login-username'),
  loginPassword: document.getElementById('login-password'),
  loginError: document.getElementById('login-error'),

  // My Account modal
  myAccountModal: document.getElementById('my-account-modal'),
  myAccountForm: document.getElementById('my-account-form'),
  myAccountUsername: document.getElementById('my-account-username'),
  myAccountRole: document.getElementById('my-account-role'),
  myDisplayName: document.getElementById('my-display-name'),
  myCurrentPassword: document.getElementById('my-current-password'),
  myNewPassword: document.getElementById('my-new-password'),
  myAccountError: document.getElementById('my-account-error'),
  logoutBtn: document.getElementById('logout-btn'),

  // Admin User modal
  userModal: document.getElementById('user-modal'),
  userModalTitle: document.getElementById('user-modal-title'),
  userForm: document.getElementById('user-form'),
  userEditId: document.getElementById('user-edit-id'),
  userUsername: document.getElementById('user-username'),
  userDisplayName: document.getElementById('user-display-name'),
  userRole: document.getElementById('user-role'),
  userPassword: document.getElementById('user-password'),
  userPasswordLabel: document.getElementById('user-password-label'),
  userActive: document.getElementById('user-active'),
  userError: document.getElementById('user-error'),
  userSubmitBtn: document.getElementById('user-submit-btn'),

  // Delete modal
  deleteModal: document.getElementById('delete-modal'),
  deleteModalTitle: document.getElementById('delete-modal-title'),
  deleteConfirmText: document.getElementById('delete-confirm-text'),
  deleteError: document.getElementById('delete-error'),
  confirmDeleteBtn: document.getElementById('confirm-delete-btn'),

  toastContainer: document.getElementById('toast-container'),
};

// Permissions helpers
function canUserUpload() {
  return Boolean(state.user && (state.user.role === 'admin' || state.user.role === 'uploader'));
}

function isAdmin() {
  return Boolean(state.user && state.user.role === 'admin');
}

function canEditItem(item) {
  if (!state.user) return false;
  if (state.user.role === 'admin') return true;
  return state.user.role === 'uploader' && item.uploadedBy?.id === state.user.id;
}

function canEditProfile(profile) {
  if (!state.user) return false;
  if (state.user.role === 'admin') return true;
  return state.user.role === 'uploader' && profile.createdBy?.id === state.user.id;
}

// Formatting helpers
function formatBytes(bytes) {
  if (!bytes || bytes <= 0) return '0 B';
  const units = ['B', 'KB', 'MB', 'GB', 'TB'];
  const i = Math.min(Math.floor(Math.log(bytes) / Math.log(1024)), units.length - 1);
  const val = bytes / Math.pow(1024, i);
  return `${val >= 100 || i === 0 ? Math.round(val) : val.toFixed(1)} ${units[i]}`;
}

function formatRelativeTime(iso) {
  const diffSec = Math.floor((Date.now() - new Date(iso).getTime()) / 1000);
  if (diffSec < 60) return 'just now';
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr}h ago`;
  const diffDay = Math.floor(diffHr / 24);
  if (diffDay < 30) return `${diffDay}d ago`;
  return new Date(iso).toLocaleDateString(undefined, {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
}

function parseFilenameMeta(filename) {
  const clean = filename.replace(/\.(tar\.gz|tar\.xz|tar\.bz2|tar\.zst|[^.]+)$/i, '');
  const versionMatch = clean.match(/[-_ ]v?(\d+\.\d+(?:\.\d+)?(?:[-+][a-zA-Z0-9.]+)?)$/);
  if (versionMatch) {
    return {
      name: clean.slice(0, versionMatch.index).trim() || clean,
      version: versionMatch[1],
    };
  }
  return { name: clean, version: '' };
}

function guessCategoryFromFilename(filename) {
  const lower = filename.toLowerCase();
  if (lower.endsWith('.jar') || lower.endsWith('.phar') || lower.endsWith('.smx')) return 'Plugin';
  if (
    lower.endsWith('.yml') ||
    lower.endsWith('.yaml') ||
    lower.endsWith('.toml') ||
    lower.endsWith('.json') ||
    lower.endsWith('.conf') ||
    lower.endsWith('.ini')
  ) {
    return 'Config';
  }
  if (lower.endsWith('.css') || lower.endsWith('.theme.css')) return 'Theme';
  if (lower.endsWith('.sh') || lower.endsWith('.exe') || lower.endsWith('.appimage') || lower.endsWith('.deb')) {
    return 'Tool';
  }
  return 'Plugin';
}

function getExtBadgeInfo(ext) {
  const clean = (ext || '').replace(/^\./, '').toLowerCase();
  const label = clean ? (clean.length > 5 ? clean.slice(0, 5) : clean) : 'FILE';
  if (['jar', 'phar', 'smx', 'vsix', 'xpi', 'crx'].includes(clean)) {
    return { label, cls: 'ext-plugin' };
  }
  if (['zip', 'tar.gz', 'tgz', 'rar', '7z', 'gz', 'tar.xz'].includes(clean)) {
    return { label: clean === 'tar.gz' ? 'TGZ' : label, cls: 'ext-archive' };
  }
  if (['js', 'ts', 'py', 'lua', 'sh', 'json', 'yml', 'yaml', 'toml', 'css'].includes(clean)) {
    return { label, cls: 'ext-code' };
  }
  if (['dll', 'so', 'exe', 'bin', 'dmg', 'deb'].includes(clean)) {
    return { label, cls: 'ext-binary' };
  }
  return { label, cls: 'ext-default' };
}

function escapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function showToast(message, type = 'info') {
  const el = document.createElement('div');
  el.className = `toast${type === 'error' ? ' toast-error' : ''}`;
  el.textContent = message;
  els.toastContainer.appendChild(el);
  setTimeout(() => {
    el.style.opacity = '0';
    el.style.transition = 'opacity 0.2s ease';
    setTimeout(() => el.remove(), 220);
  }, 2800);
}

async function copyText(text, successMessage) {
  try {
    await navigator.clipboard.writeText(text);
    showToast(successMessage);
  } catch {
    const area = document.createElement('textarea');
    area.value = text;
    area.style.position = 'fixed';
    area.style.opacity = '0';
    document.body.appendChild(area);
    area.select();
    document.execCommand('copy');
    area.remove();
    showToast(successMessage);
  }
}

// Modals
function openModal(modalEl) {
  modalEl.classList.remove('hidden');
}

function closeModal(modalEl) {
  modalEl.classList.add('hidden');
}

document.querySelectorAll('[data-close-modal]').forEach((btn) => {
  btn.addEventListener('click', () => {
    const target = document.getElementById(btn.dataset.closeModal);
    if (target) closeModal(target);
  });
});

document.querySelectorAll('.modal-backdrop').forEach((backdrop) => {
  backdrop.addEventListener('click', (e) => {
    if (e.target === backdrop) closeModal(backdrop);
  });
});

document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') {
    document.querySelectorAll('.modal-backdrop:not(.hidden)').forEach(closeModal);
  }
  if (
    e.key === '/' &&
    document.activeElement.tagName !== 'INPUT' &&
    document.activeElement.tagName !== 'TEXTAREA' &&
    document.activeElement.tagName !== 'SELECT'
  ) {
    e.preventDefault();
    if (state.tab === 'files') els.searchInput.focus();
    if (state.tab === 'profiles') els.profileSearchInput.focus();
  }
});

// Navigation tabs
function switchTab(tab) {
  if (tab === 'accounts' && !isAdmin()) tab = 'files';
  state.tab = tab;

  [els.tabFiles, els.tabProfiles, els.tabAccounts].forEach((btn) => {
    btn.classList.toggle('active', btn.dataset.tab === tab);
  });

  els.viewFiles.classList.toggle('hidden', tab !== 'files');
  els.viewProfiles.classList.toggle('hidden', tab !== 'profiles');
  els.viewAccounts.classList.toggle('hidden', tab !== 'accounts');

  if (tab === 'profiles') {
    loadProfiles();
  } else if (tab === 'accounts') {
    loadUsers();
  } else {
    loadItems();
  }
}

[els.tabFiles, els.tabProfiles, els.tabAccounts].forEach((btn) => {
  btn.addEventListener('click', () => switchTab(btn.dataset.tab));
});

// Auth UI sync
function syncAuthUI() {
  const loggedIn = Boolean(state.user);
  const uploader = canUserUpload();
  const admin = isAdmin();

  els.setupBanner.classList.toggle('hidden', !state.setupRequired);
  els.setupBtn.classList.toggle('hidden', !state.setupRequired);
  els.loginBtn.classList.toggle('hidden', state.setupRequired || loggedIn);
  els.userMenuBtn.classList.toggle('hidden', !loggedIn);
  els.tabAccounts.classList.toggle('hidden', !admin);
  els.quickDropzone.classList.toggle('hidden', !uploader);
  els.primaryActionBtn.classList.toggle('hidden', !uploader);
  els.newProfileBtn.classList.toggle('hidden', !uploader);
  els.emptyUploadBtn.classList.toggle('hidden', !uploader);
  els.emptyProfileBtn.classList.toggle('hidden', !uploader);

  if (loggedIn) {
    const label = state.user.displayName || state.user.username;
    els.userAvatar.textContent = label.slice(0, 1).toUpperCase();
    els.userChipName.textContent = label;
    els.userChipRole.textContent = state.user.role;
    els.userChipRole.className = `role-pill role-${state.user.role}`;
  }

  if (state.tab === 'accounts' && !admin) {
    switchTab('files');
  }
}

function requireAuthorizedAction(callback) {
  if (canUserUpload()) {
    callback();
    return;
  }
  if (state.setupRequired) {
    openSetupModal();
    return;
  }
  if (!state.user) {
    openLoginModal();
    return;
  }
  showToast('Your account is Viewer-only. Ask an admin to grant Uploader permission.', 'error');
}

// Setup Admin Modal
function openSetupModal() {
  els.setupError.classList.add('hidden');
  els.setupUsername.value = 'admin';
  els.setupDisplayName.value = 'Admin';
  els.setupPassword.value = '';
  openModal(els.setupModal);
  els.setupPassword.focus();
}

els.setupBtn.addEventListener('click', openSetupModal);
els.bannerSetupBtn.addEventListener('click', openSetupModal);

els.setupForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  els.setupError.classList.add('hidden');
  try {
    const res = await fetch('/api/auth/setup', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        username: els.setupUsername.value.trim(),
        displayName: els.setupDisplayName.value.trim(),
        password: els.setupPassword.value,
      }),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Setup failed');
    state.user = data.user;
    state.setupRequired = false;
    closeModal(els.setupModal);
    syncAuthUI();
    showToast(`Admin account @${data.user.username} created`);
    await refreshAll();
  } catch (err) {
    els.setupError.textContent = err.message;
    els.setupError.classList.remove('hidden');
  }
});

// Login Modal
function openLoginModal() {
  els.loginError.classList.add('hidden');
  els.loginUsername.value = '';
  els.loginPassword.value = '';
  openModal(els.loginModal);
  els.loginUsername.focus();
}

els.loginBtn.addEventListener('click', openLoginModal);

els.loginForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  els.loginError.classList.add('hidden');
  try {
    const res = await fetch('/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        username: els.loginUsername.value.trim(),
        password: els.loginPassword.value,
      }),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Sign in failed');
    state.user = data.user;
    closeModal(els.loginModal);
    syncAuthUI();
    showToast(`Signed in as ${data.user.displayName}`);
    await refreshAll();
  } catch (err) {
    els.loginError.textContent = err.message;
    els.loginError.classList.remove('hidden');
  }
});

// My Account Modal
els.userMenuBtn.addEventListener('click', () => {
  if (!state.user) return;
  els.myAccountUsername.textContent = `@${state.user.username}`;
  els.myAccountRole.textContent = state.user.role;
  els.myAccountRole.className = `role-pill role-${state.user.role}`;
  els.myDisplayName.value = state.user.displayName || '';
  els.myCurrentPassword.value = '';
  els.myNewPassword.value = '';
  els.myAccountError.classList.add('hidden');
  openModal(els.myAccountModal);
});

els.logoutBtn.addEventListener('click', async () => {
  await fetch('/api/auth/logout', { method: 'POST' });
  state.user = null;
  closeModal(els.myAccountModal);
  syncAuthUI();
  showToast('Signed out');
  await refreshAll();
});

els.myAccountForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  els.myAccountError.classList.add('hidden');
  try {
    const payload = { displayName: els.myDisplayName.value.trim() };
    if (els.myNewPassword.value) {
      payload.currentPassword = els.myCurrentPassword.value;
      payload.newPassword = els.myNewPassword.value;
    }
    const res = await fetch('/api/auth/me', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Failed to update account');
    state.user = data.user;
    syncAuthUI();
    closeModal(els.myAccountModal);
    showToast('Account updated');
  } catch (err) {
    els.myAccountError.textContent = err.message;
    els.myAccountError.classList.remove('hidden');
  }
});

// Load config & auth state
async function loadAuthAndConfig() {
  const [cfgRes, meRes] = await Promise.all([fetch('/api/config'), fetch('/api/auth/me')]);
  if (cfgRes.ok) {
    state.config = await cfgRes.json();
    els.maxSizeLabel.textContent = state.config.maxFileSizeMb;
  }
  if (meRes.ok) {
    const me = await meRes.json();
    state.setupRequired = Boolean(me.setupRequired);
    state.user = me.user || null;
  }
  syncAuthUI();
}

// --- VAULT ITEMS ---

async function loadItems() {
  const params = new URLSearchParams();
  if (state.query) params.set('q', state.query);
  if (state.category && state.category !== 'All') params.set('category', state.category);
  if (state.sort) params.set('sort', state.sort);

  try {
    const res = await fetch(`/api/items?${params.toString()}`);
    if (!res.ok) throw new Error('Failed to load items');
    const data = await res.json();
    state.items = data.items || [];
    state.stats = data.stats || state.stats;
    if (!state.query && state.category === 'All') {
      state.allItemsCache = state.items.slice();
    }
    renderStats();
    renderCategories();
    renderItems();
  } catch (err) {
    console.error(err);
    showToast('Could not load vault items', 'error');
  }
}

async function ensureAllItemsLoaded() {
  const res = await fetch('/api/items?sort=name');
  if (res.ok) {
    const data = await res.json();
    state.allItemsCache = data.items || [];
  }
}

function renderStats() {
  const { totalItems, totalProfiles, totalSize, totalDownloads } = state.stats;
  const fileWord = totalItems === 1 ? 'file' : 'files';
  const dlWord = totalDownloads === 1 ? 'download' : 'downloads';
  els.statsSummary.textContent = `${totalItems} ${fileWord} · ${formatBytes(totalSize)} · ${totalDownloads} ${dlWord}`;
  els.navFilesCount.textContent = totalItems;
  els.navProfilesCount.textContent = totalProfiles || 0;
}

function renderCategories() {
  const counts = state.stats.categoryCounts || {};
  const defaults = state.config.defaultCategories.length
    ? state.config.defaultCategories
    : ['Plugin', 'Mod', 'Theme', 'Config', 'Tool', 'Other'];

  const allCats = ['All', ...defaults];
  Object.keys(counts).forEach((cat) => {
    if (!allCats.includes(cat)) allCats.push(cat);
  });

  els.categoryBar.innerHTML = allCats
    .map((cat) => {
      const count = cat === 'All' ? state.stats.totalItems : counts[cat] || 0;
      const active = state.category === cat ? ' active' : '';
      return `
        <button type="button" class="cat-pill${active}" data-category="${escapeHtml(cat)}">
          <span>${escapeHtml(cat)}</span>
          <span class="cat-count">${count}</span>
        </button>
      `;
    })
    .join('');

  els.categoryBar.querySelectorAll('.cat-pill').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.category = btn.dataset.category;
      loadItems();
    });
  });
}

function renderItems() {
  if (!state.items.length) {
    els.itemList.innerHTML = '';
    els.emptyState.classList.remove('hidden');
    if (state.query || state.category !== 'All') {
      els.emptyTitle.textContent = 'No matching files';
      els.emptyDesc.textContent = 'Try a different search term or switch back to All categories.';
      els.emptyUploadBtn.classList.add('hidden');
    } else {
      els.emptyTitle.textContent = 'Your vault is empty';
      els.emptyDesc.innerHTML =
        'Upload your first plugin, mod, config, or archive to get instant browser and <code>curl</code> download links.';
      els.emptyUploadBtn.classList.toggle('hidden', !canUserUpload());
    }
    return;
  }

  els.emptyState.classList.add('hidden');

  els.itemList.innerHTML = state.items
    .map((item) => {
      const badge = getExtBadgeInfo(item.extension);
      const shortHash = item.sha256 ? item.sha256.slice(0, 8) : '';
      const versionHtml = item.version
        ? `<span class="version-tag">v${escapeHtml(item.version.replace(/^v/i, ''))}</span>`
        : '';
      const descHtml = item.description
        ? `<p class="item-desc">${escapeHtml(item.description)}</p>`
        : '';
      const authorHtml = item.uploadedBy?.username
        ? `<span class="meta-chip">by @${escapeHtml(item.uploadedBy.username)}</span>`
        : '';
      const tagsHtml =
        item.tags && item.tags.length
          ? `<div class="item-tags">${item.tags
              .map((t) => `<span class="tag-chip">#${escapeHtml(t)}</span>`)
              .join('')}</div>`
          : '';
      const editable = canEditItem(item);
      const manageBtns = editable
        ? `
          <button type="button" class="icon-btn" data-edit-id="${escapeHtml(item.id)}" title="Edit details" aria-label="Edit ${escapeHtml(item.name)}">
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M17 3a2.85 2.83 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5Z" /></svg>
          </button>
          <button type="button" class="icon-btn icon-btn-danger" data-delete-id="${escapeHtml(item.id)}" title="Delete file" aria-label="Delete ${escapeHtml(item.name)}">
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 6h18" /><path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6" /><path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2" /></svg>
          </button>
        `
        : '';

      return `
        <article class="item-row" data-id="${escapeHtml(item.id)}">
          <div class="item-main">
            <div class="ext-badge ${badge.cls}" aria-hidden="true">${escapeHtml(badge.label)}</div>
            <div class="item-info">
              <div class="item-header">
                <h2 class="item-name">${escapeHtml(item.name)}</h2>
                ${versionHtml}
                <span class="category-tag">${escapeHtml(item.category)}</span>
              </div>
              ${descHtml}
              <div class="item-meta">
                <span class="meta-chip mono" title="Original filename">${escapeHtml(item.originalFilename)}</span>
                <span class="meta-chip">${formatBytes(item.size)}</span>
                <span class="meta-chip">${item.downloads || 0} ${item.downloads === 1 ? 'download' : 'downloads'}</span>
                ${authorHtml}
                <span class="meta-chip" title="${escapeHtml(new Date(item.uploadedAt).toLocaleString())}">${formatRelativeTime(item.uploadedAt)}</span>
                ${
                  shortHash
                    ? `<button type="button" class="hash-btn" data-copy-hash="${escapeHtml(item.sha256)}" title="Click to copy full SHA-256 checksum">sha256:${shortHash}</button>`
                    : ''
                }
              </div>
              ${tagsHtml}
            </div>
          </div>

          <div class="item-actions">
            <a class="btn btn-primary btn-sm" href="${escapeHtml(item.downloadPath)}" download="${escapeHtml(item.originalFilename)}" data-download-id="${escapeHtml(item.id)}">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" /><polyline points="7 10 12 15 17 10" /><line x1="12" x2="12" y1="15" y2="3" /></svg>
              <span>Download</span>
            </a>
            <button type="button" class="btn btn-secondary btn-sm" data-copy-link="${escapeHtml(item.downloadPath)}" title="Copy direct download URL">Link</button>
            <button type="button" class="btn btn-secondary btn-sm mono" data-copy-curl="${escapeHtml(item.downloadPath)}" title="Copy curl -LO command">curl</button>
            ${manageBtns}
          </div>
        </article>
      `;
    })
    .join('');
}

els.itemList.addEventListener('click', (e) => {
  const hashBtn = e.target.closest('[data-copy-hash]');
  if (hashBtn) return copyText(hashBtn.dataset.copyHash, 'SHA-256 checksum copied');

  const linkBtn = e.target.closest('[data-copy-link]');
  if (linkBtn) {
    return copyText(`${window.location.origin}${linkBtn.dataset.copyLink}`, 'Direct download link copied');
  }

  const curlBtn = e.target.closest('[data-copy-curl]');
  if (curlBtn) {
    return copyText(`curl -LO "${window.location.origin}${curlBtn.dataset.copyCurl}"`, 'curl command copied');
  }

  const dlLink = e.target.closest('[data-download-id]');
  if (dlLink) {
    setTimeout(loadItems, 900);
    return;
  }

  const editBtn = e.target.closest('[data-edit-id]');
  if (editBtn) {
    const item = state.items.find((i) => i.id === editBtn.dataset.editId);
    if (item) openEditItemModal(item);
    return;
  }

  const deleteBtn = e.target.closest('[data-delete-id]');
  if (deleteBtn) {
    const item = state.items.find((i) => i.id === deleteBtn.dataset.deleteId);
    if (item) openDeleteModal('item', item.id, item.name);
  }
});

let searchTimer;
els.searchInput.addEventListener('input', () => {
  clearTimeout(searchTimer);
  searchTimer = setTimeout(() => {
    state.query = els.searchInput.value.trim();
    loadItems();
  }, 160);
});

els.sortSelect.addEventListener('change', () => {
  state.sort = els.sortSelect.value;
  loadItems();
});

// Upload flow
function resetUploadModal() {
  state.selectedFiles = [];
  els.fileInput.value = '';
  els.uploadName.value = '';
  els.uploadVersion.value = '';
  els.uploadCategory.value = 'Plugin';
  els.uploadTags.value = '';
  els.uploadDescription.value = '';
  els.uploadError.classList.add('hidden');
  els.uploadProgressWrap.classList.add('hidden');
  els.uploadProgressBar.style.width = '0%';
  els.uploadProgressPct.textContent = '0%';
  els.singleFileFields.classList.remove('hidden');
  renderSelectedFiles();
}

function setSelectedFiles(fileList) {
  const files = Array.from(fileList || []);
  if (!files.length) return;
  state.selectedFiles = files;
  els.uploadError.classList.add('hidden');

  if (files.length === 1) {
    const parsed = parseFilenameMeta(files[0].name);
    els.uploadName.value = parsed.name;
    els.uploadVersion.value = parsed.version;
    els.uploadCategory.value = guessCategoryFromFilename(files[0].name);
    els.singleFileFields.classList.remove('hidden');
  } else {
    els.uploadCategory.value = guessCategoryFromFilename(files[0].name);
    els.singleFileFields.classList.add('hidden');
  }

  renderSelectedFiles();
}

function renderSelectedFiles() {
  const files = state.selectedFiles;
  if (!files.length) {
    els.modalDropzonePrompt.classList.remove('hidden');
    els.selectedFilesList.classList.add('hidden');
    els.selectedFilesList.innerHTML = '';
    els.uploadSubmitBtn.disabled = true;
    els.uploadSubmitBtn.textContent = 'Upload file';
    return;
  }

  els.modalDropzonePrompt.classList.add('hidden');
  els.selectedFilesList.classList.remove('hidden');
  els.selectedFilesList.innerHTML = files
    .map(
      (f) => `
      <div class="selected-file-row">
        <span class="selected-file-name">${escapeHtml(f.name)}</span>
        <span class="selected-file-size">${formatBytes(f.size)}</span>
      </div>
    `
    )
    .join('');

  els.uploadSubmitBtn.disabled = false;
  els.uploadSubmitBtn.textContent =
    files.length === 1 ? 'Upload file' : `Upload ${files.length} files`;
}

function openUploadWithFiles(files = null) {
  requireAuthorizedAction(() => {
    resetUploadModal();
    if (files && files.length) setSelectedFiles(files);
    openModal(els.uploadModal);
  });
}

els.primaryActionBtn.addEventListener('click', () => openUploadWithFiles());
els.emptyUploadBtn.addEventListener('click', () => openUploadWithFiles());
els.quickDropzone.addEventListener('click', () => openUploadWithFiles());
els.quickDropzone.addEventListener('keydown', (e) => {
  if (e.key === 'Enter' || e.key === ' ') {
    e.preventDefault();
    openUploadWithFiles();
  }
});

els.modalDropzone.addEventListener('click', () => els.fileInput.click());
els.fileInput.addEventListener('change', () => {
  if (els.fileInput.files.length) setSelectedFiles(els.fileInput.files);
});
els.modalDropzone.addEventListener('dragover', (e) => {
  e.preventDefault();
  els.modalDropzone.classList.add('drag-active');
});
els.modalDropzone.addEventListener('dragleave', () => {
  els.modalDropzone.classList.remove('drag-active');
});
els.modalDropzone.addEventListener('drop', (e) => {
  e.preventDefault();
  els.modalDropzone.classList.remove('drag-active');
  if (e.dataTransfer?.files?.length) setSelectedFiles(e.dataTransfer.files);
});

// Global window drag-and-drop
let dragDepth = 0;
window.addEventListener('dragenter', (e) => {
  if (!canUserUpload() || !e.dataTransfer?.types?.includes('Files')) return;
  dragDepth += 1;
  if (els.uploadModal.classList.contains('hidden')) {
    els.dragOverlay.classList.remove('hidden');
  }
});
window.addEventListener('dragover', (e) => {
  if (canUserUpload() && e.dataTransfer?.types?.includes('Files')) e.preventDefault();
});
window.addEventListener('dragleave', () => {
  dragDepth = Math.max(0, dragDepth - 1);
  if (dragDepth === 0) els.dragOverlay.classList.add('hidden');
});
window.addEventListener('drop', (e) => {
  dragDepth = 0;
  els.dragOverlay.classList.add('hidden');
  if (!canUserUpload() || !els.uploadModal.classList.contains('hidden')) return;
  if (e.dataTransfer?.files?.length) {
    e.preventDefault();
    openUploadWithFiles(e.dataTransfer.files);
  }
});

function uploadSingleFile(file, meta, onProgress) {
  return new Promise((resolve, reject) => {
    const formData = new FormData();
    formData.append('file', file);
    if (meta.name) formData.append('name', meta.name);
    if (meta.version) formData.append('version', meta.version);
    if (meta.category) formData.append('category', meta.category);
    if (meta.tags) formData.append('tags', meta.tags);
    if (meta.description) formData.append('description', meta.description);

    const xhr = new XMLHttpRequest();
    xhr.open('POST', '/api/items');
    xhr.upload.onprogress = (ev) => {
      if (ev.lengthComputable && onProgress) onProgress(ev.loaded / ev.total);
    };
    xhr.onload = () => {
      let data = {};
      try {
        data = JSON.parse(xhr.responseText || '{}');
      } catch {}
      if (xhr.status >= 200 && xhr.status < 300) {
        resolve(data.item);
      } else {
        reject(new Error(data.error || `Upload failed (${xhr.status})`));
      }
    };
    xhr.onerror = () => reject(new Error('Network error while uploading file.'));
    xhr.send(formData);
  });
}

els.uploadForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  const files = state.selectedFiles;
  if (!files.length) return;

  els.uploadError.classList.add('hidden');
  els.uploadSubmitBtn.disabled = true;
  els.uploadProgressWrap.classList.remove('hidden');

  const total = files.length;
  try {
    for (let i = 0; i < total; i += 1) {
      const file = files[i];
      const parsed = parseFilenameMeta(file.name);
      const meta =
        total === 1
          ? {
              name: els.uploadName.value.trim() || parsed.name,
              version: els.uploadVersion.value.trim(),
              category: els.uploadCategory.value,
              tags: els.uploadTags.value.trim(),
              description: els.uploadDescription.value.trim(),
            }
          : {
              name: parsed.name,
              version: parsed.version,
              category: els.uploadCategory.value,
              tags: els.uploadTags.value.trim(),
              description: els.uploadDescription.value.trim(),
            };

      els.uploadProgressLabel.textContent =
        total === 1 ? `Uploading ${file.name}…` : `Uploading ${i + 1} of ${total}: ${file.name}`;

      await uploadSingleFile(file, meta, (ratio) => {
        const overall = Math.round(((i + ratio) / total) * 100);
        els.uploadProgressBar.style.width = `${overall}%`;
        els.uploadProgressPct.textContent = `${overall}%`;
      });
    }

    closeModal(els.uploadModal);
    showToast(total === 1 ? 'File uploaded to vault' : `${total} files uploaded to vault`);
    await loadItems();
  } catch (err) {
    els.uploadError.textContent = err.message || 'Upload failed.';
    els.uploadError.classList.remove('hidden');
    els.uploadSubmitBtn.disabled = false;
  }
});

// Edit item
function openEditItemModal(item) {
  els.editId.value = item.id;
  els.editName.value = item.name || '';
  els.editVersion.value = item.version || '';
  els.editCategory.value = item.category || 'Plugin';
  els.editTags.value = (item.tags || []).join(', ');
  els.editDescription.value = item.description || '';
  els.editError.classList.add('hidden');
  openModal(els.editModal);
  els.editName.focus();
}

els.editForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  const id = els.editId.value;
  els.editError.classList.add('hidden');
  els.editSubmitBtn.disabled = true;
  try {
    const res = await fetch(`/api/items/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: els.editName.value.trim(),
        version: els.editVersion.value.trim(),
        category: els.editCategory.value,
        tags: els.editTags.value.trim(),
        description: els.editDescription.value.trim(),
      }),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Failed to update item.');
    closeModal(els.editModal);
    showToast('Details updated');
    await loadItems();
  } catch (err) {
    els.editError.textContent = err.message;
    els.editError.classList.remove('hidden');
  } finally {
    els.editSubmitBtn.disabled = false;
  }
});

// --- PROFILES / MODPACKS ---

async function loadProfiles() {
  const params = new URLSearchParams();
  if (state.profileQuery) params.set('q', state.profileQuery);
  if (state.profileSort) params.set('sort', state.profileSort);

  try {
    const res = await fetch(`/api/profiles?${params.toString()}`);
    if (!res.ok) throw new Error('Failed to load profiles');
    const data = await res.json();
    state.profiles = data.profiles || [];
    if (!state.profileQuery) {
      els.navProfilesCount.textContent = state.profiles.length;
    }
    renderProfiles();
  } catch (err) {
    console.error(err);
    showToast('Could not load profiles', 'error');
  }
}

function renderProfiles() {
  if (!state.profiles.length) {
    els.profileList.innerHTML = '';
    els.profileEmptyState.classList.remove('hidden');
    if (state.profileQuery) {
      els.profileEmptyTitle.textContent = 'No matching profiles';
      els.profileEmptyDesc.textContent = 'Try a different search term.';
      els.emptyProfileBtn.classList.add('hidden');
    } else {
      els.profileEmptyTitle.textContent = 'No profiles yet';
      els.profileEmptyDesc.textContent =
        'Group plugins together into a downloadable modpack profile (for example, a server preset or client pack).';
      els.emptyProfileBtn.classList.toggle('hidden', !canUserUpload());
    }
    return;
  }

  els.profileEmptyState.classList.add('hidden');

  els.profileList.innerHTML = state.profiles
    .map((p) => {
      const versionHtml = p.version
        ? `<span class="version-tag">v${escapeHtml(p.version.replace(/^v/i, ''))}</span>`
        : '';
      const descHtml = p.description ? `<p class="item-desc">${escapeHtml(p.description)}</p>` : '';
      const authorHtml = p.createdBy?.username
        ? `<span class="meta-chip">by @${escapeHtml(p.createdBy.username)}</span>`
        : '';
      const tagsHtml =
        p.tags && p.tags.length
          ? `<div class="item-tags">${p.tags.map((t) => `<span class="tag-chip">#${escapeHtml(t)}</span>`).join('')}</div>`
          : '';
      const includedHtml = p.items.length
        ? `<div class="profile-contents">${p.items
            .map(
              (i) => `
              <a class="bundle-chip" href="${escapeHtml(i.downloadPath)}" download="${escapeHtml(i.originalFilename)}" title="Download ${escapeHtml(i.originalFilename)} individually">
                <span>${escapeHtml(i.name)}</span>
                ${i.version ? `<span class="bundle-chip-ver">v${escapeHtml(i.version.replace(/^v/i, ''))}</span>` : ''}
              </a>
            `
            )
            .join('')}</div>`
        : `<div class="profile-contents"><span class="hint-text">No files currently in this profile.</span></div>`;

      const editable = canEditProfile(p);
      const manageBtns = editable
        ? `
          <button type="button" class="icon-btn" data-edit-profile="${escapeHtml(p.id)}" title="Edit profile">
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M17 3a2.85 2.83 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5Z" /></svg>
          </button>
          <button type="button" class="icon-btn icon-btn-danger" data-delete-profile="${escapeHtml(p.id)}" title="Delete profile">
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 6h18" /><path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6" /><path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2" /></svg>
          </button>
        `
        : '';

      return `
        <article class="item-row">
          <div class="item-main">
            <div class="ext-badge ext-archive" aria-hidden="true">PACK</div>
            <div class="item-info">
              <div class="item-header">
                <h3 class="item-name">${escapeHtml(p.name)}</h3>
                ${versionHtml}
                <span class="category-tag">${p.itemCount} ${p.itemCount === 1 ? 'file' : 'files'}</span>
              </div>
              ${descHtml}
              <div class="item-meta">
                <span class="meta-chip mono">${escapeHtml(p.zipFilename)}</span>
                <span class="meta-chip">${formatBytes(p.totalSize)}</span>
                <span class="meta-chip">${p.downloads || 0} ${p.downloads === 1 ? 'download' : 'downloads'}</span>
                ${authorHtml}
                <span class="meta-chip">${formatRelativeTime(p.updatedAt || p.createdAt)}</span>
              </div>
              ${tagsHtml}
              ${includedHtml}
            </div>
          </div>

          <div class="item-actions">
            <a class="btn btn-primary btn-sm" href="${escapeHtml(p.downloadPath)}" download="${escapeHtml(p.zipFilename)}" data-download-profile="${escapeHtml(p.id)}">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" /><polyline points="7 10 12 15 17 10" /><line x1="12" x2="12" y1="15" y2="3" /></svg>
              <span>Download .zip</span>
            </a>
            <button type="button" class="btn btn-secondary btn-sm" data-copy-link="${escapeHtml(p.downloadPath)}">Link</button>
            <button type="button" class="btn btn-secondary btn-sm mono" data-copy-curl="${escapeHtml(p.downloadPath)}">curl</button>
            ${manageBtns}
          </div>
        </article>
      `;
    })
    .join('');
}

els.profileList.addEventListener('click', (e) => {
  const linkBtn = e.target.closest('[data-copy-link]');
  if (linkBtn) {
    return copyText(`${window.location.origin}${linkBtn.dataset.copyLink}`, 'Profile download link copied');
  }
  const curlBtn = e.target.closest('[data-copy-curl]');
  if (curlBtn) {
    return copyText(`curl -LO "${window.location.origin}${curlBtn.dataset.copyCurl}"`, 'curl command copied');
  }
  const dlLink = e.target.closest('[data-download-profile]');
  if (dlLink) {
    setTimeout(loadProfiles, 900);
    return;
  }
  const editBtn = e.target.closest('[data-edit-profile]');
  if (editBtn) {
    const profile = state.profiles.find((p) => p.id === editBtn.dataset.editProfile);
    if (profile) openProfileModal(profile);
    return;
  }
  const deleteBtn = e.target.closest('[data-delete-profile]');
  if (deleteBtn) {
    const profile = state.profiles.find((p) => p.id === deleteBtn.dataset.deleteProfile);
    if (profile) openDeleteModal('profile', profile.id, profile.name);
  }
});

let profileSearchTimer;
els.profileSearchInput.addEventListener('input', () => {
  clearTimeout(profileSearchTimer);
  profileSearchTimer = setTimeout(() => {
    state.profileQuery = els.profileSearchInput.value.trim();
    loadProfiles();
  }, 160);
});

els.profileSortSelect.addEventListener('change', () => {
  state.profileSort = els.profileSortSelect.value;
  loadProfiles();
});

// Profile Create / Edit Modal
async function openProfileModal(existingProfile = null) {
  requireAuthorizedAction(async () => {
    await ensureAllItemsLoaded();
    els.profileError.classList.add('hidden');
    els.profileItemFilter.value = '';

    if (existingProfile) {
      els.profileModalTitle.textContent = 'Edit Profile / Modpack';
      els.profileEditId.value = existingProfile.id;
      els.profileName.value = existingProfile.name || '';
      els.profileVersion.value = existingProfile.version || '';
      els.profileTags.value = (existingProfile.tags || []).join(', ');
      els.profileDescription.value = existingProfile.description || '';
      state.profilePickerSelected = new Set(existingProfile.itemIds || []);
    } else {
      els.profileModalTitle.textContent = 'Create Profile / Modpack';
      els.profileEditId.value = '';
      els.profileName.value = '';
      els.profileVersion.value = '1.0.0';
      els.profileTags.value = '';
      els.profileDescription.value = '';
      state.profilePickerSelected = new Set();
    }

    renderProfileItemPicker();
    openModal(els.profileModal);
    els.profileName.focus();
  });
}

function renderProfileItemPicker() {
  const filter = els.profileItemFilter.value.trim().toLowerCase();
  const available = state.allItemsCache.filter((item) => {
    if (!filter) return true;
    return `${item.name} ${item.originalFilename} ${item.category} ${item.version || ''}`
      .toLowerCase()
      .includes(filter);
  });

  let selectedBytes = 0;
  for (const item of state.allItemsCache) {
    if (state.profilePickerSelected.has(item.id)) selectedBytes += item.size || 0;
  }
  const count = state.profilePickerSelected.size;
  els.profileSelectedSummary.textContent =
    count > 0 ? `${count} selected · ${formatBytes(selectedBytes)}` : '0 selected';

  if (!state.allItemsCache.length) {
    els.profileItemPicker.innerHTML =
      '<div class="hint-text" style="padding:12px;text-align:center;">Upload some plugins first before creating a profile.</div>';
    return;
  }

  if (!available.length) {
    els.profileItemPicker.innerHTML =
      '<div class="hint-text" style="padding:12px;text-align:center;">No plugins match your filter.</div>';
    return;
  }

  els.profileItemPicker.innerHTML = available
    .map((item) => {
      const checked = state.profilePickerSelected.has(item.id);
      return `
        <label class="picker-row${checked ? ' selected' : ''}">
          <span class="picker-row-left">
            <input type="checkbox" value="${escapeHtml(item.id)}" ${checked ? 'checked' : ''} />
            <span>
              <span class="picker-row-title">${escapeHtml(item.name)}</span>
              ${item.version ? `<span class="version-tag">v${escapeHtml(item.version.replace(/^v/i, ''))}</span>` : ''}
            </span>
          </span>
          <span class="picker-row-sub">${escapeHtml(item.category)} · ${formatBytes(item.size)}</span>
        </label>
      `;
    })
    .join('');
}

els.profileItemFilter.addEventListener('input', renderProfileItemPicker);
els.profileItemPicker.addEventListener('change', (e) => {
  const cb = e.target.closest('input[type="checkbox"]');
  if (!cb) return;
  if (cb.checked) state.profilePickerSelected.add(cb.value);
  else state.profilePickerSelected.delete(cb.value);
  renderProfileItemPicker();
});

els.newProfileBtn.addEventListener('click', () => openProfileModal(null));
els.emptyProfileBtn.addEventListener('click', () => openProfileModal(null));

els.profileForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  els.profileError.classList.add('hidden');
  els.profileSubmitBtn.disabled = true;

  const editId = els.profileEditId.value;
  const payload = {
    name: els.profileName.value.trim(),
    version: els.profileVersion.value.trim(),
    tags: els.profileTags.value.trim(),
    description: els.profileDescription.value.trim(),
    itemIds: Array.from(state.profilePickerSelected),
  };

  try {
    const res = await fetch(editId ? `/api/profiles/${encodeURIComponent(editId)}` : '/api/profiles', {
      method: editId ? 'PATCH' : 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Failed to save profile.');
    closeModal(els.profileModal);
    showToast(editId ? 'Profile updated' : 'Profile created');
    await loadProfiles();
    await loadItems();
  } catch (err) {
    els.profileError.textContent = err.message;
    els.profileError.classList.remove('hidden');
  } finally {
    els.profileSubmitBtn.disabled = false;
  }
});

// --- ADMIN ACCOUNTS MANAGEMENT ---

async function loadUsers() {
  if (!isAdmin()) return;
  try {
    const res = await fetch('/api/users');
    if (!res.ok) throw new Error('Failed to load accounts');
    const data = await res.json();
    state.users = data.users || [];
    renderUsers();
  } catch (err) {
    console.error(err);
    showToast('Could not load user accounts', 'error');
  }
}

function renderUsers() {
  els.usersList.innerHTML = state.users
    .map((u) => {
      const isSelf = state.user && u.id === state.user.id;
      const statusBadge = u.active
        ? ''
        : '<span class="role-pill role-disabled">disabled</span>';
      const selfBadge = isSelf ? '<span class="version-tag">you</span>' : '';

      return `
        <article class="item-row">
          <div class="item-main">
            <div class="ext-badge ext-default" aria-hidden="true">${escapeHtml((u.displayName || u.username).slice(0, 2).toUpperCase())}</div>
            <div class="item-info">
              <div class="item-header">
                <h3 class="item-name">${escapeHtml(u.displayName || u.username)}</h3>
                <span class="role-pill role-${escapeHtml(u.role)}">${escapeHtml(u.role)}</span>
                ${statusBadge}
                ${selfBadge}
              </div>
              <div class="item-meta">
                <span class="meta-chip mono">@${escapeHtml(u.username)}</span>
                <span class="meta-chip">Created ${formatRelativeTime(u.createdAt)}</span>
              </div>
            </div>
          </div>

          <div class="item-actions">
            <button type="button" class="btn btn-secondary btn-sm" data-edit-user="${escapeHtml(u.id)}">Edit</button>
            ${
              !isSelf
                ? `<button type="button" class="icon-btn icon-btn-danger" data-delete-user="${escapeHtml(u.id)}" title="Delete account">
                    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 6h18" /><path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6" /><path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2" /></svg>
                  </button>`
                : ''
            }
          </div>
        </article>
      `;
    })
    .join('');
}

function openUserModal(existingUser = null) {
  els.userError.classList.add('hidden');
  if (existingUser) {
    els.userModalTitle.textContent = `Edit @${existingUser.username}`;
    els.userEditId.value = existingUser.id;
    els.userUsername.value = existingUser.username;
    els.userDisplayName.value = existingUser.displayName || '';
    els.userRole.value = existingUser.role;
    els.userActive.checked = existingUser.active !== false;
    els.userPassword.value = '';
    els.userPassword.required = false;
    els.userPasswordLabel.innerHTML = 'New password <span class="label-muted">(leave blank to keep current)</span>';
  } else {
    els.userModalTitle.textContent = 'Add Account';
    els.userEditId.value = '';
    els.userUsername.value = '';
    els.userDisplayName.value = '';
    els.userRole.value = 'uploader';
    els.userActive.checked = true;
    els.userPassword.value = '';
    els.userPassword.required = true;
    els.userPasswordLabel.innerHTML = 'Password <span class="label-muted">(min 6 chars)</span>';
  }
  openModal(els.userModal);
  els.userUsername.focus();
}

els.newUserBtn.addEventListener('click', () => openUserModal(null));

els.usersList.addEventListener('click', (e) => {
  const editBtn = e.target.closest('[data-edit-user]');
  if (editBtn) {
    const user = state.users.find((u) => u.id === editBtn.dataset.editUser);
    if (user) openUserModal(user);
    return;
  }
  const delBtn = e.target.closest('[data-delete-user]');
  if (delBtn) {
    const user = state.users.find((u) => u.id === delBtn.dataset.deleteUser);
    if (user) openDeleteModal('user', user.id, `@${user.username}`);
  }
});

els.userForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  els.userError.classList.add('hidden');
  els.userSubmitBtn.disabled = true;

  const editId = els.userEditId.value;
  const payload = {
    username: els.userUsername.value.trim(),
    displayName: els.userDisplayName.value.trim(),
    role: els.userRole.value,
    active: els.userActive.checked,
  };
  if (els.userPassword.value) {
    payload.password = els.userPassword.value;
  }

  try {
    const res = await fetch(editId ? `/api/users/${encodeURIComponent(editId)}` : '/api/users', {
      method: editId ? 'PATCH' : 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Failed to save account.');
    closeModal(els.userModal);
    showToast(editId ? 'Account updated' : `Account @${data.user.username} created`);
    await loadUsers();
    // If admin edited their own account, refresh session display
    if (state.user && data.user.id === state.user.id) {
      state.user = data.user;
      syncAuthUI();
    }
  } catch (err) {
    els.userError.textContent = err.message;
    els.userError.classList.remove('hidden');
  } finally {
    els.userSubmitBtn.disabled = false;
  }
});

// --- GENERIC DELETE MODAL ---

function openDeleteModal(type, id, label) {
  state.pendingDelete = { type, id, label };
  els.deleteError.classList.add('hidden');
  if (type === 'item') {
    els.deleteModalTitle.textContent = 'Delete file?';
    els.deleteConfirmText.innerHTML = `This will permanently delete <strong>${escapeHtml(label)}</strong> from disk and remove it from any profiles.`;
  } else if (type === 'profile') {
    els.deleteModalTitle.textContent = 'Delete profile?';
    els.deleteConfirmText.innerHTML = `This will delete the profile <strong>${escapeHtml(label)}</strong>. The individual plugins inside it will remain in the vault.`;
  } else if (type === 'user') {
    els.deleteModalTitle.textContent = 'Delete account?';
    els.deleteConfirmText.innerHTML = `This will permanently delete account <strong>${escapeHtml(label)}</strong> and revoke its active sessions.`;
  }
  openModal(els.deleteModal);
}

els.confirmDeleteBtn.addEventListener('click', async () => {
  if (!state.pendingDelete) return;
  const { type, id } = state.pendingDelete;
  els.confirmDeleteBtn.disabled = true;
  els.deleteError.classList.add('hidden');

  const endpoint =
    type === 'item'
      ? `/api/items/${encodeURIComponent(id)}`
      : type === 'profile'
        ? `/api/profiles/${encodeURIComponent(id)}`
        : `/api/users/${encodeURIComponent(id)}`;

  try {
    const res = await fetch(endpoint, { method: 'DELETE' });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Delete failed.');
    closeModal(els.deleteModal);
    showToast(type === 'item' ? 'File deleted' : type === 'profile' ? 'Profile deleted' : 'Account deleted');
    if (type === 'item') await loadItems();
    if (type === 'profile') {
      await loadProfiles();
      await loadItems();
    }
    if (type === 'user') await loadUsers();
  } catch (err) {
    els.deleteError.textContent = err.message;
    els.deleteError.classList.remove('hidden');
  } finally {
    els.confirmDeleteBtn.disabled = false;
  }
});

async function refreshAll() {
  await Promise.all([loadItems(), loadProfiles()]);
  if (isAdmin() && state.tab === 'accounts') {
    await loadUsers();
  }
}

// Initialize
(async function init() {
  await loadAuthAndConfig();
  await Promise.all([loadItems(), loadProfiles()]);
})();
