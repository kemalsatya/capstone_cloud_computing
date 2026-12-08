# Refleksi Individu — RafaelKyKy

**Tim/proyek:** Tim 7 / JournalFit

**Paket:** C — Modul 09, Capacity Planning, FinOps & Roadmap

**Tanggal:** 2026-11-23

**Branch:** `feat/m2-paket-c-capacity-finops`

**Status:** draft berdasarkan aktivitas dan evidence aktual; Owner perlu meninjau rumusan pembelajaran sebelum pengumpulan. Penyusunan dibantu AI.

## 1. Kontribusi dan bukti

- Menetapkan baseline Paket C pada main `be509cd`; menyelaraskan runtime lama dengan image source tersebut setelah tag manifest sebelumnya tidak tersedia di registry.
- Memulihkan dependensi dan cluster yang berhenti; menyiapkan Keycloak dan worker format, menjalankan Job migrasi/seed, serta memeriksa readiness, PVC, HPA dan telemetry.
- Menyusun collector dengan context eksplisit, metadata versi dan allowlist field; mencatat lima sampel CPU/RAM asli pada **21:20:42–21:23:22 WIB**, tanpa menyimpan token/Secret.
- Membuat worksheet yang memasukkan Keycloak, worker, platform dan rollout surge; menghitung ulang berdasarkan snapshot machine-readable.
- Menyusun model biaya dengan harga referensi resmi, asumsi volume/token/retensi, serta membedakan API AI USD 0 dari biaya infrastruktur.
- Memperbarui risiko/roadmap, evidence tiga panel dan draft Bab 10–12 laporan akhir.

Artefak utama: `evidence/capacity-finops/{live-metrics.txt,capture.json,analysis.json,README.md,09_evidence.jpg,report-chapters-10-12.md}`. Perubahan collector dan konfigurasi image dapat ditelusuri melalui diff branch; belum ada klaim commit/push atau kontribusi pada paket anggota lain.

## 2. Pembelajaran teknis yang didukung pekerjaan

- Request, limit dan utilisasi memiliki fungsi berbeda. RAM Keycloak 568–570Mi berada di atas request 512Mi, sehingga reservasi dapat terlalu kecil walaupun limit 1Gi belum tercapai pada sampel.
- Dua node k3d berbagi VM yang sama. Menjumlahkan kapasitas keduanya, atau menambahkan pemakaian pod di atas container node, akan menghasilkan kapasitas/footprint yang keliru.
- MemAvailable VM 54,05–56,48% lebih berguna untuk headroom host daripada angka unreserved scheduler, terutama ketika 14 container tidak memiliki request.
- Unit-cost memerlukan definisi pembagi yang benar: pemeriksaan format selesai, bukan seluruh HTTP request atau scope yang masih queued. Harga resmi pun tetap memerlukan asumsi layout/volume dan batas cakupan biaya.
- Status pg-boss telah berubah menjadi implementasi worker format; roadmap harus mengikuti kode/runtime aktual. Controller Argo yang hidup juga belum membuktikan GitOps jika Application belum ada.

## 3. Satu keputusan/trade-off desain

Keputusan yang dipertahankan adalah **tidak menurunkan request backend/worker atau jumlah replika hanya dari hasil idle**. Backend dua pod memakai 77–81Mi gabungan dan worker 29–30Mi, tetapi belum ada profil beban DOCX puncak pada run ini. Penghematan agresif dapat mengurangi ruang parsing, rollout dan kemampuan memenuhi service objective. Sebaliknya, Keycloak menjadi kandidat kenaikan request RAM ke 768Mi untuk divalidasi; angka rekomendasi tidak dinyatakan sudah diterapkan.

Model cloud memakai VM PostgreSQL self-managed dengan biaya yang transparan, alih-alih memberi label managed DB pada estimasi VM. Pilot tersebut lebih mudah dipetakan ke CloudStack, tetapi biaya operasional dan risiko DB/control-plane/Keycloak tunggal tetap harus dijelaskan.

## 4. Rencana perbaikan

Langkah berikutnya adalah profiling DOCX/login/queue dengan SLO dan metering completed jobs, resource budgets platform, migrasi storage sebelum sebaran lintas node, serta restore ulang sesudah migrasi schema. Setelah baseline stabil, scope worker abstract-only dan caching dievaluasi dari kualitas serta token aktual. Harga/volume proyeksi diganti dengan penggunaan dan biaya yang benar-benar teramati ketika lingkungan cloud tersedia.

