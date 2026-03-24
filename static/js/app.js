const BASE = '';
const state = {
  page: 'dashboard',
  cart: [],
  items: [],
  katalog: [],
  charts: {}
};

const rupiah = (n) => {
  if (n == null || isNaN(n)) return 'Rp 0';
  return 'Rp ' + Number(n).toLocaleString('id-ID');
};

const fmt = (n, dec = 2) => {
  if (!n && n !== 0) return '-';
  const num = Number(n);
  return num % 1 === 0 ? num.toLocaleString('id-ID') : num.toLocaleString('id-ID', { maximumFractionDigits: dec });
};

const fmtDate = (d) => {
  if (!d) return '-';
  return new Date(d + 'T00:00:00').toLocaleDateString('id-ID', { day: '2-digit', month: 'short', year: 'numeric' });
};

const api = {
  get: async (url) => {
    const r = await fetch(BASE + url);
    if (!r.ok) throw new Error(await r.text());
    return r.json();
  },
  post: async (url, body) => {
    const r = await fetch(BASE + url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body)
    });
    const data = await r.json();
    if (!r.ok) throw new Error(data.error || 'Terjadi kesalahan');
    return data;
  },
  put: async (url, body) => {
    const r = await fetch(BASE + url, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body)
    });
    const data = await r.json();
    if (!r.ok) throw new Error(data.error || 'Terjadi kesalahan');
    return data;
  },
  delete: async (url) => {
    const r = await fetch(BASE + url, { method: 'DELETE' });
    if (!r.ok) throw new Error('Gagal menghapus');
    return r.json();
  }
};

function toast(msg, type = 'info') {
  const icons = { success: '✓', error: '✕', info: 'ℹ' };
  const el = document.createElement('div');
  el.className = `toast ${type}`;
  el.innerHTML = `<span>${icons[type] || 'ℹ'}</span><span>${msg}</span>`;
  document.getElementById('toast-container').appendChild(el);
  setTimeout(() => el.remove(), 3100);
}

function openModal(html) {
  document.getElementById('modal-body').innerHTML = html;
  document.getElementById('modal-overlay').classList.add('open');
}
function closeModal(e) {
  if (!e || e.target.id === 'modal-overlay' || e.target.closest('#modal-close-btn')) {
    document.getElementById('modal-overlay').classList.remove('open');
  }
}
function closeModalForce() {
  document.getElementById('modal-overlay').classList.remove('open');
}

// ─── STRUK ────────────────────────────────────────────
function showStruk(trx) {
  const items_rows = trx.paket.map(p => `
    <div style="margin:8px 0">
      <div class="struk-item-name">${p.nama}</div>
      <div class="struk-item-detail">${p.qty} x ${rupiah(p.harga_jual)}</div>
      <div style="display:flex;justify-content:space-between;margin-top:2px">
        <span style="font-size:11px;color:#777">HPP: ${rupiah(p.hpp * p.qty)}</span>
        <span style="font-weight:700">${rupiah(p.sub_total)}</span>
      </div>
    </div>
  `).join('<hr style="border:none;border-top:1px dashed #eee;margin:4px 0">');

  const totalHpp = trx.paket.reduce((s, p) => s + p.hpp * p.qty, 0);
  const margin = trx.total - totalHpp;

  document.getElementById('struk-content').innerHTML = `
    <div class="struk-header">
      <div class="struk-brand">HPP SYSTEM</div>
      <div class="struk-tagline">Sistem Perhitungan Harga Pokok Produksi</div>
    </div>
    <hr class="struk-divider">
    <div class="struk-row"><span>No. Struk</span><span><b>${trx.struk_no}</b></span></div>
    <div class="struk-row"><span>Tanggal</span><span>${fmtDate(trx.tanggal)}</span></div>
    <div class="struk-row"><span>Pelanggan</span><span>${trx.pelanggan || '-'}</span></div>
    ${trx.catatan ? `<div class="struk-row"><span>Catatan</span><span>${trx.catatan}</span></div>` : ''}
    <hr class="struk-divider">
    <div style="font-size:11px;font-weight:700;letter-spacing:1px;color:#555;margin-bottom:6px">DETAIL PESANAN</div>
    ${items_rows}
    <hr class="struk-divider">
    <div class="struk-row" style="font-size:12px"><span>Total HPP</span><span>${rupiah(totalHpp)}</span></div>
    <div class="struk-row" style="font-size:12px"><span>Total Margin</span><span style="color:green">+${rupiah(margin)}</span></div>
    <hr class="struk-divider">
    <div class="struk-total-row"><span>TOTAL</span><span>${rupiah(trx.total)}</span></div>
    <div class="struk-footer">
      <div>═══════════════════</div>
      <div>Terima kasih atas kepercayaan Anda</div>
      <div style="margin-top:4px;font-size:10px">${new Date().toLocaleString('id-ID')}</div>
    </div>
  `;
  document.getElementById('struk-overlay').classList.add('open');
}
function closeStruk() {
  document.getElementById('struk-overlay').classList.remove('open');
}

function toggleSidebar() {
  const sidebar = document.getElementById('sidebar');
  const overlay = document.getElementById('sidebar-overlay');
  sidebar.classList.toggle('open');
  overlay.classList.toggle('open');
}
function closeSidebar() {
  document.getElementById('sidebar').classList.remove('open');
  document.getElementById('sidebar-overlay').classList.remove('open');
}

// ─── NAVIGATION ──────────────────────────────────────
async function navigate(page) {
  state.page = page;
  closeSidebar();

  const titles = {
    dashboard: 'Dashboard',
    barang: 'Manajemen Barang',
    masuk: 'Barang Masuk',
    katalog: 'Katalog Paket',
    keranjang: 'Keranjang',
    laporan: 'Laporan & Struk'
  };
  document.getElementById('page-title').textContent = titles[page] || page;

  document.querySelectorAll('.nav-item').forEach(el => el.classList.remove('active'));
  const active = document.querySelector(`[data-page="${page}"]`);
  if (active) active.classList.add('active');

  document.getElementById('content').innerHTML = `
    <div class="loading-screen">
      <div class="loading-spinner"></div>
      <p>Memuat...</p>
    </div>`;

  // Destroy existing charts
  Object.values(state.charts).forEach(c => { try { c.destroy(); } catch(e){} });
  state.charts = {};

  const pages = { dashboard, barang, masuk, katalog, keranjang, laporan };
  if (pages[page]) await pages[page]();
  else document.getElementById('content').innerHTML = '<div class="page"><p>Halaman tidak ditemukan.</p></div>';
}

async function updateSaldoDisplay() {
  try {
    const d = await api.get('/api/dashboard');
    const val = rupiah(d.saldo);
    document.getElementById('sidebar-saldo').textContent = val;
    document.getElementById('topbar-saldo').textContent = val;
  } catch (e) {}
}

