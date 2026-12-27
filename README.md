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

Rangkum sekarang mengirim teks yang terkumpul ke Gemini setelah konfirmasi dan membagikan hasil kepada peserta, termasuk yang bergabung kemudian. Draf notulen setelah rapat disimpan di sessionStorage tab hingga disetujui atau dihapus. Ekspor proyek untuk mencadangkan hasil. Tidak ada sinkronisasi cloud setelah host keluar.


## Identitas, audio, dan bot

Profil lokal hanya untuk browser dan domain yang sama. Email tidak diverifikasi. Profil tamu tetap tersedia. Penyimpanan proyek lokal tidak dienkripsi dan bukan kontrol akses perusahaan. Pindahkan proyek ke domain baru melalui ekspor dan impor JSON.

Aktifkan transkripsi mikrofon dengan persetujuan peserta di setiap perangkat. Audio dikirim bertahap ke Gemini. Untuk Google Meet, Zoom atau Teams di desktop gunakan menu Rapat eksternal, buka tautan, lalu bagikan tab dengan audio. Latar virtual pada kamera memerlukan WebGL dan MediaPipe.

Bot peserta opsional memerlukan RECALL_API_KEY, RECALL_REGION (default us-east-1) dan TASKLY_BOT_PIN acak minimal 12 karakter pada server. Gunakan kode operator hanya untuk admin. Deploy ulang setelah konfigurasi. Operator memasukkan tautan lengkap, menyetujui perekaman dan biaya penyedia, menyimpan ID bot, lalu mengambil transkrip setelah pemrosesan. Periksa kebijakan izin dan retensi di Recall.ai sebelum mengaktifkan bot. Jangan menyimpan rahasia di Git.
