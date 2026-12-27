# Taskly di laptop

Whisper di browser dapat dipakai tanpa skrip. Di [Rapat eksternal](https://ai-taskly.vercel.app/#external), pilih Whisper Indonesia dan bagikan tab beserta audio setelah semua peserta setuju. Unduhan model pertama sekitar 105 MB. Sisakan ruang di drive cache browser.

Vexa (peserta rapat) dan Ollama (rangkuman) berjalan secara terpisah. Gunakan PC pribadi, Node 22+, jaringan tepercaya dan firewall yang memblokir akses masuk dari LAN ke port Docker. Jangan buka port ke internet. Jaga laptop tetap menyala. Unduhan dan pemrosesan memakai disk, CPU, kuota internet dan listrik. CPU bisa tertinggal dari percakapan langsung.

## Persiapan Windows

Unduh repositori ini ke D dan buka terminal dari akar repositori. Sisakan ruang di drive sistem untuk Windows, cache dan WSL walaupun model disimpan di D.

1. Untuk rangkuman, ekstrak [ollama-windows-amd64.zip](https://github.com/ollama/ollama/releases/latest/download/ollama-windows-amd64.zip) ke D:\TasklyLocal\ollama. Dari PowerShell jalankan `.\local\ollama.ps1`. Skrip mengunduh qwen2.5:3b ke D lalu menjalankan server lokal. Biarkan terminal terbuka.
2. Untuk peserta otomatis, gunakan Docker Desktop dengan mesin Linux, lokasi disk Docker di D dan integrasi WSL aktif. Dari WSL dengan git, make, openssl, Docker Compose dan akses ke drive D, jalankan `bash local/vexa.sh`. Gunakan instalasi baru. Skrip menyiapkan [Vexa](https://github.com/Vexa-ai/vexa) di D:\TasklyLocal\vexa dan membangun transkripsi CPU dengan model base. Lindungi folder ini karena berisi token. Simpan API key lokal yang dicetak make all. Jangan kirim ke GitHub atau Vercel. Untuk mematikan layanan, dari WSL jalankan `cd /mnt/d/TasklyLocal/vexa && make down && cd meetings/transcription/deploy && docker compose -f docker-compose.cpu.yml down`. Data rapat dapat tetap berada di volume Vexa.
3. Dari PowerShell baru jalankan `.\local\start.ps1`. Masukkan API key lokal Vexa atau tekan Enter untuk Ollama saja. Salin kode acak yang muncul ke menu **Bot di laptop** di Rapat eksternal, lalu klik **Hubungkan**. Hanya https://ai-taskly.vercel.app diterima. Izinkan akses jaringan lokal di Chrome atau Edge bila diminta. Kode berlaku selama proses berjalan. Ctrl+C menghentikan penghubung.
4. Isi link Meet, Zoom, atau Teams dan kode akses bila perlu. Minta persetujuan, centang kotak persetujuan lalu klik **Undang Vexa**. Host harus mengizinkan peserta eksternal. Kebijakan login atau ruang tunggu dapat menghalangi bot. Tunggu transkrip, pilih **Keluarkan bot**, lalu **Tambahkan ke catatan** dan tinjau. Tutup bot sebelum menutup tab. Jika tab hilang, keluarkan peserta Taskly dari rapat melalui kontrol host.
5. Di Catatan rapat, pilih Ollama lalu Analisis rapat. Tugas diambil oleh mesin lokal Taskly. Periksa nama, keputusan dan tenggat sebelum menyimpan. Jika Ollama gagal, Taskly memakai analisis lokal sederhana. Gemini tetap pilihan terpisah.

## Supabase opsional

Buat proyek Free dan jalankan [supabase.sql](supabase.sql) sekali di SQL Editor pada proyek baru. Aktifkan login email dengan konfirmasi dan atur Site URL ke https://ai-taskly.vercel.app/. Tambahkan SUPABASE_URL (https://REF.supabase.co) dan SUPABASE_PUBLISHABLE_KEY (awalan sb_publishable_) di Vercel lalu deploy ulang. Gunakan hanya publishable key karena konfigurasi dikirim ke browser. Jangan gunakan service role.

Masuk melalui #supabase, daftar, konfirmasi email dan masuk lagi. Uji dengan dua akun berbeda. Setiap akun hanya boleh melihat ruang kerjanya sendiri. Sinkronisasi menyimpan salinan terkompresi maksimal 285 KB per akun, bukan file lampiran. Browser menyimpan salinan data setelah logout. Gunakan perangkat pribadi, ekspor cadangan dan patuhi kuota proyek.