## 5. Log kontribusi ringkas

| Waktu / tahap | Aktivitas terverifikasi | Bukti |
|---|---|---|
| 2026-11-23, sebelum capture | Pemeriksaan branch, dependensi, build/push dan penyelarasan runtime | `runtime-preparation.md`, konfigurasi tag image, snapshot resources/image |
| 2026-11-23 21:20:42–21:23:22 WIB | Capture final lima sampel dan probe runtime | `live-metrics.txt`, `capture.json` |
| 2026-11-23, setelah capture | Kalkulasi offline, model biaya, risiko dan materi laporan | `analysis.json`, `calculation-tables.md`, `finops-assumptions.json`, README dan draft laporan |

---

## 6. Identitas dan cakupan refleksi kumulatif

**Nama:** Rafael Ananta Razid

**NIM:** 2410512082

**Identitas Git:** RafaelKyKy

**Tanggung jawab:** M03 — Cloud-Native Platform; M08 — bagian FinOps beserta analisis kapasitas pendukungnya.

**Tanggal pelengkapan refleksi:** 2026-12-08

**Branch pelengkapan:** `individual-reflection`

Bagian 1–5 di atas merupakan catatan Paket C pada 23 November 2026 dan dipertahankan sebagai riwayat pekerjaan beserta bukti aslinya. Bagian berikut melengkapi kontribusi M03 dan M08 secara kumulatif. Tanggal, versi, serta status runtime dalam catatan lama tetap merujuk pada saat pengujian masing-masing, bukan kondisi runtime terbaru. Penyusunan tambahan ini dibantu AI berdasarkan artefak repositori dan riwayat Git.

### 6.1 Pemetaan terhadap milestone dosen

Acuan: [Final Capstone Project Guideline](../reference-docs/Cloud_Computing_Final_Capstone_Project_Guideline.pdf), §10 untuk milestone, §9 untuk standar bukti, serta §12H untuk isi refleksi individu.

| Milestone | Target dosen | Kontribusi saya dan bukti utama |
|---|---|---|
| **M03 / M3 — Cloud-Native Platform** | Container, Kubernetes, konfigurasi, probes dan resources; workload dapat dideploy berulang dan diperiksa. | Menyiapkan dan memvalidasi container non-root, manifest Kustomize, cluster k3d, Service/Ingress, ConfigMap/Secret runtime, PVC, health probes, resource baseline, serta pengujian rollout dan HPA. Lihat [ringkasan M3](../evidence/platform/RINGKASAN_M3_ANGGOTA_2.md) dan [indeks evidence platform](../evidence/platform/README.md). |
| **M08 / M8 — Capacity & FinOps, bagian FinOps** | Requests/limits, capacity headroom, cost/unit-cost dan roadmap; optimasi menjaga reliability/security. | Menyusun baseline utilisasi dan headroom pendukung model biaya, pemetaan IaaS/CloudStack, asumsi biaya/token/retensi, unit-cost dan prioritas optimasi Paket C. Lihat [evidence Capacity & FinOps](../evidence/capacity-finops/README.md) serta [draft Bab 10–12](../evidence/capacity-finops/report-chapters-10-12.md). |

Nomor milestone berbeda dari nomor folder evidence: **M03 dipetakan ke domain `04-platform-kubernetes` / `evidence/platform/`**, sedangkan **M08 dipetakan ke domain `09-capacity-finops` / `evidence/capacity-finops/`**. Sebutan Progress Milestone 2 pada Paket C adalah checkpoint pengumpulan tim.

## 7. Kontribusi M03 — Cloud-Native Platform

Pada M03, saya bertanggung jawab menyiapkan platform agar aplikasi JournalFit dapat dijalankan sebagai workload cloud-native dan diperiksa melalui konfigurasi serta bukti runtime. Pekerjaan saya meliputi:

