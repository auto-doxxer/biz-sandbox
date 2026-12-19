# SOP, Pembagian Tugas, & Panduan Kolaborasi Tim
**Proyek:** Business Survival Sandbox (Hackathon Internasional)  
**Tech Stack:** React + Vite + TypeScript + Tailwind CSS + Recharts (100% Frontend Web App)

Dokumen ini adalah panduan wajib bagi seluruh anggota tim agar proses *vibe coding* bisa berjalan **secara paralel di waktu yang sama** tanpa bentrok kode (*merge conflict*) dan tetap mematuhi aturan hackathon.

---

## 1. Struktur Tim & Batas Wilayah Kerja (Folder & Branch)

Untuk mencegah AI saling menimpa file satu sama lain, setiap anggota **hanya boleh mengedit folder dan bekerja di *branch* miliknya sendiri**.

| Anggota | Peran | Branch Git | Folder Wilayah Kerja (Wajib Dipatuhi) |
| :--- | :--- | :--- | :--- |
| **Ketua (Teknik Elektro)** | *Simulation Architect* | `feat/engine` | `src/types/`, `src/engine/` |
| **Tristan (Informatika)** | *Frontend & UI/UX Lead* | `feat/ui` | `src/components/`, `src/App.tsx`, `src/index.css` |
| **Kendrick (Bisnis)** | *Data, Economics & Content Lead* | `feat/data` | `src/data/`, `docs/` (atau kirim file JSON via chat/PR) |

> **Aturan Emas:** Jangan pernah menyentuh atau menyuruh AI mengubah file di luar folder wilayah kerjamu tanpa koordinasi di grup!

---

## 2. Rincian Tugas Per Anggota

### A. Tugas Tristan (Informatika — `feat/ui`)
Fokus utamamu adalah membuat game ini terasa seperti **"CEO Cockpit"** yang interaktif, bersih, modern, dan tidak membosankan seperti *spreadsheet*.
1. **Inisialisasi UI & Tema:** Pasang Tailwind CSS (jika belum), buat tema *dark/slate* modern yang muat dalam 1 layar desktop tanpa perlu *scroll* panjang.
2. **Komponen Utama yang Harus Dibangun (`src/components/`):**
   * `TopBar.tsx`: Menampilkan *Progress Bar* bulan (1/24), *News Ticker* berjalan berisi berita makroekonomi (inflasi & suku bunga), serta tombol pop-up **"Data & Model"** (untuk transparansi sumber data ke juri).
   * `KpiCards.tsx`: 4 kartu indikator vital (**Kas + Cash Runway**, **Stok + Badge In-Transit**, **Total Utang**, **Reputasi 0–100**) lengkap dengan panah naik/turun (*delta badge*) dari bulan sebelumnya. Jika *Runway* < 3 bulan, kartu Kas berubah warna merah berdenyut (*pulse*).
   * `ControlPanel.tsx`: Panel kiri (35% lebar) berisi maksimal **4 *slider* keputusan** (Harga Jual, Order Stok, Bujet Marketing, Pinjaman/Cicilan) + tombol besar **"Execute Month"**.
   * `ChartsPanel.tsx`: Panel kanan (65% lebar) berisi 2 grafik Recharts *real-time*: (1) Tren Kas & Profit, (2) Permintaan (*Demand*) vs Stok Tersedia (*Inventory*).
   * `EventModal.tsx`: Pop-up kartu dilema (*Shock Events*) dengan pilihan Opsi A / B / C yang muncul di bulan-bulan tertentu.
   * `EndingScreen.tsx`: Layar akhir yang menampilkan 1 dari 5–6 *Ending* berdasarkan kondisi angka akhir, peringkat CEO (**Rank S/A/B/C/F**), dan ringkasan performa 24 bulan.
3. **Deployment:** Hubungkan repositori GitHub ini ke **Vercel** agar tim selalu punya tautan demo *live* yang otomatis terbarui setiap kali `main` di-*update*.

### B. Tugas Kendrick (Bisnis — `feat/data`)
Fokus utamamu adalah memastikan seluruh angka, skenario, dan cerita di dalam game **realistis secara ekonomi dan relevan bagi juri AS**.
1. **Kunci *Unit Economics* Bisnis:** Tentukan angka awal yang masuk akal (berdasarkan *benchmark* Damodaran / U.S. SBA) untuk bisnis pilihan tim (misal: Kedai Kopi Independen atau Ritel *E-Commerce*): Kas Awal, Biaya Tetap Bulanan, HPP per unit, Harga Jual Standar, dan Stok Awal.
2. **Kurasi Data Makroekonomi Asli (`src/data/scenarios.json`):**
   * Unduh data asli 24 bulan (misal Jan 2022 – Des 2023) dari **FRED (`fred.stlouisfed.org`)**: **CPI Inflation (`CPIAUCSL`)** dan **Bank Prime Loan Rate (`DPRIME`)**.
   * Siapkan 2 skenario: Skenario 1 (*US Inflation Surge 2022–2023*) dan Skenario 2 (*High-Rate Recession* / volatilitas pasar).