// ─── PAGE: DASHBOARD ──────────────────────────────────
async function dashboard() {
  const [d, g] = await Promise.all([
    api.get('/api/dashboard'),
    api.get('/api/grafik')
  ]);

  const labaColor = d.laba >= 0 ? 'green' : 'red';

  document.getElementById('content').innerHTML = `
    <div class="page">
      <div class="page-header">
        <div class="page-header-left">
          <h2>DASHBOARD</h2>
          <p>Ringkasan kondisi keuangan & operasional</p>
        </div>
      </div>

      <div class="stats-grid">
        <div class="stat-card amber">
          <div class="stat-icon">◈</div>
          <div class="stat-label">Saldo Saat Ini</div>
          <div class="stat-value">${rupiah(d.saldo)}</div>
          <div class="stat-sub">Modal yang tersedia</div>
        </div>
        <div class="stat-card teal">
          <div class="stat-icon">↑</div>
          <div class="stat-label">Total Uang Masuk</div>
          <div class="stat-value">${rupiah(d.total_masuk)}</div>
          <div class="stat-sub">Dari penjualan paket</div>
        </div>
        <div class="stat-card red">
          <div class="stat-icon">↓</div>
          <div class="stat-label">Total Uang Keluar</div>
          <div class="stat-value">${rupiah(d.total_keluar)}</div>
          <div class="stat-sub">Pembelian bahan baku</div>
        </div>
        <div class="stat-card ${labaColor}">
          <div class="stat-icon">★</div>
          <div class="stat-label">Laba Bersih</div>
          <div class="stat-value">${rupiah(d.laba)}</div>
          <div class="stat-sub">Masuk − Keluar</div>
        </div>
        <div class="stat-card purple">
          <div class="stat-icon">⬚</div>
          <div class="stat-label">Total Jenis Barang</div>
          <div class="stat-value">${d.total_items}</div>
          <div class="stat-sub">Item dalam gudang</div>
        </div>
        <div class="stat-card amber">
          <div class="stat-icon">▦</div>
          <div class="stat-label">Paket Katalog</div>
          <div class="stat-value">${d.total_katalog}</div>
          <div class="stat-sub">Paket tersedia</div>
        </div>
      </div>

      <div class="charts-grid">
        <div class="chart-card">
          <div class="chart-card-header">
            <div>
              <div class="chart-card-title">TREN KEUANGAN BULANAN</div>
              <div class="chart-card-sub">Uang masuk vs uang keluar per bulan</div>
            </div>
          </div>
          <div class="chart-wrap"><canvas id="chart-monthly"></canvas></div>
        </div>
        <div class="chart-card">
          <div class="chart-card-header">
            <div>
              <div class="chart-card-title">TREN PRODUK</div>
              <div class="chart-card-sub">Item/produk terlaris</div>
            </div>
          </div>
          <div class="chart-wrap"><canvas id="chart-top"></canvas></div>
        </div>
      </div>

      ${d.low_stock && d.low_stock.length > 0 ? `
      <div class="table-card mb-16" style="margin-bottom:16px">
        <div class="table-card-header">
          <div class="table-card-title text-red">⚠ STOK HAMPIR HABIS</div>
        </div>
        <div style="padding:16px">
          <div class="low-stock-grid">
            ${d.low_stock.map(i => `
              <div class="low-stock-item">
                <div class="low-stock-name">${i.nama}</div>
                <div class="low-stock-stok">${fmt(i.stok)} ${i.satuan}</div>
              </div>
            `).join('')}
          </div>
        </div>
      </div>` : ''}

      <div style="display:grid;grid-template-columns:1fr 1fr;gap:16px">
        <div class="table-card">
          <div class="table-card-header">
            <div class="table-card-title">TRANSAKSI MASUK TERBARU</div>
            <button class="btn btn-ghost btn-sm" onclick="navigate('masuk')">Lihat Semua</button>
          </div>
          <div class="table-wrap">
            <table>
              <thead><tr><th>Tanggal</th><th>Supplier</th><th>Total</th></tr></thead>
              <tbody>
                ${d.recent_masuk.length ? d.recent_masuk.map(t => `
                  <tr>
                    <td class="td-mono">${fmtDate(t.tanggal)}</td>
                    <td>${t.supplier || '-'}</td>
                    <td class="td-mono text-amber">${rupiah(t.total)}</td>
                  </tr>`).join('') : '<tr class="empty-row"><td colspan="3">Belum ada transaksi</td></tr>'}
              </tbody>
            </table>
          </div>
        </div>
        <div class="table-card">
          <div class="table-card-header">
            <div class="table-card-title">PENJUALAN TERBARU</div>
            <button class="btn btn-ghost btn-sm" onclick="navigate('laporan')">Lihat Semua</button>
          </div>
          <div class="table-wrap">
            <table>
              <thead><tr><th>Struk</th><th>Pelanggan</th><th>Total</th></tr></thead>
              <tbody>
                ${d.recent_keluar.length ? d.recent_keluar.map(t => `
                  <tr>
                    <td class="td-mono"><span class="badge badge-teal">${t.struk_no}</span></td>
                    <td>${t.pelanggan || '-'}</td>
                    <td class="td-mono text-teal">${rupiah(t.total)}</td>
                  </tr>`).join('') : '<tr class="empty-row"><td colspan="3">Belum ada penjualan</td></tr>'}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>`;

  // Charts
  const ctx1 = document.getElementById('chart-monthly').getContext('2d');
  state.charts.monthly = new Chart(ctx1, {
    type: 'bar',
    data: {
      labels: g.monthly.labels.length ? g.monthly.labels : ['No Data'],
      datasets: [
        {
          label: 'Uang Masuk',
          data: g.monthly.masuk,
          backgroundColor: 'rgba(20,184,166,0.6)',
          borderColor: '#14b8a6',
          borderWidth: 1.5,
          borderRadius: 4
        },
        {
          label: 'Uang Keluar',
          data: g.monthly.keluar,
          backgroundColor: 'rgba(244,63,94,0.5)',
          borderColor: '#f43f5e',
          borderWidth: 1.5,
          borderRadius: 4
        }
      ]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: { labels: { color: '#94a3b8', font: { family: 'Plus Jakarta Sans', size: 12 } } },
        tooltip: {
          callbacks: { label: (ctx) => ` ${ctx.dataset.label}: ${rupiah(ctx.raw)}` }
        }
      },
      scales: {
        x: { ticks: { color: '#475569' }, grid: { color: 'rgba(255,255,255,0.04)' } },
        y: {
          ticks: {
            color: '#475569',
            callback: (v) => 'Rp ' + (v >= 1000000 ? (v/1000000).toFixed(1)+'jt' : (v/1000).toFixed(0)+'rb')
          },
          grid: { color: 'rgba(255,255,255,0.04)' }
        }
      }
    }
  });

  const ctx2 = document.getElementById('chart-top').getContext('2d');
  state.charts.top = new Chart(ctx2, {
    type: 'doughnut',
    data: {
      labels: g.top_items.labels.length ? g.top_items.labels : ['Belum ada data'],
      datasets: [{
        data: g.top_items.values.length ? g.top_items.values : [1],
        backgroundColor: ['#f59e0b','#14b8a6','#a855f7','#f43f5e','#22c55e','#3b82f6','#ec4899','#84cc16'],
        borderWidth: 0,
        hoverOffset: 6
      }]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: {
          position: 'bottom',
          labels: { color: '#94a3b8', font: { family: 'Plus Jakarta Sans', size: 11 }, padding: 12, boxWidth: 12 }
        }
      },
      cutout: '60%'
    }
  });

  updateSaldoDisplay();
}