1. **Persiapan lingkungan dan container.** Saya memeriksa layanan lab, konflik port dan dependensi, memvalidasi Compose, serta membangun dan menguji image aplikasi. Bukti runtime menunjukkan proses non-root UID/GID 10001, direktori uploads dapat ditulis, dan endpoint liveness/readiness memberikan HTTP 200. Build dan pengujian kandidat source yang berubah dicatat terpisah agar versi source tidak tertukar dengan image yang telah diuji di Kubernetes. Bukti: [docker-build.txt](../evidence/platform/docker-build.txt), [docker-runtime.txt](../evidence/platform/docker-runtime.txt), dan [validasi kandidat source](../evidence/platform/final-source-validation-20261110.txt).
2. **Manifest deklaratif dan service exposure.** Saya menyusun dan memvalidasi manifest Deployment, Service, Ingress, ConfigMap, referensi Secret dan PVC melalui Kustomize. Konfigurasi mencakup startup/liveness/readiness probes, resource requests/limits, dan runtime non-root. Secret nyata diberikan saat runtime. Bukti: [manifest-validation.txt](../evidence/platform/manifest-validation.txt), [deployment-prerequisites.txt](../evidence/platform/deployment-prerequisites.txt), dan [dokumentasi deployment](../deployment/README.md).
3. **Deployment dan verifikasi aplikasi.** Saya menyiapkan cluster k3d satu server/satu agent, memverifikasi image registry, koneksi database, lalu menjalankan deployment awal setelah prasyarat database terpenuhi. Dua pod Ready dan PVC Bound dilanjutkan dengan pengujian melalui Ingress: health HTTP 200, upload DOCX HTTP 201, dan laporan HTTP 200. Bukti: [registry-image.txt](../evidence/platform/registry-image.txt), [application-deployment.txt](../evidence/platform/application-deployment.txt), serta [application-transaction.txt](../evidence/platform/application-transaction.txt).
4. **Persistensi ketika pod diganti.** Saya memeriksa checksum DOCX pada replica, mengganti satu pod, dan memastikan UID pod berubah sementara checksum file tetap sama serta laporan tetap HTTP 200. Observasi berlangsung sekitar 32,5 detik termasuk polling. Bukti: [pod-replacement-persistence.txt](../evidence/platform/pod-replacement-persistence.txt).
5. **Rolling update dan autoscaling.** Pengujian rolling update artifact metadata mencatat 777 request dengan nol kegagalan teramati, rollout 22,53 detik, dan p95 latensi 26,73 ms. Pengujian HPA dengan 64 worker beban baca menghasilkan 19.865 request selesai tanpa kegagalan tercatat dan perubahan replica 2 → 3 → 2. Saya juga memeriksa reapply manifest agar tidak mereset replica milik HPA. Bukti: [rolling-update-result.json](../evidence/platform/rolling-update-result.json), [hpa-result.json](../evidence/platform/hpa-result.json), dan [hpa-replica-ownership.txt](../evidence/platform/hpa-replica-ownership.txt).
6. **Troubleshooting dan handoff.** Saya menelusuri readiness 503 akibat resolusi host database setelah restart, memeriksa konektivitas sebelum menyesuaikan konfigurasi, serta menyiapkan dokumentasi platform dan handoff delivery. Koreksi alias untuk Docker Linux pada 23 November tetap tercantum dalam log. Instalasi controller Argo CD pada tahap ini dicatat sebagai persiapan integrasi M4. Bukti: [readiness-dns-recovery-20261110.txt](../evidence/platform/readiness-dns-recovery-20261110.txt), [INTEGRATION_CONTRACT.md](../deployment/INTEGRATION_CONTRACT.md), dan [delivery-preflight.txt](../evidence/platform/delivery-preflight.txt).

### 7.1 Pembelajaran teknis M03

Saya belajar bahwa status **Running** belum cukup untuk menyatakan layanan siap dipakai. Readiness melindungi aliran trafik ke pod yang belum siap, sedangkan liveness dan startup probe menangani kebutuhan yang berbeda. Pemeriksaan koneksi `SELECT 1` juga perlu dilengkapi dengan pengujian skema dan transaksi; karena itu saya menghubungkan bukti deployment dengan upload dan pembacaan laporan.

Saya juga memahami bahwa persistensi harus dibuktikan dengan data yang sama sebelum dan sesudah pergantian pod. Kesamaan checksum DOCX memberi bukti yang lebih kuat daripada sekadar PVC berstatus Bound. Namun PVC local-path RWO yang dipakai bersama pada satu node tetap menjadi failure boundary: dua replica backend belum memberikan ketahanan terhadap kegagalan node storage.

Pada HPA, target CPU 70% dihitung terhadap **request**, bukan limit. Walaupun replica berhasil bertambah, CPU sempat mencapai 249% dari request dan replica dibatasi maksimum tiga. Dari sini saya belajar memisahkan keberhasilan mekanisme scaling dari pemenuhan target layanan. Demikian pula, nol kegagalan pada sampel rolling update adalah hasil satu run lokal dengan perubahan metadata image, sehingga kesimpulannya mengikuti cakupan uji tersebut.

