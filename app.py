from flask import Flask, render_template, request, jsonify
from flask_cors import CORS
import json, os, uuid
from datetime import datetime, date
from collections import defaultdict

app = Flask(__name__)
CORS(app)

DATA_FILE = os.path.join(os.path.dirname(__file__), 'data', 'db.json')

EMPTY_DATA = {
    "saldo": 0,
    "items": [],
    "katalog": [],
    "transaksi_masuk": [],
    "transaksi_keluar": [],
    "struk_counter": 0
}

def load_data():
    if not os.path.exists(DATA_FILE):
        os.makedirs(os.path.dirname(DATA_FILE), exist_ok=True)
        save_data(EMPTY_DATA)
        return EMPTY_DATA
    with open(DATA_FILE, 'r', encoding='utf-8') as f:
        return json.load(f)

def save_data(data):
    with open(DATA_FILE, 'w', encoding='utf-8') as f:
        json.dump(data, f, ensure_ascii=False, indent=2)

def gen_id(prefix):
    return f"{prefix}-{uuid.uuid4().hex[:8].upper()}"


@app.route('/')
def index():
    return render_template('index.html')
@app.route('/api/dashboard')
def dashboard():
    data = load_data()
    total_masuk_uang = sum(t['total'] for t in data['transaksi_keluar'])   # uang masuk dari penjualan
    total_keluar_uang = sum(t['total'] for t in data['transaksi_masuk'])   # uang keluar untuk beli bahan
    laba = total_masuk_uang - total_keluar_uang

    recent_masuk = sorted(data['transaksi_masuk'], key=lambda x: x['tanggal'], reverse=True)[:5]
    recent_keluar = sorted(data['transaksi_keluar'], key=lambda x: x['tanggal'], reverse=True)[:5]

    low_stock = [i for i in data['items'] if i['stok'] < 10]

    return jsonify({
        'saldo': data['saldo'],
        'total_masuk': total_masuk_uang,
        'total_keluar': total_keluar_uang,
        'laba': laba,
        'total_items': len(data['items']),
        'total_katalog': len(data['katalog']),
        'recent_masuk': recent_masuk,
        'recent_keluar': recent_keluar,
        'low_stock': low_stock
    })


@app.route('/api/grafik')
def grafik():
    data = load_data()
    item_usage = defaultdict(float)
    monthly_masuk = defaultdict(float)
    monthly_keluar = defaultdict(float)

    for trx in data['transaksi_keluar']:
        month = trx['tanggal'][:7]
        monthly_masuk[month] += trx['total']
        for paket in trx.get('paket', []):
            for item in paket.get('items', []):
                item_usage[item.get('nama', '?')] += item.get('qty', 0) * paket.get('qty', 1)

    for trx in data['transaksi_masuk']:
        month = trx['tanggal'][:7]
        monthly_keluar[month] += trx['total']

    all_months = sorted(set(list(monthly_masuk.keys()) + list(monthly_keluar.keys())))
    top_items = sorted(item_usage.items(), key=lambda x: x[1], reverse=True)[:8]

    # Hitung dari katalog jika item_usage kosong (paket items mungkin tidak punya items detail)
    if not top_items:
        pkg_usage = defaultdict(int)
        for trx in data['transaksi_keluar']:
            for paket in trx.get('paket', []):
                pkg_usage[paket.get('nama', '?')] += paket.get('qty', 0)
        top_items = sorted(pkg_usage.items(), key=lambda x: x[1], reverse=True)[:8]

    return jsonify({
        'monthly': {
            'labels': all_months,
            'masuk': [monthly_masuk.get(m, 0) for m in all_months],
            'keluar': [monthly_keluar.get(m, 0) for m in all_months]
        },
        'top_items': {
            'labels': [i[0] for i in top_items],
            'values': [float(i[1]) for i in top_items]
        }
    })

# ── Items (Bahan) ──────────────────────────────────────────────────────────

@app.route('/api/items', methods=['GET'])
def get_items():
    data = load_data()
    return jsonify(data['items'])

@app.route('/api/items', methods=['POST'])
def add_item():
    data = load_data()
    b = request.json
    item = {
        'id': gen_id('ITM'),
        'nama': b['nama'],
        'satuan': b['satuan'],
        'harga_satuan': float(b['harga_satuan']),
        'stok': float(b.get('stok', 0)),
        'created_at': datetime.now().isoformat()
    }
    data['items'].append(item)
    save_data(data)
    return jsonify(item), 201