async function barang() {
  state.items = await api.get('/api/items');

  const rows = state.items.length
    ? state.items.map(i => `
        <tr>
          <td><span class="badge badge-gray">${i.id}</span></td>
          <td class="td-bold">${i.nama}</td>
          <td>${i.satuan}</td>
          <td class="td-mono">${rupiah(i.harga_satuan)}</td>
          <td>
            <span class="td-mono ${i.stok < 10 ? 'text-red' : 'text-green'}">${fmt(i.stok)}</span>
            ${i.stok < 10 ? '<span class="badge badge-red" style="margin-left:6px">Rendah</span>' : ''}
          </td>
          <td>
            <div class="flex gap-8">
              <button class="btn btn-ghost btn-sm" onclick="editBarang('${i.id}')">Edit</button>
              <button class="btn btn-red btn-sm" onclick="hapusBarang('${i.id}', '${i.nama}')">Hapus</button>
            </div>
          </td>
        </tr>`).join('')
    : '<tr class="empty-row"><td colspan="6">Belum ada barang. Tambahkan barang baru!</td></tr>';

  document.getElementById('content').innerHTML = `
    <div class="page">
      <div class="page-header">
        <div class="page-header-left">
          <h2>MANAJEMEN BARANG</h2>
          <p>Kelola item bahan baku & stok gudang</p>
        </div>
        <button class="btn btn-primary" onclick="tambahBarang()">+ Tambah Barang</button>
      </div>
      <div class="table-card">
        <div class="table-card-header">
          <div class="table-card-title">DAFTAR BARANG</div>
          <span class="badge badge-amber">${state.items.length} Item</span>
        </div>
        <div class="table-wrap">
          <table>
            <thead>
              <tr>
                <th>ID</th><th>Nama Barang</th><th>Satuan</th>
                <th>Harga Satuan</th><th>Stok</th><th>Aksi</th>
              </tr>
            </thead>
            <tbody>${rows}</tbody>
          </table>
        </div>
      </div>
    </div>`;
}

function formBarang(item = null) {
  return `
    <div class="modal-header">
      <div class="modal-title">${item ? 'EDIT BARANG' : 'TAMBAH BARANG'}</div>
      <button class="modal-close" id="modal-close-btn" onclick="closeModalForce()">✕</button>
    </div>
    <div class="modal-body">
      <div class="form-row">
        <div class="form-group">
          <label class="form-label">Nama Barang *</label>
          <input id="f-nama" class="form-control" placeholder="cth: Tepung Terigu" value="${item?.nama||''}">
        </div>
        <div class="form-group">
          <label class="form-label">Satuan *</label>
          <input id="f-satuan" class="form-control" placeholder="cth: kg, liter, butir" value="${item?.satuan||''}">
        </div>
      </div>
      <div class="form-row">
        <div class="form-group">
          <label class="form-label">Harga Satuan (Rp) *</label>
          <input id="f-harga" type="number" class="form-control" placeholder="0" value="${item?.harga_satuan||''}">
        </div>
        <div class="form-group">
          <label class="form-label">Stok Awal</label>
          <input id="f-stok" type="number" class="form-control" placeholder="0" value="${item?.stok||'0'}">
        </div>
      </div>
    </div>
    <div class="modal-footer">
      <button class="btn btn-ghost" onclick="closeModalForce()">Batal</button>
      <button class="btn btn-primary" onclick="${item ? `saveEditBarang('${item.id}')` : 'saveTambahBarang()'}">
        ${item ? 'Simpan Perubahan' : 'Tambah Barang'}
      </button>
    </div>`;
}

function tambahBarang() { openModal(formBarang()); }

function editBarang(id) {
  const item = state.items.find(i => i.id === id);
  if (item) openModal(formBarang(item));
}

async function saveTambahBarang() {
  const nama = document.getElementById('f-nama').value.trim();
  const satuan = document.getElementById('f-satuan').value.trim();
  const harga = parseFloat(document.getElementById('f-harga').value);
  const stok = parseFloat(document.getElementById('f-stok').value || 0);
  if (!nama || !satuan || !harga) return toast('Harap isi semua field wajib!', 'error');
  try {
    await api.post('/api/items', { nama, satuan, harga_satuan: harga, stok });
    toast('Barang berhasil ditambahkan!', 'success');
    closeModalForce();
    barang();
  } catch (e) { toast(e.message, 'error'); }
}

async function saveEditBarang(id) {
  const nama = document.getElementById('f-nama').value.trim();
  const satuan = document.getElementById('f-satuan').value.trim();
  const harga = parseFloat(document.getElementById('f-harga').value);
  const stok = parseFloat(document.getElementById('f-stok').value || 0);
  if (!nama || !satuan || !harga) return toast('Harap isi semua field wajib!', 'error');
  try {
    await api.put(`/api/items/${id}`, { nama, satuan, harga_satuan: harga, stok });
    toast('Barang berhasil diperbarui!', 'success');
    closeModalForce();
    barang();
  } catch (e) { toast(e.message, 'error'); }
}

async function hapusBarang(id, nama) {
  if (!confirm(`Hapus barang "${nama}"? Aksi ini tidak bisa dibatalkan.`)) return;
  try {
    await api.delete(`/api/items/${id}`);
    toast(`"${nama}" berhasil dihapus`, 'success');
    barang();
  } catch (e) { toast(e.message, 'error'); }
}

async function masuk() {
  state.items = await api.get('/api/items');
  const riwayat = await api.get('/api/transaksi/masuk');

  const rows = riwayat.length
    ? riwayat.map(t => `
        <tr>
          <td class="td-mono">${fmtDate(t.tanggal)}</td>
          <td>${t.supplier || '-'}</td>
          <td>${t.items.map(i => `${i.nama} (${fmt(i.qty)} ${i.satuan})`).join(', ')}</td>
          <td class="td-mono text-amber">${rupiah(t.total)}</td>
          <td class="text-sm">${t.keterangan || '-'}</td>
          <td><button class="btn btn-ghost btn-sm" onclick="detailMasuk('${t.id}')">Detail</button></td>
        </tr>`).join('')
    : '<tr class="empty-row"><td colspan="6">Belum ada transaksi masuk</td></tr>';

  document.getElementById('content').innerHTML = `
    <div class="page">
      <div class="page-header">
        <div class="page-header-left">
          <h2>BARANG MASUK</h2>
          <p>Catat pembelian bahan baku & tambah stok gudang</p>
        </div>
        <button class="btn btn-primary" onclick="formTambahMasuk()">+ Catat Barang Masuk</button>
      </div>
      <div class="table-card">
        <div class="table-card-header">
          <div class="table-card-title">RIWAYAT BARANG MASUK</div>
          <span class="badge badge-green">${riwayat.length} Transaksi</span>
        </div>
        <div class="table-wrap">
          <table>
            <thead>
              <tr><th>Tanggal</th><th>Supplier</th><th>Item</th><th>Total</th><th>Keterangan</th><th>Aksi</th></tr>
            </thead>
            <tbody>${rows}</tbody>
          </table>
        </div>
      </div>
    </div>`;
}