### 7.2 Keputusan dan trade-off M03

Keputusan platform yang saya terapkan adalah menggunakan **PVC local-path RWO dengan penempatan replica pada node storage yang sama** untuk baseline lab. Pilihan ini membuat file unggahan dapat dibagi oleh replica dan tetap tersedia ketika satu pod diganti, dengan konfigurasi yang dapat diuji dalam lingkungan semester. Konsekuensinya, storage menjadi titik kegagalan tunggal dan membatasi penyebaran replica lintas node.

Saya menerima trade-off tersebut untuk baseline yang terverifikasi sambil mendokumentasikan kebutuhan migrasi ke object storage/shared storage sebelum mengklaim ketahanan lintas node. Pada pengaturan scaling, saya menyerahkan jumlah replica kepada HPA dan memeriksa perilaku reapply agar desired state deployment tidak terus mengembalikan jumlah replica yang sedang dinaikkan HPA.

## 8. Kontribusi M08 — FinOps dan analisis pendukung

Pekerjaan FinOps saya menghubungkan kebutuhan platform dengan biaya per hasil bisnis, yaitu **pemeriksaan format yang selesai**. Rincian capture asli, pembelajaran awal dan keputusan rightsizing tetap tersedia pada bagian 1–5. Pelengkap hasilnya adalah:

- **Baseline yang dapat ditelusuri.** Saya menyiapkan runtime pasca-Keycloak/worker dan merekam lima sampel pada 23 November 2026, 21:20:42–21:23:22 WIB. Collector, metadata versi, [capture.json](../evidence/capacity-finops/capture.json), dan [live-metrics.txt](../evidence/capacity-finops/live-metrics.txt) menghubungkan angka analisis dengan kondisi runtime saat itu.
- **Kapasitas sebagai dasar biaya.** Worksheet memasukkan backend, worker, Keycloak dan platform pendukung, termasuk kebutuhan HPA maksimum dan surge rollout. Saya membedakan utilisasi terukur, reservasi scheduler dan kapasitas host, serta menghindari penghitungan ganda dua node k3d yang berbagi satu VM. Perhitungan dapat ditelusuri di [analysis.json](../evidence/capacity-finops/analysis.json) dan [calculation-tables.md](../evidence/capacity-finops/calculation-tables.md).
- **Pemetaan infrastruktur dan unit-cost.** Saya menyusun skenario pilot satu control-plane VM, dua worker VM, satu VM PostgreSQL self-managed, load balancer, object storage dan backup. Dengan harga pembanding serta cakupan yang dijelaskan di [finops-assumptions.json](../evidence/capacity-finops/finops-assumptions.json), estimasinya **USD 141,80/bulan**. Pada asumsi **50.000 pemeriksaan format selesai/bulan**, unit-cost infrastrukturnya **USD 0,002836/pemeriksaan**. Volume tersebut merupakan skenario biaya; tidak berasal dari benchmark throughput.
- **Biaya AI dan kontrol pemakaian.** Jalur format deterministik pada baseline capture tidak memanggil LLM sehingga biaya API AI-nya USD 0; infrastruktur tetap berbiaya. Untuk proyeksi v2, perbandingan input/output 8.000/1.000 token dengan 600/300 token menghasilkan biaya API USD 45,00 versus USD 6,75 per 50.000 panggilan, atau pengurangan 85% pada asumsi tersebut. Kualitas keluaran, retry, cache dan token aktual masih perlu diukur.
- **Optimasi dan roadmap.** Saya mempertahankan minimum dua backend, probes, kontrol JWT/non-root, telemetry dan kebutuhan recovery. Keycloak dengan RAM terukur 568–570Mi terhadap request 512Mi menjadi kandidat validasi request 768Mi. Rekomendasi tersebut dibedakan dari perubahan resource yang sudah diterapkan. Hasil dirangkum dalam [09_evidence.jpg](../evidence/capacity-finops/09_evidence.jpg) dan [draft Bab 10–12](../evidence/capacity-finops/report-chapters-10-12.md).

### 8.1 Pembelajaran dan hubungan M03–M08

