# Panduan Instalasi Tahap 1

## A. Backend (Google Apps Script)
1. Buka script.google.com, buat proyek baru, tempel seluruh `Kode.gs`.
2. Pilih fungsi `setupAppEnvironment`, klik Run, setujui izin.
3. Buka log: catat PIN 6 angka (username `kepalapoli`). Lupa PIN: jalankan `resetPin`.
4. Deploy > New deployment > Web app. Execute as **Me**, akses **Anyone**. Salin URL `/exec`.

## B. Frontend (GitHub Pages)
1. Ekstrak ZIP. Buka `js/config.js`, tempel URL `/exec`.
2. Buat repository Public baru di GitHub (tanpa README).
3. Buka terminal **di folder hasil ekstrak** (folder yang berisi `index.html`):
```
git init
git add .
git commit -m "Tahap 1"
git branch -M main
git remote add origin https://github.com/USERNAME/NAMA-REPO.git
git push -u origin main
```
4. Settings > Pages > Deploy from a branch > `main` / `(root)`.

Bila kode backend diperbarui: Manage deployments > Edit > New version, supaya URL tetap.
