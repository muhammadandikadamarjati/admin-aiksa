# HPP System — Sistem Perhitungan Harga Pokok Produksi

## Deskripsi
Website admin panel untuk mengelola HPP (Harga Pokok Produksi/Penjualan) perusahaan.

## Fitur Utama
- **Dashboard**: Informasi saldo, uang masuk/keluar, laba bersih, grafik tren bulanan
- **Manajemen Barang**: CRUD item bahan baku dengan harga satuan & stok
- **Barang Masuk**: Catat pembelian bahan baku, update stok otomatis
- **Katalog Paket**: Buat paket produk dari kombinasi bahan, HPP dihitung otomatis
- **Keranjang**: Pilih paket, checkout, generate struk cetak
- **Laporan**: Riwayat penjualan lengkap dengan kalkulasi margin

## Cara Menjalankan

### 1. Install Dependencies
```bash
cd hpp_system
pip install -r requirements.txt
```

### 2. Jalankan Server
```bash
python app.py
```

### 3. Buka Browser
```
http://localhost:5000
```

## Struktur File
```
hpp_system/
├── app.py              ← Backend Flask (Python)
├── requirements.txt    ← Dependencies
├── data/
│   └── db.json         ← Database JSON (auto-dibuat)
├── templates/
│   └── index.html      ← Template HTML utama
└── static/
    ├── css/
    │   └── style.css   ← Styling
    └── js/
        └── app.js      ← Logika frontend SPA
```

## Alur Kerja
1. Tambah **Barang** (bahan baku) di menu Manajemen Barang
2. Catat **Barang Masuk** saat membeli bahan (stok otomatis bertambah)
3. Buat **Katalog Paket** dari kombinasi bahan, HPP dihitung otomatis
4. Pilih paket di **Keranjang**, checkout → **Struk** otomatis dicetak
5. Lihat semua riwayat di **Laporan**

## Notes
- Data disimpan di `data/db.json` (tidak perlu database eksternal)
- Sample data otomatis tersedia saat pertama kali dijalankan
- Responsive untuk mobile (hamburger menu)