let masukItemCount = 0;
function formTambahMasuk() {
  masukItemCount = 1;
  const opts = state.items.map(i => `<option value="${i.id}" data-harga="${i.harga_satuan}" data-satuan="${i.satuan}">${i.nama} (${i.satuan})</option>`).join('');

  openModal(`
    <div class="modal-header">
      <div class="modal-title">CATAT BARANG MASUK</div>
      <button class="modal-close" onclick="closeModalForce()">✕</button>
    </div>
    <div class="modal-body">
      <div class="form-row">
        <div class="form-group">
          <label class="form-label">Tanggal *</label>
          <input id="m-tanggal" type="date" class="form-control" value="${new Date().toISOString().split('T')[0]}">
        </div>
        <div class="form-group">
          <label class="form-label">Supplier</label>
          <input id="m-supplier" class="form-control" placeholder="Nama supplier">
        </div>
      </div>
      <div class="form-group">
        <label class="form-label">Keterangan</label>
        <input id="m-ket" class="form-control" placeholder="Catatan tambahan (opsional)">
      </div>
      <div class="form-group">
        <div class="flex justify-between items-center mb-16" style="margin-bottom:8px">
          <label class="form-label" style="margin:0">ITEM BARANG *</label>
          <button class="btn btn-ghost btn-sm" onclick="addMasukRow()">+ Tambah Item</button>
        </div>
        <div id="masuk-rows" class="item-rows">
          <div class="item-row" id="masuk-row-0">
            <select class="form-control" id="mr-item-0" onchange="updateMasukHarga(0)">${opts}</select>
            <input type="number" class="form-control" id="mr-qty-0" placeholder="Qty" min="0.1" step="0.1" oninput="updateMasukTotal()">
            <input type="number" class="form-control" id="mr-harga-0" placeholder="Harga/satuan" oninput="updateMasukTotal()">
            <button class="btn btn-red btn-sm" onclick="removeMasukRow(0)">✕</button>
          </div>
        </div>
        <div id="masuk-total" class="hpp-preview mt-8" style="display:none">
          <div class="hpp-preview-row total"><span>TOTAL PEMBELIAN</span><span id="masuk-total-val">Rp 0</span></div>
        </div>
      </div>
    </div>
    <div class="modal-footer">
      <button class="btn btn-ghost" onclick="closeModalForce()">Batal</button>
      <button class="btn btn-primary" onclick="saveMasuk()">Simpan & Update Stok</button>
    </div>
  `);
  if (state.items.length) updateMasukHarga(0);
}

window._masukOpts = () => state.items.map(i =>
  `<option value="${i.id}" data-harga="${i.harga_satuan}" data-satuan="${i.satuan}">${i.nama} (${i.satuan})</option>`
).join('');

function addMasukRow() {
  const n = masukItemCount++;
  const opts = window._masukOpts();
  const row = document.createElement('div');
  row.className = 'item-row';
  row.id = `masuk-row-${n}`;
  row.innerHTML = `
    <select class="form-control" id="mr-item-${n}" onchange="updateMasukHarga(${n})">${opts}</select>
    <input type="number" class="form-control" id="mr-qty-${n}" placeholder="Qty" min="0.1" step="0.1" oninput="updateMasukTotal()">
    <input type="number" class="form-control" id="mr-harga-${n}" placeholder="Harga/satuan" oninput="updateMasukTotal()">
    <button class="btn btn-red btn-sm" onclick="removeMasukRow(${n})">✕</button>`;
  document.getElementById('masuk-rows').appendChild(row);
  updateMasukHarga(n);
}

function removeMasukRow(n) {
  const el = document.getElementById(`masuk-row-${n}`);
  if (el) el.remove();
  updateMasukTotal();
}

function updateMasukHarga(n) {
  const sel = document.getElementById(`mr-item-${n}`);
  if (!sel) return;
  const opt = sel.options[sel.selectedIndex];
  const harga = opt?.dataset?.harga || '';
  const h = document.getElementById(`mr-harga-${n}`);
  if (h && !h.value) h.value = harga;
  updateMasukTotal();
}

function updateMasukTotal() {
  let total = 0;
  document.querySelectorAll('[id^="masuk-row-"]').forEach(row => {
    const n = row.id.split('-')[2];
    const qty = parseFloat(document.getElementById(`mr-qty-${n}`)?.value || 0);
    const harga = parseFloat(document.getElementById(`mr-harga-${n}`)?.value || 0);
    total += qty * harga;
  });
  const el = document.getElementById('masuk-total');
  if (el) {
    el.style.display = total > 0 ? 'block' : 'none';
    document.getElementById('masuk-total-val').textContent = rupiah(total);
  }
}

async function saveMasuk() {
  const tanggal = document.getElementById('m-tanggal').value;
  const supplier = document.getElementById('m-supplier').value;
  const ket = document.getElementById('m-ket').value;
  const items = [];

  document.querySelectorAll('[id^="masuk-row-"]').forEach(row => {
    const n = row.id.split('-')[2];
    const item_id = document.getElementById(`mr-item-${n}`)?.value;
    const qty = parseFloat(document.getElementById(`mr-qty-${n}`)?.value);
    const harga = parseFloat(document.getElementById(`mr-harga-${n}`)?.value);
    if (item_id && qty > 0 && harga > 0) items.push({ item_id, qty, harga_satuan: harga });
  });

  if (!items.length) return toast('Tambahkan minimal 1 item!', 'error');

  try {
    await api.post('/api/transaksi/masuk', { tanggal, supplier, keterangan: ket, items });
    toast('Barang masuk berhasil dicatat!', 'success');
    closeModalForce();
    masuk();
    updateSaldoDisplay();
  } catch (e) { toast(e.message, 'error'); }
}

async function detailMasuk(id) {
  const riwayat = await api.get('/api/transaksi/masuk');
  const t = riwayat.find(r => r.id === id);
  if (!t) return;
  openModal(`
    <div class="modal-header">
      <div class="modal-title">DETAIL TRANSAKSI MASUK</div>
      <button class="modal-close" onclick="closeModalForce()">✕</button>
    </div>
    <div class="modal-body">
      <div class="form-row">
        <div><div class="form-label">Tanggal</div><div>${fmtDate(t.tanggal)}</div></div>
        <div><div class="form-label">Supplier</div><div>${t.supplier || '-'}</div></div>
      </div>
      <div class="mt-12">
        <div class="form-label">Item Barang</div>
        <ul class="detail-list mt-4">
          ${t.items.map(i => `<li><span>${i.nama} (${fmt(i.qty)} ${i.satuan})</span><span>${rupiah(i.sub_total)}</span></li>`).join('')}
        </ul>
      </div>
      <div class="mt-12 hpp-preview">
        <div class="hpp-preview-row total"><span>TOTAL</span><span>${rupiah(t.total)}</span></div>
      </div>
      ${t.keterangan ? `<div class="mt-8 text-sm" style="color:var(--text-3)">Catatan: ${t.keterangan}</div>` : ''}
    </div>
  `);
}

