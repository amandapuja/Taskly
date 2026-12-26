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