@app.route('/api/items/<item_id>', methods=['PUT'])
def update_item(item_id):
    data = load_data()
    b = request.json
    for item in data['items']:
        if item['id'] == item_id:
            item['nama'] = b.get('nama', item['nama'])
            item['satuan'] = b.get('satuan', item['satuan'])
            item['harga_satuan'] = float(b.get('harga_satuan', item['harga_satuan']))
            item['stok'] = float(b.get('stok', item['stok']))
            save_data(data)
            return jsonify(item)
    return jsonify({'error': 'Item tidak ditemukan'}), 404

@app.route('/api/items/<item_id>', methods=['DELETE'])
def delete_item(item_id):
    data = load_data()
    data['items'] = [i for i in data['items'] if i['id'] != item_id]
    save_data(data)
    return jsonify({'success': True})

# ── Katalog (Paket) ────────────────────────────────────────────────────────

@app.route('/api/katalog', methods=['GET'])
def get_katalog():
    data = load_data()
    return jsonify(data['katalog'])

def build_katalog_items(data, comps):
    """
    Proses komposisi item paket.
    comp bisa berupa:
      - {'item_id': 'ITM-xxx', 'qty': 2}           → ambil dari database items
      - {'nama': 'Custom Item', 'satuan': 'pcs',
         'harga_satuan': 5000, 'qty': 3}            → item bebas (custom)
    """
    hpp = 0
    items_detail = []
    for comp in comps:
        qty = float(comp.get('qty', 0))
        if qty <= 0:
            continue
        item_id = comp.get('item_id', '')
        if item_id:
            # Ambil dari database
            item = next((i for i in data['items'] if i['id'] == item_id), None)
            if not item:
                continue
            harga = float(comp.get('harga_satuan', item['harga_satuan']))
            sub = qty * harga
            hpp += sub
            items_detail.append({
                'item_id': item_id,
                'nama': item['nama'],
                'satuan': item['satuan'],
                'qty': qty,
                'harga_satuan': harga,
                'sub_total': sub,
                'type': 'inventory'
            })
        else:
            # Item bebas / custom
            nama = comp.get('nama', '').strip()
            satuan = comp.get('satuan', 'pcs').strip()
            harga = float(comp.get('harga_satuan', 0))
            if not nama or harga <= 0:
                continue
            sub = qty * harga
            hpp += sub
            items_detail.append({
                'item_id': None,
                'nama': nama,
                'satuan': satuan,
                'qty': qty,
                'harga_satuan': harga,
                'sub_total': sub,
                'type': 'custom'
            })
    return items_detail, round(hpp, 2)


@app.route('/api/katalog', methods=['POST'])
def add_katalog():
    data = load_data()
    b = request.json
    items_detail, hpp = build_katalog_items(data, b.get('items', []))
    harga_jual = float(b.get('harga_jual', hpp))
    paket = {
        'id': gen_id('PKG'),
        'nama': b['nama'],
        'deskripsi': b.get('deskripsi', ''),
        'kategori': b.get('kategori', ''),
        'items': items_detail,
        'hpp': hpp,
        'harga_jual': harga_jual,
        'margin': round(harga_jual - hpp, 2),
        'created_at': datetime.now().isoformat()
    }
    data['katalog'].append(paket)
    save_data(data)
    return jsonify(paket), 201


@app.route('/api/katalog/<pkg_id>', methods=['PUT'])
def update_katalog(pkg_id):
    data = load_data()
    b = request.json
    pkg = next((k for k in data['katalog'] if k['id'] == pkg_id), None)
    if not pkg:
        return jsonify({'error': 'Paket tidak ditemukan'}), 404
    items_detail, hpp = build_katalog_items(data, b.get('items', pkg['items']))
    harga_jual = float(b.get('harga_jual', pkg['harga_jual']))
    pkg['nama'] = b.get('nama', pkg['nama'])
    pkg['deskripsi'] = b.get('deskripsi', pkg.get('deskripsi', ''))
    pkg['kategori'] = b.get('kategori', pkg.get('kategori', ''))
    pkg['items'] = items_detail
    pkg['hpp'] = hpp
    pkg['harga_jual'] = harga_jual
    pkg['margin'] = round(harga_jual - hpp, 2)
    pkg['updated_at'] = datetime.now().isoformat()
    save_data(data)
    return jsonify(pkg)


@app.route('/api/katalog/<pkg_id>', methods=['DELETE'])
def delete_katalog(pkg_id):
    data = load_data()
    data['katalog'] = [k for k in data['katalog'] if k['id'] != pkg_id]
    save_data(data)
    return jsonify({'success': True})