// ─── PAGE: KATALOG ────────────────────────────────────
async function katalog() {
  state.items = await api.get('/api/items');
  state.katalog = await api.get('/api/katalog');

  // Group by kategori
  const grouped = {};
  state.katalog.forEach(p => {
    const kat = p.kategori || 'Umum';
    if (!grouped[kat]) grouped[kat] = [];
    grouped[kat].push(p);
  });

  const renderCards = (list) => list.map(p => `
    <div class="katalog-card" id="pkgcard-${p.id}">
      <div style="display:flex;justify-content:space-between;align-items:flex-start;margin-bottom:6px">
        <div>
          <div class="katalog-card-name">${p.nama}</div>
          ${p.kategori ? `<span class="badge badge-purple" style="margin-bottom:4px">${p.kategori}</span>` : ''}
        </div>
        <span class="badge badge-gray">${p.id}</span>
      </div>
      <div class="katalog-card-desc">${p.deskripsi || 'Tidak ada deskripsi'}</div>
      <div class="katalog-card-items">
        ${p.items.map(i => `
          <div class="katalog-card-item">
            <span>${i.nama} ${i.type === 'custom' ? '<span class="badge badge-amber" style="font-size:9px;padding:1px 5px">custom</span>' : ''}</span>
            <span>${fmt(i.qty)} ${i.satuan}</span>
          </div>`).join('')}
      </div>
      <div class="katalog-stats">
        <div class="katalog-stat">
          <div class="katalog-stat-label">HPP</div>
          <div class="katalog-stat-val hpp">${rupiah(p.hpp)}</div>
        </div>
        <div class="katalog-stat">
          <div class="katalog-stat-label">Harga Jual</div>
          <div class="katalog-stat-val jual">${rupiah(p.harga_jual)}</div>
        </div>
        <div class="katalog-stat">
          <div class="katalog-stat-label">Margin</div>
          <div class="katalog-stat-val margin">+${rupiah(p.margin)}</div>
        </div>
      </div>
      <div class="katalog-card-actions">
        <button class="btn btn-teal btn-sm" style="flex:1" onclick="addToCart('${p.id}')">+ Keranjang</button>
        <button class="btn btn-ghost btn-sm" onclick="editKatalog('${p.id}')">✏</button>
        <button class="btn btn-red btn-sm" onclick="hapusKatalog('${p.id}','${p.nama.replace(/'/g,"\\'")}')">✕</button>
      </div>
    </div>`).join('');

  const groupedHTML = Object.keys(grouped).length > 0
    ? Object.entries(grouped).map(([kat, list]) => `
        <div class="mt-16">
          <div style="display:flex;align-items:center;gap:10px;margin-bottom:12px">
            <span class="badge badge-purple">${kat}</span>
            <span style="font-size:12px;color:var(--text-3)">${list.length} paket</span>
          </div>
          <div class="katalog-grid">${renderCards(list)}</div>
        </div>`).join('')
    : `<div style="text-align:center;color:var(--text-3);padding:60px 20px">
        <div style="font-size:40px;margin-bottom:12px">▦</div>
        <div style="font-size:15px;font-weight:600;margin-bottom:6px">Belum ada katalog</div>
        <div style="font-size:13px">Klik "Buat Paket Baru" untuk menambahkan paket pertama</div>
      </div>`;

  document.getElementById('content').innerHTML = `
    <div class="page">
      <div class="page-header">
        <div class="page-header-left">
          <h2>KATALOG PAKET</h2>
          <p>Kelola paket produk & perhitungan HPP otomatis</p>
        </div>
        <button class="btn btn-primary" onclick="formTambahKatalog()">+ Buat Paket Baru</button>
      </div>
      ${groupedHTML}
    </div>`;
}

// ─── FORM HELPER: KATALOG (shared by tambah & edit) ──
let katItemCount = 0;

function buildKatalogModal({ paket = null } = {}) {
  katItemCount = 0;
  const isEdit = !!paket;

  const invOpts = state.items.map(i =>
    `<option value="${i.id}" data-harga="${i.harga_satuan}" data-satuan="${i.satuan}">${i.nama} (${i.satuan})</option>`
  ).join('');

  // Pre-fill existing items if editing
  const existingRows = (paket?.items || []).map((item, idx) => {
    katItemCount = idx + 1;
    if (item.type === 'custom' || !item.item_id) {
      return buildCustomRow(idx, item);
    } else {
      return buildInventoryRow(idx, item, invOpts);
    }
  }).join('');

  if (!isEdit) katItemCount = 1;

  const firstRow = !isEdit
    ? (state.items.length
        ? buildInventoryRow(0, null, invOpts)
        : buildCustomRow(0, null))
    : '';

  return `
    <div class="modal-header">
      <div class="modal-title">${isEdit ? 'EDIT PAKET' : 'BUAT PAKET BARU'}</div>
      <button class="modal-close" onclick="closeModalForce()">✕</button>
    </div>
    <div class="modal-body">
      <div class="form-row">
        <div class="form-group">
          <label class="form-label">Nama Paket *</label>
          <input id="k-nama" class="form-control" placeholder="cth: Paket Roti Premium" value="${paket?.nama || ''}">
        </div>
        <div class="form-group">
          <label class="form-label">Kategori</label>
          <input id="k-kategori" class="form-control" placeholder="cth: Kue, Minuman, Snack" value="${paket?.kategori || ''}">
        </div>
      </div>
      <div class="form-group">
        <label class="form-label">Deskripsi</label>
        <input id="k-desc" class="form-control" placeholder="Deskripsi singkat paket (opsional)" value="${paket?.deskripsi || ''}">
      </div>

      <div class="form-group">
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px">
          <label class="form-label" style="margin:0">KOMPOSISI BAHAN / ITEM *</label>
          <div style="display:flex;gap:6px">
            ${state.items.length ? `<button class="btn btn-ghost btn-sm" onclick="addKatRow('inventory')" title="Tambah dari stok gudang">+ Dari Stok</button>` : ''}
            <button class="btn btn-outline btn-sm" onclick="addKatRow('custom')" title="Tambah item bebas">+ Item Bebas</button>
          </div>
        </div>
        <div style="font-size:11px;color:var(--text-3);margin-bottom:8px">
          💡 <b>Dari Stok</b>: pilih bahan dari gudang (stok akan terpotong saat checkout). 
          <b>Item Bebas</b>: masukkan nama & harga sendiri (tidak terhubung ke stok).
        </div>
        <div id="kat-rows" class="item-rows">
          ${existingRows}${firstRow}
        </div>
      </div>

      <div id="hpp-preview-box" class="hpp-preview" style="display:none;margin-top:12px">
        <div id="hpp-preview-rows"></div>
        <div class="hpp-preview-row total"><span>TOTAL HPP</span><span id="hpp-total-val">Rp 0</span></div>
      </div>

      <div class="form-group mt-12">
        <label class="form-label">Harga Jual (Rp) *</label>
        <input id="k-harga" type="number" class="form-control" placeholder="Masukkan harga jual"
          value="${paket?.harga_jual || ''}" oninput="updateMarginPreview()">
        <div id="margin-hint" class="form-hint"></div>
      </div>
    </div>
    <div class="modal-footer">
      <button class="btn btn-ghost" onclick="closeModalForce()">Batal</button>
      <button class="btn btn-primary" onclick="${isEdit ? `saveEditKatalog('${paket.id}')` : 'saveTambahKatalog()'}">
        ${isEdit ? '💾 Simpan Perubahan' : '✓ Simpan Paket'}
      </button>
    </div>`;
}

