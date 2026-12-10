const TOKEN_KEY = 'paylite_token';

const $ = (id) => document.getElementById(id);

const money = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' });

// One id per transfer the user is filling in.
let transferId = newTransferId();

function newTransferId() {
  if (window.crypto && typeof window.crypto.randomUUID === 'function') {
    return window.crypto.randomUUID();
  }
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    return (c === 'x' ? r : (r & 0x3) | 0x8).toString(16);
  });
}

async function api(path, options = {}) {
  const token = localStorage.getItem(TOKEN_KEY);
  const res = await fetch(path, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(options.headers || {}),
    },
  });

  if (res.status === 401 && path !== '/api/login') {
    localStorage.removeItem(TOKEN_KEY);
    showLogin();
    throw new Error('Please log in.');
  }

  const body = res.status === 204 ? null : await res.json().catch(() => null);
  if (!res.ok) {
    throw new Error((body && body.error) || 'Something went wrong.');
  }
  return body;
}

function showToast(message) {
  const toast = $('toast');
  toast.textContent = message;
  toast.hidden = false;
  clearTimeout(showToast.timer);
  showToast.timer = setTimeout(() => (toast.hidden = true), 3000);
}

function showLogin() {
  $('login-view').hidden = false;
  $('dashboard-view').hidden = true;
  $('topbar-user').hidden = true;
}

async function showDashboard() {
  $('login-view').hidden = true;
  $('dashboard-view').hidden = false;
  $('topbar-user').hidden = false;
  await Promise.all([loadProfile(), loadContacts(), loadTransfers()]);
}

async function loadProfile() {
  const me = await api('/api/me');
  $('user-name').textContent = me.name;
  $('balance').textContent = money.format(me.balance);
}

async function loadContacts() {
  const contacts = await api('/api/contacts');
  $('recipient').innerHTML = contacts
    .map((c) => `<option value="${c.id}">${c.name} (${c.handle})</option>`)
    .join('');
}

async function loadTransfers() {
  const transfers = await api('/api/transfers');
  $('no-transfers').hidden = transfers.length > 0;
  $('transfer-list').innerHTML = transfers
    .map((t) => {
      const when = new Date(t.createdAt).toLocaleString();
      const note = t.note ? ` · ${escapeHtml(t.note)}` : '';
      return `<li>
        <div>
          <div class="transfer-name">${escapeHtml(t.recipientName)}</div>
          <div class="transfer-meta">${when}${note} · ${t.reference}</div>
        </div>
        <div class="transfer-amount">-${money.format(t.amount)}</div>
      </li>`;
    })
    .join('');
}

function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, (ch) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
  }[ch]));
}

$('login-form').addEventListener('submit', async (event) => {
  event.preventDefault();
  $('login-error').textContent = '';
  try {
    const { token } = await api('/api/login', {
      method: 'POST',
      body: JSON.stringify({ email: $('login-email').value, password: $('login-password').value }),
    });
    localStorage.setItem(TOKEN_KEY, token);
    $('login-form').reset();
    await showDashboard();
  } catch (err) {
    $('login-error').textContent = err.message;
  }
});

$('send-form').addEventListener('submit', async (event) => {
  event.preventDefault();
  $('send-error').textContent = '';

  const recipient = $('recipient');
  const recipientName = recipient.options[recipient.selectedIndex]?.text.split(' (')[0] || '';
  const amount = $('amount').value;

  try {
    const result = await api('/api/transfers', {
      method: 'POST',
      body: JSON.stringify({
        transferId,
        recipientId: recipient.value,
        amount,
        note: $('note').value,
      }),
    });

    showToast(`Sent ${money.format(result.transfer.amount)} to ${recipientName}`);
    $('balance').textContent = money.format(result.balance);
    $('amount').value = '';
    $('note').value = '';
    transferId = newTransferId();
    await loadTransfers();
  } catch (err) {
    $('send-error').textContent = err.message;
  }
});

$('logout-button').addEventListener('click', async () => {
  try {
    await api('/api/logout', { method: 'POST' });
  } finally {
    localStorage.removeItem(TOKEN_KEY);
    showLogin();
  }
});

$('reset-button').addEventListener('click', async () => {
  await api('/api/demo/reset', { method: 'POST' });
  transferId = newTransferId();
  await showDashboard();
  showToast('Demo data reset');
});

if (localStorage.getItem(TOKEN_KEY)) {
  showDashboard().catch(showLogin);
} else {
  showLogin();
}