# ── Barang Masuk (Pembelian Bahan) ─────────────────────────────────────────

@app.route('/api/transaksi/masuk', methods=['GET'])
def get_masuk():
    data = load_data()
    return jsonify(sorted(data['transaksi_masuk'], key=lambda x: x['tanggal'], reverse=True))

@app.route('/api/transaksi/masuk', methods=['POST'])
def add_masuk():
    data = load_data()
    b = request.json
    total = 0
    items_detail = []
    for comp in b.get('items', []):
        item = next((i for i in data['items'] if i['id'] == comp['item_id']), None)
        if item:
            qty = float(comp['qty'])
            harga = float(comp.get('harga_satuan', item['harga_satuan']))
            sub = qty * harga
            total += sub
            items_detail.append({
                'item_id': item['id'],
                'nama': item['nama'],
                'satuan': item['satuan'],
                'qty': qty,
                'harga_satuan': harga,
                'sub_total': sub
            })
            item['stok'] += qty
            item['harga_satuan'] = harga  # Update harga

    trx = {
        'id': gen_id('TM'),
        'tanggal': b.get('tanggal', date.today().isoformat()),
        'items': items_detail,
        'total': total,
        'keterangan': b.get('keterangan', ''),
        'supplier': b.get('supplier', ''),
        'created_at': datetime.now().isoformat()
    }
    data['transaksi_masuk'].append(trx)
    data['saldo'] -= total   # Beli bahan → uang keluar
    save_data(data)
    return jsonify(trx), 201

# ── Barang Keluar (Penjualan / Checkout) ───────────────────────────────────

@app.route('/api/transaksi/keluar', methods=['GET'])
def get_keluar():
    data = load_data()
    return jsonify(sorted(data['transaksi_keluar'], key=lambda x: x['tanggal'], reverse=True))

@app.route('/api/checkout', methods=['POST'])
def checkout():
    data = load_data()
    b = request.json
    errors = []

    # Validasi stok
    for order in b.get('items', []):
        pkg = next((k for k in data['katalog'] if k['id'] == order['pkg_id']), None)
        if not pkg:
            errors.append(f"Paket {order['pkg_id']} tidak ditemukan")
            continue
        qty_order = int(order['qty'])
        for comp in pkg.get('items', []):
            item = next((i for i in data['items'] if i['id'] == comp['item_id']), None)
            if item:
                needed = comp['qty'] * qty_order
                if item['stok'] < needed:
                    errors.append(f"Stok {item['nama']} tidak cukup (butuh {needed} {item['satuan']}, tersedia {item['stok']} {item['satuan']})")

    if errors:
        return jsonify({'error': '; '.join(errors)}), 400

    total = 0
    paket_detail = []
    for order in b.get('items', []):
        pkg = next((k for k in data['katalog'] if k['id'] == order['pkg_id']), None)
        if not pkg:
            continue
        qty_order = int(order['qty'])
        sub = pkg['harga_jual'] * qty_order
        total += sub

        for comp in pkg.get('items', []):
            item = next((i for i in data['items'] if i['id'] == comp['item_id']), None)
            if item:
                item['stok'] -= comp['qty'] * qty_order

        paket_detail.append({
            'pkg_id': pkg['id'],
            'nama': pkg['nama'],
            'qty': qty_order,
            'harga_jual': pkg['harga_jual'],
            'hpp': pkg['hpp'],
            'sub_total': sub,
            'items': pkg.get('items', [])
        })

    data['struk_counter'] += 1
    struk_no = f"STR-{str(data['struk_counter']).zfill(5)}"

    trx = {
        'id': gen_id('TK'),
        'struk_no': struk_no,
        'tanggal': date.today().isoformat(),
        'paket': paket_detail,
        'total': total,
        'catatan': b.get('catatan', ''),
        'pelanggan': b.get('pelanggan', ''),
        'created_at': datetime.now().isoformat()
    }
    data['transaksi_keluar'].append(trx)
    data['saldo'] += total   # Jual produk → uang masuk
    save_data(data)
    return jsonify(trx), 201

# ── Saldo Manual ───────────────────────────────────────────────────────────

@app.route('/api/saldo', methods=['PUT'])
def set_saldo():
    data = load_data()
    b = request.json
    data['saldo'] = float(b['saldo'])
    save_data(data)
    return jsonify({'saldo': data['saldo']})

if __name__ == '__main__':
    app.run(debug=True, port=5000)