3. **Rancang Kartu Dilema (`src/data/events.json`):**
   * Buat **12–15 kartu kejadian bisnis (*Shock Events*)** yang muncul sesuai kondisi ekonomi. Setiap kartu wajib memiliki: Judul, Deskripsi singkat (bahasa Inggris), dan 2–3 Opsi Pilihan beserta dampak angkanya (misal: `cogsMultiplier: 1.15`, `cashDelta: -2000`, `reputationDelta: +5`).
4. **Rancang Narasi *Ending* (`src/data/endings.json`):**
   * Tulis judul, deskripsi, dan pelajaran finansial (*financial takeaway*) untuk 5–6 *ending* berbeda (*Resilient Titan, Debt Zombie, Acquired by Competitor, Cash Crunch Bankruptcy, Reputation Collapse*).
5. **Dokumentasi & Pitching Devpost:** Siapkan naskah video demo (2–3 menit), halaman deskripsi Devpost, daftar atribusi sumber data FRED, serta catatan transparansi penggunaan AI.

### C. Tugas Teknik Elektro (`feat/engine`)
* Mengunci kontrak tipe data di `src/types/game.ts`.
* Membangun fungsi matematika murni di `src/engine/simulation.ts` (tanpa *import* React) lengkap dengan *time delay* (stok *in-transit* 1 bulan) dan *feedback loop* (kehabisan stok menurunkan reputasi).
* Membangun logika evaluasi *ending* di `src/engine/endings.ts` dan menguji kestabilan angka selama 24 bulan.

---

## 3. Peraturan SOP Tim & Kepatuhan Hackathon

1. **Dilarang *Push* Langsung ke Branch `main`:** Semua pekerjaan wajib dilakukan di *branch* masing-masing (`feat/ui`, `feat/engine`, `feat/data`), lalu digabungkan lewat **Pull Request (PR)** di GitHub.
2. **Wajib Tes `npm run build` Sebelum Push:** Khusus Tristan & Elektro, sebelum melakukan *commit* dan *push*, jalankan `npm run build` di terminal. Jika ada *error* merah TypeScript, perbaiki dulu bersama AI sebelum di-*push*.
3. **Bahasa Aplikasi = Bahasa Inggris:** Karena juri berasal dari Amerika Serikat, seluruh teks di dalam UI, berita *ticker*, kartu dilema, dan *ending* harus ditulis dalam **Bahasa Inggris** yang natural.
4. **Transparansi AI & Data (Aturan Lomba):**
   * Kita wajib mencantumkan (*disclose*) penggunaan Claude Pro, Gemini Pro, dan Antigravity di halaman Devpost.
   * Setiap anggota wajib memahami cara kerja bagiannya sendiri (jangan asal *copy-paste* kode/rumus tanpa mengerti logikanya).
   * Dilarang mengklaim data fiksi sebagai data riil; pisahkan dengan jelas mana data historis FRED dan mana simulasi model kita.

---

## 4. Tutorial GitHub dari Awal (Untuk Tristan & Kendrick)

### Langkah 1: Terima Undangan & *Clone* ke Laptop
1. Buka email atau notifikasi GitHub, lalu klik **Accept Invitation** untuk repositori `biz-sandbox`.
2. **Jika pakai GitHub Desktop (Disarankan):**
   * Buka GitHub Desktop $\rightarrow$ klik **File > Clone repository**.
   * Pilih repositori `biz-sandbox`, tentukan lokasi folder di laptopmu, lalu klik **Clone**.
3. **Jika pakai Terminal:**
   ```bash
   git clone https://github.com/USERNAME-KETUA/biz-sandbox.git
   cd biz-sandbox
   ```

### Langkah 2: Instalasi Awal (Wajib untuk Tristan, Opsional untuk Kendrick)
Buka folder `biz-sandbox` di **Antigravity**, buka terminal di dalamnya, lalu jalankan:
```bash
npm install
```
Untuk mengecek apakah aplikasi sudah menyala di browser, jalankan:
```bash
npm run dev
```
*(Tekan `Ctrl + C` di terminal jika ingin menghentikan server sementara).*

### Langkah 3: Buat & Pindah ke *Branch* Masing-Masing (Wajib Sebelum Edit!)
* **Di GitHub Desktop:** Klik menu **Current Branch** di bagian atas $\rightarrow$ klik **New Branch** $\rightarrow$ beri nama `feat/ui` (untuk Tristan) atau `feat/data` (untuk Kendrick) $\rightarrow$ klik **Create Branch**.
* **Di Terminal:**
  * Tristan: `git checkout -b feat/ui`
  * Kendrick: `git checkout -b feat/data`

