# Taskly

A meeting-to-delivery workspace for The Solutionists, IFEST 2026.

## Run

Serve this directory over localhost with Node 22+ using `npx vercel dev`. Use `node --test tests/*.test.mjs` for the planning engine. The browser also runs in local mode on a static server.

## Privacy

Projects and team data are stored in this browser. Export a project JSON backup before switching devices. Meetings use PeerJS Cloud for signaling, WebRTC for media and data, and optional Indonesian browser speech recognition per participant. The organizer must remain online. A new guest gets the last 150 transcript entries. Download the transcript before leaving. Browser speech services may process audio remotely. Use a strong unique room password shared separately. There is no dedicated TURN relay or persistent meeting server. Restrictive networks may prevent direct connections. AI mode sends only meeting text, date and task titles to the server for extraction. Review drafts and edit owners, hours, dates and blockers before applying. Local mode uses sentence rules only.

## Deployment

Import the repository on Vercel as Other, no build step. Set GEMINI_API_KEY for the server function, never in browser code. GEMINI_MODEL is optional. No credentials belong in Git.


## Kolaborasi dalam rapat

Pilih proyek, buka Ruang rapat, lalu bagikan tautan dan kata sandi secara terpisah. Host dapat memilih Bagikan papan. Peserta bisa mengubah status tugas selama berbagi aktif. Host memeriksa prasyarat dan menyimpan perubahan di browser. Hindari mengedit proyek dari tab lain selama rapat. Berhenti berbagi menghapus tampilan papan di sesi tamu, tetapi tidak dapat menarik salinan yang dibuat peserta.

Rangkum sekarang mengirim teks yang terkumpul ke Gemini setelah konfirmasi dan membagikan hasil kepada peserta, termasuk yang bergabung kemudian. Draf notulen setelah rapat disimpan di sessionStorage tab hingga disetujui atau dihapus. Ekspor proyek untuk mencadangkan hasil. Kolaborasi papan berhenti ketika host keluar.


## Identitas, audio, dan bot

Profil lokal hanya untuk browser dan domain yang sama. Email tidak diverifikasi. Profil tamu tetap tersedia. Penyimpanan proyek lokal tidak dienkripsi dan bukan kontrol akses perusahaan. Pindahkan proyek ke domain baru melalui ekspor dan impor JSON.

Aktifkan transkripsi mikrofon dengan persetujuan peserta di setiap perangkat. Mode Gemini mengirim audio bertahap ke Gemini. Whisper lokal mengunduh model multibahasa dan memproses audio pada perangkat. Periksa nama, angka, dan tenggat hasil transkrip. Untuk Google Meet, Zoom atau Teams di desktop gunakan menu Rapat eksternal, buka tautan, lalu bagikan tab dengan audio. Latar virtual pada kamera memerlukan WebGL dan MediaPipe.

Bot peserta opsional memerlukan TASKLY_BOT_PIN acak minimal 12 karakter dan salah satu penyedia di Vercel Production. Untuk MeetStream gunakan MEETSTREAM_API_KEY. Untuk Recall.ai gunakan RECALL_API_KEY dan RECALL_REGION (default us-east-1). Jika kedua key tersedia, Taskly memilih MeetStream. Gunakan kode operator hanya untuk admin. Deploy ulang setelah konfigurasi. Operator memasukkan tautan lengkap, menyetujui perekaman dan biaya penyedia, menyimpan ID bot, lalu mengambil transkrip setelah pemrosesan. Periksa kebijakan izin dan retensi di Recall.ai sebelum mengaktifkan bot. Jangan menyimpan rahasia di Git.


## Mode gratis dan sinkronisasi

- Untuk menyalin suara tanpa kunci API, pilih Whisper lokal (Indonesia atau Inggris) sebelum memulai transkripsi. Unduhan model dan pustaka sekitar 105 MB untuk penggunaan pertama. Audio rapat Taskly tetap diteruskan ke peserta. Hasil dikte dibagikan kepada peserta dalam ruang Taskly. Rangkuman lokal mengambil pernyataan utama dari teks berdasarkan kategori. Biarkan opsi Gemini tidak dicentang untuk tetap menggunakan analisis lokal.
- Buka #connect dan masuk dengan Puter pada domain yang sama di tiap perangkat. Puter memiliki kuota akun. Pilih salin proyek untuk memindahkan satu proyek lokal dengan anggota, tugas, tautan hasil kerja, dan notulen yang disetujui. Secara default akun cloud dan lokal terpisah. Jangan pindahkan isi rapat rahasia tanpa izin.
- Penyimpanan Puter menggunakan satu snapshot gzip per akun (maksimal 285.000 byte setelah kompresi). Status tersimpan terlihat di sidebar. Muat perubahan melalui Sinkronkan atau saat kembali ke tab dasbor. Jangan edit dari dua perangkat pada saat bersamaan. Pemeriksaan revisi bukan transaksi atomik. Bila versi berbeda, ekspor cadangan sebelum memuat versi cloud. Browser masih menyimpan salinan lokal.
- Bot otomatis dari penyedia pihak ketiga memakai kredit. Periksa saldo, pengaturan pembayaran, aturan akses Zoom, dan izin host. Kredit uji coba bukan kuota bulanan. Taskly tidak memesan langganan atau mengisi saldo.