function buildInventoryRow(n, item = null, invOpts = null) {
  if (!invOpts) {
    invOpts = state.items.map(i =>
      `<option value="${i.id}" data-harga="${i.harga_satuan}" data-satuan="${i.satuan}">${i.nama} (${i.satuan})</option>`
    ).join('');
  }
  const selectedId = item?.item_id || '';
  const selOpts = invOpts.replace(`value="${selectedId}"`, `value="${selectedId}" selected`);
  return `
    <div class="item-row kat-row-inv" id="kat-row-${n}" data-type="inventory">
      <div style="display:flex;flex-direction:column;gap:4px">
        <span style="font-size:10px;color:var(--teal);letter-spacing:1px;font-weight:600">DARI STOK</span>
        <select class="form-control" id="kr-item-${n}" onchange="updateHppPreview()">${selOpts}</select>
      </div>
      <input type="number" class="form-control" id="kr-qty-${n}" placeholder="Qty"
        min="0.01" step="0.01" value="${item?.qty || ''}" oninput="updateHppPreview()">
      <div class="item-row-info" id="kr-info-${n}">-</div>
      <button class="btn btn-red btn-sm" onclick="removeKatRow(${n})">✕</button>
    </div>`;
}

function buildCustomRow(n, item = null) {
  return `
    <div class="item-row kat-row-custom" id="kat-row-${n}" data-type="custom"
      style="grid-template-columns:2fr 1fr 1fr 1fr auto">
      <div style="display:flex;flex-direction:column;gap:4px">
        <span style="font-size:10px;color:var(--amber);letter-spacing:1px;font-weight:600">ITEM BEBAS</span>
        <input class="form-control" id="kr-cnama-${n}" placeholder="Nama item"
          value="${item?.nama || ''}" oninput="updateHppPreview()">
      </div>
      <input class="form-control" id="kr-csatuan-${n}" placeholder="Satuan"
        value="${item?.satuan || ''}" style="align-self:flex-end">
      <input type="number" class="form-control" id="kr-charga-${n}" placeholder="Harga/sat"
        value="${item?.harga_satuan || ''}" oninput="updateHppPreview()" style="align-self:flex-end">
      <input type="number" class="form-control" id="kr-cqty-${n}" placeholder="Qty"
        min="0.01" step="0.01" value="${item?.qty || ''}" oninput="updateHppPreview()" style="align-self:flex-end">
      <button class="btn btn-red btn-sm" onclick="removeKatRow(${n})" style="align-self:flex-end">✕</button>
    </div>`;
}

function addKatRow(type = 'inventory') {
  const n = katItemCount++;
  const el = document.createElement('div');
  el.innerHTML = type === 'inventory' ? buildInventoryRow(n) : buildCustomRow(n);
  document.getElementById('kat-rows').appendChild(el.firstElementChild);
  if (type === 'inventory') updateHppPreview();
}

function removeKatRow(n) {
  const el = document.getElementById(`kat-row-${n}`);
  if (el) el.remove();
  updateHppPreview();
}

function updateHppPreview() {
  let total = 0;
  const rows_html = [];

  document.querySelectorAll('[id^="kat-row-"]').forEach(row => {
    const n = row.id.split('-')[2];
    const type = row.dataset.type;

    if (type === 'inventory') {
      const sel = document.getElementById(`kr-item-${n}`);
      const qty = parseFloat(document.getElementById(`kr-qty-${n}`)?.value || 0);
      if (!sel) return;
      const opt = sel.options[sel.selectedIndex];
      const harga = parseFloat(opt?.dataset?.harga || 0);
      const satuan = opt?.dataset?.satuan || '';
      const nama = opt?.text?.split(' (')[0] || '';
      const sub = qty * harga;
      total += sub;
      const info = document.getElementById(`kr-info-${n}`);
      if (info) info.textContent = qty > 0 ? `${rupiah(harga)}/${satuan} = ${rupiah(sub)}` : '-';
      if (nama && qty > 0) rows_html.push(`<div class="hpp-preview-row"><span>${nama} × ${fmt(qty)}</span><span>${rupiah(sub)}</span></div>`);
    } else {
      const nama = document.getElementById(`kr-cnama-${n}`)?.value || '';
      const harga = parseFloat(document.getElementById(`kr-charga-${n}`)?.value || 0);
      const qty = parseFloat(document.getElementById(`kr-cqty-${n}`)?.value || 0);
      const sub = qty * harga;
      total += sub;
      if (nama && qty > 0 && harga > 0) rows_html.push(`<div class="hpp-preview-row"><span>${nama} <span class="badge badge-amber" style="font-size:9px">custom</span> × ${fmt(qty)}</span><span>${rupiah(sub)}</span></div>`);
    }
  });

  const box = document.getElementById('hpp-preview-box');
  const previewRows = document.getElementById('hpp-preview-rows');
  if (box) {
    box.style.display = total > 0 ? 'block' : 'none';
    if (previewRows) previewRows.innerHTML = rows_html.join('');
    const totEl = document.getElementById('hpp-total-val');
    if (totEl) totEl.textContent = rupiah(total);
  }
  updateMarginPreview();
}

function updateMarginPreview() {
  const hargaEl = document.getElementById('k-harga');
  const hint = document.getElementById('margin-hint');
  if (!hargaEl || !hint) return;
  const hargaJual = parseFloat(hargaEl.value || 0);
  const totEl = document.getElementById('hpp-total-val');
  const hpp = parseFloat((totEl?.textContent || '0').replace(/[^0-9]/g, '')) || 0;
  if (hargaJual > 0 && hpp > 0) {
    const margin = hargaJual - hpp;
    const pct = ((margin / hpp) * 100).toFixed(1);
    hint.innerHTML = `Margin: <span class="${margin >= 0 ? 'text-green' : 'text-red'}">${rupiah(margin)} (${pct}%)</span>`;
  } else {
    hint.innerHTML = '';
  }
}

function collectKatalogItems() {
  const items = [];
  document.querySelectorAll('[id^="kat-row-"]').forEach(row => {
    const n = row.id.split('-')[2];
    const type = row.dataset.type;
    if (type === 'inventory') {
      const item_id = document.getElementById(`kr-item-${n}`)?.value;
      const qty = parseFloat(document.getElementById(`kr-qty-${n}`)?.value || 0);
      if (item_id && qty > 0) items.push({ item_id, qty });
    } else {
      const nama = document.getElementById(`kr-cnama-${n}`)?.value?.trim();
      const satuan = document.getElementById(`kr-csatuan-${n}`)?.value?.trim() || 'pcs';
      const harga_satuan = parseFloat(document.getElementById(`kr-charga-${n}`)?.value || 0);
      const qty = parseFloat(document.getElementById(`kr-cqty-${n}`)?.value || 0);
      if (nama && qty > 0 && harga_satuan > 0) items.push({ nama, satuan, harga_satuan, qty });
    }
  });
  return items;
}