### Langkah 4: Menyimpan & Mengirim Perubahan (Siklus Tiap 1–2 Jam)
1. **Simpan (*Commit*) & Kirim (*Push*):**
   * Di GitHub Desktop: Tulis ringkasan singkat di kotak *Summary* (misal: `"feat: add KPI cards and control sliders"`), klik **Commit to feat/ui**, lalu klik **Push origin**.
   * Di Terminal:
     ```bash
     git add .
     git commit -m "feat: deskripsi singkat perubahan"
     git push -u origin NAMA-BRANCH
     ```
2. **Gabungkan ke `main` (Pull Request):**
   * Buka halaman GitHub di browser $\rightarrow$ klik tombol hijau **Compare & pull request** $\rightarrow$ klik **Create pull request** $\rightarrow$ jika tertulis *"Able to merge"* (hijau), klik **Merge pull request**.
3. **Ambil *Update* Terbaru dari Teman (Pull):**
   * Setiap kali ada teman yang baru saja *merge* ke `main`, tarik perubahannya ke *branch*-mu agar proyekmu selalu *up-to-date*:
   * Di GitHub Desktop: Klik menu **Branch > Update from main**.
   * Di Terminal: `git pull origin main`.

---

## 5. Panduan Proses *Vibe Coding* Sesuai Tugas

### A. Cara *Vibe Coding* untuk Tristan (di Antigravity)
Jangan menyuruh AI membuat seluruh aplikasi dalam 1 *prompt*. Kerjakan satu komponen per satu *prompt*, dan **selalu sertakan batasan folder** di setiap *prompt*.

**Contoh *Prompt* Pertama untuk Tristan:**
> *"Baca file `src/types/game.ts`. Saya bertugas membangun UI di folder `src/components/` dan `src/App.tsx`. **ATURAN PENTING: Jangan pernah mengubah file apa pun di dalam `src/engine/` atau `src/types/`.** Buatkan kerangka layout 'CEO Cockpit' bergaya dark slate modern yang muat dalam 1 layar desktop tanpa scroll berlebih, terdiri dari: (1) TopBar dengan progress bulan 1/24 dan news ticker, (2) 4 KPI Cards (Cash + Runway, Inventory + In-Transit badge, Debt, Reputation) dengan indikator delta, (3) ControlPanel di kiri dengan 4 slider dan tombol 'Execute Month', serta (4) ChartsPanel di kanan dengan 2 grafik Recharts. Untuk sementara gunakan dummy/mock state agar tampilan bisa langsung dilihat di browser."*

**Tips untuk Tristan:**
* Setelah satu komponen jadi dan rapi di `localhost:5173`, langsung **Commit & Push** sebelum lanjut ke komponen berikutnya (misalnya `EventModal.tsx` atau `EndingScreen.tsx`).
* Jika tampilan rusak gara-gara *prompt* AI, kamu bisa langsung klik **Discard Changes** di GitHub Desktop untuk kembali ke versi stabil terakhir.

### B. Cara *Vibe Coding* / *Brainstorming* untuk Kendrick (di Claude Pro)
Kendrick tidak perlu mengerti kode React. Tugas utamamu adalah menghasilkan **file JSON yang valid** menggunakan Claude Pro.

**Langkah Kerja Kendrick:**
1. Unduh file CSV dari FRED (`CPIAUCSL` dan `DPRIME` untuk 24 bulan).
2. Unggah CSV tersebut ke **Claude Pro** bersama `brief_bisnis_sandbox.md`.
3. Minta Claude mengubahnya menjadi file JSON yang rapi sesuai format yang disepakati dengan Elektro.

**Contoh *Prompt* untuk Kendrick di Claude Pro:**
> *"Saya adalah bagian Bisnis untuk game simulasi Business Survival Sandbox. Terlampir data CSV inflasi dan suku bunga dari FRED untuk 24 bulan. Tolong konversi data ini menjadi format JSON yang valid untuk file `src/data/scenarios.json` berisi array 24 bulan dengan field: `month` (1-24), `dateLabel` (misal 'Jan 2022'), `inflationRate` (persentase bulanan), `interestRate` (persentase tahunan), dan `headline` (1 kalimat berita ekonomi singkat dalam bahasa Inggris yang relevan dengan bulan tersebut). Selain itu, buatkan 12 kartu Shock Events dalam format JSON untuk `src/data/events.json`."*

4. Salin hasil JSON dari Claude ke file `src/data/scenarios.json` dan `src/data/events.json` di folder lokal (atau kirimkan ke grup agar langsung dimasukkan), lalu *commit & push* di *branch* `feat/data`.