Pengalaman M03 memberi saya dasar untuk memahami bahwa penghematan biaya tidak bisa dipisahkan dari perilaku deployment. Minimum replica, headroom rollout, kebutuhan parsing DOCX, storage, serta layanan identitas ikut menentukan kapasitas yang perlu dibayar. Menurunkan request hanya karena sampel idle terlihat kecil dapat mengubah perilaku scheduling dan HPA tanpa menjamin biaya layanan per pemeriksaan benar-benar membaik.

Melalui M08, saya belajar menyatakan asumsi secara eksplisit: harga pembanding bukan tagihan CloudStack, jumlah pemeriksaan selesai bukan jumlah HTTP request, dan biaya token nol bukan biaya sistem nol. Analisis ini membantu saya menjelaskan keputusan biaya dengan batas bukti yang jelas, sekaligus menghubungkan optimasi dengan reliability dan security.

Catatan bahwa scope AI/object storage belum diimplementasikan dalam evidence FinOps berlaku untuk **baseline 23 November 2026**. Riwayat repositori kemudian memuat perkembangan fitur tersebut oleh tim; perkembangan setelah capture tidak dipakai untuk mengubah hasil pengukuran lama atau menambah klaim kontribusi pribadi saya.

## 9. Log kontribusi kumulatif dan keterlacakan Git

Tabel ini melengkapi log bagian 5. Tanggal commit menunjukkan pencatatan perubahan dalam Git; tanggal pengujian tetap mengikuti timestamp pada evidence.

| Tanggal commit | Commit | Kontribusi tercatat |
|---|---|---|
| 2026-11-09 | `65e483f` | Baseline integrasi platform, roadmap dan evidence lab. |
| 2026-11-09 | `e30a3d6` | Container Node.js non-root yang telah diverifikasi. |
| 2026-11-09 | `3bdf305` | Manifest Kubernetes dan evidence validasi lokal. |
| 2026-11-10 | `359c51c` | Verifikasi reliability deployment, rolling update dan autoscaling. |
| 2026-11-10 | `7eeb515` | Persiapan Argo CD dan handoff integrasi CI kepada domain delivery. |
| 2026-11-10 | `6249d45` | Pelengkapan portfolio M3 dan troubleshooting readiness. |
| 2026-11-22 | `4592e14` | Finalisasi dokumentasi dan evidence M3. |
| 2026-11-23 | `7dd4b0f` | Evidence kapasitas terukur, analisis FinOps dan refleksi Paket C. |

Commit di atas tercatat dengan author **RafaelKyKy**. Pernyataan pada bagian 1 bahwa belum ada klaim commit/push merupakan catatan historis saat capture; tabel ini menambahkan keterlacakan commit yang kini tersedia dalam repositori.

## 10. Rencana perbaikan dan simpulan refleksi

| Prioritas | Perbaikan yang saya rencanakan | Ukuran keberhasilan |
|---|---|---|
| 1 | Memperbarui baseline kapasitas pada versi aplikasi terbaru dengan beban DOCX, login dan antrean yang representatif. | Versi image/manifest tercatat; p95 latensi, backlog, RAM, throttling dan completed jobs dapat dikaitkan dengan target layanan. |
| 2 | Memvalidasi rightsizing Keycloak/backend/worker menggunakan profil beban, lalu membandingkan sebelum–sesudah. | Resource memenuhi target tanpa OOM atau penurunan layanan; minimum replica, probes dan kontrol akses tetap bekerja. |
| 3 | Menguji kembali storage dan penempatan replica lintas node setelah integrasi storage tim. | Dokumen dan hasil tetap konsisten saat pod berpindah node; checksum, isolasi akses serta hasil restore diperiksa. |
| 4 | Mengganti pembagi biaya dan asumsi pemakaian dengan metering pemeriksaan selesai, volume/retensi storage, token serta retry aktual. | Unit-cost dapat dihitung ulang untuk periode dan versi yang sama, dengan komponen biaya serta sumber harga yang jelas. |

Secara keseluruhan, kontribusi M03 mengajarkan saya membuktikan bahwa workload dapat dibangun, dideploy, diperiksa dan dioperasikan. Kontribusi FinOps pada M08 melanjutkan pembelajaran itu menjadi pertanyaan apakah kapasitas dan biayanya masuk akal untuk layanan yang dihasilkan. Hal terpenting yang saya ambil adalah menghubungkan setiap keputusan dengan bukti, menyebutkan batas pengujian, dan memprioritaskan perbaikan berdasarkan dampaknya pada layanan.