function formTambahKatalog() {
  openModal(buildKatalogModal());
  setTimeout(updateHppPreview, 50);
}

async function editKatalog(id) {
  if (!state.katalog.length) state.katalog = await api.get('/api/katalog');
  if (!state.items.length) state.items = await api.get('/api/items');
  const paket = state.katalog.find(p => p.id === id);
  if (!paket) return toast('Paket tidak ditemukan', 'error');
  openModal(buildKatalogModal({ paket }));
  setTimeout(updateHppPreview, 50);
}

async function saveTambahKatalog() {
  const nama = document.getElementById('k-nama').value.trim();
  const desc = document.getElementById('k-desc').value.trim();
  const kategori = document.getElementById('k-kategori').value.trim();
  const harga_jual = parseFloat(document.getElementById('k-harga').value);
  if (!nama) return toast('Nama paket wajib diisi!', 'error');
  if (!harga_jual) return toast('Harga jual wajib diisi!', 'error');
  const items = collectKatalogItems();
  if (!items.length) return toast('Tambahkan minimal 1 bahan / item!', 'error');
  try {
    await api.post('/api/katalog', { nama, deskripsi: desc, kategori, items, harga_jual });
    toast('Paket berhasil dibuat!', 'success');
    closeModalForce();
    katalog();
  } catch (e) { toast(e.message, 'error'); }
}

async function saveEditKatalog(id) {
  const nama = document.getElementById('k-nama').value.trim();
  const desc = document.getElementById('k-desc').value.trim();
  const kategori = document.getElementById('k-kategori').value.trim();
  const harga_jual = parseFloat(document.getElementById('k-harga').value);
  if (!nama) return toast('Nama paket wajib diisi!', 'error');
  if (!harga_jual) return toast('Harga jual wajib diisi!', 'error');
  const items = collectKatalogItems();
  if (!items.length) return toast('Tambahkan minimal 1 bahan / item!', 'error');
  try {
    await api.put(`/api/katalog/${id}`, { nama, deskripsi: desc, kategori, items, harga_jual });
    toast('Paket berhasil diperbarui!', 'success');
    closeModalForce();
    katalog();
  } catch (e) { toast(e.message, 'error'); }
}

async function hapusKatalog(id, nama) {
  if (!confirm(`Hapus paket "${nama}"?`)) return;
  try {
    await api.delete(`/api/katalog/${id}`);
    toast('Paket dihapus!', 'success');
    katalog();
  } catch (e) { toast(e.message, 'error'); }
}

// ─── CART MANAGEMENT ─────────────────────────────────
function addToCart(pkg_id) {
  const pkg = state.katalog.find(p => p.id === pkg_id);
  if (!pkg) return;
  const existing = state.cart.find(c => c.pkg_id === pkg_id);
  if (existing) {
    existing.qty += 1;
    toast(`${pkg.nama} qty ditambah`, 'info');
  } else {
    state.cart.push({ pkg_id, nama: pkg.nama, qty: 1, harga_jual: pkg.harga_jual, hpp: pkg.hpp });
    toast(`${pkg.nama} ditambahkan ke keranjang`, 'success');
  }
  updateCartBadge();
  if (state.page === 'keranjang') renderCartPanel();
}

function updateCartBadge() {
  const total = state.cart.reduce((s, c) => s + c.qty, 0);
  const badge = document.getElementById('cart-badge');
  if (badge) {
    badge.textContent = total;
    badge.style.display = total > 0 ? 'inline' : 'none';
  }
}

// ─── PAGE: KERANJANG ──────────────────────────────────
async function keranjang() {
  state.katalog = await api.get('/api/katalog');

  const cards = state.katalog.map(p => {
    const inCart = state.cart.find(c => c.pkg_id === p.id);
    return `
      <div class="katalog-card selectable ${inCart ? 'in-cart' : ''}" onclick="addToCart('${p.id}')">
        ${inCart ? '<div style="position:absolute;top:10px;right:10px"><span class="badge badge-teal">×'+inCart.qty+' di keranjang</span></div>' : ''}
        <div class="katalog-card-name">${p.nama}</div>
        <div class="katalog-card-desc">${p.deskripsi || ''}</div>
        <div class="katalog-stats">
          <div class="katalog-stat">
            <div class="katalog-stat-label">HPP</div>
            <div class="katalog-stat-val hpp">${rupiah(p.hpp)}</div>
          </div>
          <div class="katalog-stat">
            <div class="katalog-stat-label">Harga</div>
            <div class="katalog-stat-val jual">${rupiah(p.harga_jual)}</div>
          </div>
          <div class="katalog-stat">
            <div class="katalog-stat-label">Margin</div>
            <div class="katalog-stat-val margin">${rupiah(p.margin)}</div>
          </div>
        </div>
        <div style="text-align:center;margin-top:8px">
          <span class="btn btn-outline btn-sm">Klik untuk tambah ke keranjang</span>
        </div>
      </div>`;
  }).join('') || '<div style="color:var(--text-3);padding:40px;text-align:center">Belum ada katalog tersedia</div>';

  document.getElementById('content').innerHTML = `
    <div class="page">
      <div class="page-header">
        <div class="page-header-left">
          <h2>KERANJANG PESANAN</h2>
          <p>Pilih paket dari katalog, tambahkan ke keranjang, lalu checkout</p>
        </div>
      </div>
      <div class="keranjang-layout">
        <div>
          <div class="table-card-header" style="margin-bottom:16px">
            <div class="table-card-title">PILIH DARI KATALOG</div>
          </div>
          <div class="katalog-grid">${cards}</div>
        </div>
        <div id="cart-panel-wrap"></div>
      </div>
    </div>`;

  renderCartPanel();
}

function renderCartPanel() {
  const wrap = document.getElementById('cart-panel-wrap');
  if (!wrap) return;

  const total = state.cart.reduce((s, c) => s + c.harga_jual * c.qty, 0);
  const totalHpp = state.cart.reduce((s, c) => s + c.hpp * c.qty, 0);
  const margin = total - totalHpp;

  const cartItems = state.cart.length
    ? state.cart.map(c => `
        <div class="cart-item">
          <div class="cart-item-name">${c.nama}</div>
          <div class="cart-qty-ctrl">
            <button class="cart-qty-btn" onclick="changeCartQty('${c.pkg_id}',-1)">−</button>
            <span class="cart-qty-num">${c.qty}</span>
            <button class="cart-qty-btn" onclick="changeCartQty('${c.pkg_id}',1)">+</button>
          </div>
          <div class="cart-item-price">${rupiah(c.harga_jual * c.qty)}</div>
          <button class="btn btn-red btn-sm" style="margin-left:4px" onclick="removeFromCart('${c.pkg_id}')">✕</button>
        </div>`).join('')
    : '<div class="cart-empty">🛒 Keranjang masih kosong.<br>Klik paket di sebelah kiri untuk menambahkan.</div>';

  wrap.innerHTML = `
    <div class="cart-panel">
      <div class="cart-header">
        <div class="cart-title">KERANJANG</div>
        <span class="cart-count">${state.cart.reduce((s,c)=>s+c.qty,0)} item</span>
      </div>
      <div class="cart-items">${cartItems}</div>
      ${state.cart.length ? `
      <div class="cart-footer">
        <div class="cart-total-row"><span style="color:var(--text-3)">Total HPP:</span><span class="text-mono text-red">${rupiah(totalHpp)}</span></div>
        <div class="cart-total-row"><span style="color:var(--text-3)">Margin:</span><span class="text-mono text-green">+${rupiah(margin)}</span></div>
        <div class="cart-total-row"><span style="font-weight:700">TOTAL:</span><span class="cart-total-val">${rupiah(total)}</span></div>
        <div class="cart-form">
          <div class="form-group">
            <input id="pelanggan-input" class="form-control" placeholder="Nama pelanggan">
          </div>
          <div class="form-group">
            <input id="catatan-input" class="form-control" placeholder="Catatan pesanan">
          </div>
          <button class="btn btn-primary w-full" onclick="doCheckout()">⚡ CHECKOUT & BUAT STRUK</button>
          <button class="btn btn-ghost w-full mt-8" onclick="clearCart()" style="margin-top:6px">Kosongkan Keranjang</button>
        </div>
      </div>` : ''}
    </div>`;
}

function changeCartQty(pkg_id, delta) {
  const item = state.cart.find(c => c.pkg_id === pkg_id);
  if (!item) return;
  item.qty = Math.max(1, item.qty + delta);
  updateCartBadge();
  renderCartPanel();
}

function removeFromCart(pkg_id) {
  state.cart = state.cart.filter(c => c.pkg_id !== pkg_id);
  updateCartBadge();
  if (state.page === 'keranjang') keranjang();
}

function clearCart() {
  if (!confirm('Kosongkan keranjang?')) return;
  state.cart = [];
  updateCartBadge();
  keranjang();
}

async function doCheckout() {
  if (!state.cart.length) return toast('Keranjang kosong!', 'error');
  const pelanggan = document.getElementById('pelanggan-input')?.value || '';
  const catatan = document.getElementById('catatan-input')?.value || '';

  const items = state.cart.map(c => ({ pkg_id: c.pkg_id, qty: c.qty }));

  try {
    const trx = await api.post('/api/checkout', { items, pelanggan, catatan });
    state.cart = [];
    updateCartBadge();
    toast('Pesanan berhasil! Struk sedang dicetak...', 'success');
    closeModalForce();
    showStruk(trx);
    updateSaldoDisplay();
  } catch (e) {
    toast(e.message, 'error');
  }
}

// ─── PAGE: LAPORAN ────────────────────────────────────
async function laporan() {
  const keluar = await api.get('/api/transaksi/keluar');

  const rows = keluar.length
    ? keluar.map(t => `
        <tr>
          <td><span class="badge badge-teal">${t.struk_no}</span></td>
          <td class="td-mono">${fmtDate(t.tanggal)}</td>
          <td>${t.pelanggan || '-'}</td>
          <td>${t.paket.map(p => `${p.nama} ×${p.qty}`).join(', ')}</td>
          <td class="td-mono text-teal">${rupiah(t.total)}</td>
          <td>
            <button class="btn btn-ghost btn-sm" onclick="lihatStruk('${t.id}')">🖨 Struk</button>
          </td>
        </tr>`).join('')
    : '<tr class="empty-row"><td colspan="6">Belum ada transaksi keluar / penjualan</td></tr>';

  const totalPenjualan = keluar.reduce((s, t) => s + t.total, 0);
  const totalHpp = keluar.reduce((s, t) => s + t.paket.reduce((ps, p) => ps + p.hpp * p.qty, 0), 0);
  const totalMargin = totalPenjualan - totalHpp;

  document.getElementById('content').innerHTML = `
    <div class="page">
      <div class="page-header">
        <div class="page-header-left">
          <h2>LAPORAN & STRUK</h2>
          <p>Riwayat penjualan & cetak struk</p>
        </div>
      </div>
      <div class="stats-grid" style="grid-template-columns:repeat(3,1fr);margin-bottom:20px">
        <div class="stat-card teal">
          <div class="stat-label">Total Penjualan</div>
          <div class="stat-value">${rupiah(totalPenjualan)}</div>
        </div>
        <div class="stat-card red">
          <div class="stat-label">Total HPP Terjual</div>
          <div class="stat-value">${rupiah(totalHpp)}</div>
        </div>
        <div class="stat-card green">
          <div class="stat-label">Total Margin</div>
          <div class="stat-value">${rupiah(totalMargin)}</div>
        </div>
      </div>
      <div class="table-card">
        <div class="table-card-header">
          <div class="table-card-title">RIWAYAT PENJUALAN</div>
          <span class="badge badge-teal">${keluar.length} Transaksi</span>
        </div>
        <div class="table-wrap">
          <table>
            <thead>
              <tr><th>No Struk</th><th>Tanggal</th><th>Pelanggan</th><th>Paket</th><th>Total</th><th>Aksi</th></tr>
            </thead>
            <tbody>${rows}</tbody>
          </table>
        </div>
      </div>
    </div>`;
}

async function lihatStruk(id) {
  const keluar = await api.get('/api/transaksi/keluar');
  const t = keluar.find(k => k.id === id);
  if (t) showStruk(t);
}

// ─── SALDO MODAL ─────────────────────────────────────
async function showSetSaldoModal() {
  const d = await api.get('/api/dashboard');
  openModal(`
    <div class="modal-header">
      <div class="modal-title">ATUR SALDO</div>
      <button class="modal-close" onclick="closeModalForce()">✕</button>
    </div>
    <div class="modal-body">
      <div class="form-group">
        <label class="form-label">Saldo Saat Ini</label>
        <input id="saldo-input" type="number" class="form-control" value="${d.saldo}" placeholder="Masukkan saldo">
      </div>
      <p style="font-size:12px;color:var(--text-3)">Catatan: Perubahan saldo ini akan langsung tersimpan dan mempengaruhi laporan.</p>
    </div>
    <div class="modal-footer">
      <button class="btn btn-ghost" onclick="closeModalForce()">Batal</button>
      <button class="btn btn-primary" onclick="saveSaldo()">Simpan Saldo</button>
    </div>
  `);
}

async function saveSaldo() {
  const val = parseFloat(document.getElementById('saldo-input').value);
  if (isNaN(val)) return toast('Masukkan angka yang valid!', 'error');
  try {
    await api.put('/api/saldo', { saldo: val });
    toast('Saldo berhasil diperbarui!', 'success');
    closeModalForce();
    updateSaldoDisplay();
  } catch (e) { toast(e.message, 'error'); }
}

// ─── INIT ─────────────────────────────────────────────
document.addEventListener('DOMContentLoaded', () => {
  navigate('dashboard');
  updateCartBadge();
});
