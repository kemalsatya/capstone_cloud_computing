# Refleksi Individu — Rafael Ananta Razid

**NIM:** 2410512082

**Identitas Git:** RafaelKyKy

**Tim/proyek:** Tim 7 / JournalFit

**Tanggung jawab:** M03 — Cloud-Native Platform (Evidence 04) dan M08 — Capacity & FinOps, terutama FinOps beserta analisis kapasitas pendukungnya (Evidence 09).

**Tanggal pembaruan:** 2026-12-08

**Branch kerja:** `feat/k8s-manifests`, `feat/m2-paket-c-capacity-finops`, dan `feat/m08-capacity-finops-refresh`

**Branch refleksi:** `individual-reflection`

Refleksi ini menggabungkan pembaruan GitHub pada commit `17adcdf` dengan pekerjaan M08 di commit `af9a409`. Catatan 23 November, pengujian platform sebelumnya, dan capture 7 Desember tetap dibedakan berdasarkan waktunya. Nomor milestone berbeda dari nomor evidence: **M03 adalah Evidence 04**, sedangkan **M08 adalah Evidence 09**. Acuan cakupan refleksi adalah [Final Capstone Project Guideline](../reference-docs/Cloud_Computing_Final_Capstone_Project_Guideline.pdf), terutama §9, §10, dan §12H.

## 1. Kontribusi dan bukti

### M03 — Cloud-Native Platform / Evidence 04

- **Persiapan lingkungan dan container:** Memeriksa layanan lab, konflik port dan dependensi, memvalidasi Compose, serta membangun dan menguji image aplikasi. Proses berjalan sebagai UID/GID 10001, direktori uploads dapat ditulis, dan endpoint liveness/readiness memberikan HTTP 200. Kandidat source dan image yang sudah diuji dicatat terpisah. Bukti: [docker-build.txt](../evidence/platform/docker-build.txt), [docker-runtime.txt](../evidence/platform/docker-runtime.txt), dan [validasi kandidat source](../evidence/platform/final-source-validation-20261110.txt).
- **Manifest deklaratif:** Menyiapkan Deployment, Service, Ingress, ConfigMap, referensi Secret dan PVC melalui Kustomize, termasuk startup/liveness/readiness probes, requests/limits, dan runtime non-root. Secret nyata diberikan saat runtime. Bukti: [manifest-validation.txt](../evidence/platform/manifest-validation.txt), [deployment-prerequisites.txt](../evidence/platform/deployment-prerequisites.txt), dan [dokumentasi deployment](../deployment/README.md).
- **Deployment dan transaksi:** Menyiapkan k3d satu server/satu agent, memverifikasi registry dan koneksi database, lalu menjalankan deployment setelah prasyarat database terpenuhi. Dua pod Ready dan PVC Bound dilengkapi pengujian Ingress: health HTTP 200, upload DOCX HTTP 201, dan laporan HTTP 200 pada versi pengujian tersebut. Bukti: [registry-image.txt](../evidence/platform/registry-image.txt), [application-deployment.txt](../evidence/platform/application-deployment.txt), dan [application-transaction.txt](../evidence/platform/application-transaction.txt).
- **Persistensi dan pergantian pod:** Memeriksa checksum DOCX, mengganti satu pod, lalu memastikan UID pod berubah sementara checksum tetap sama dan laporan tetap HTTP 200. Observasi sekitar 32,5 detik termasuk polling. Bukti: [pod-replacement-persistence.txt](../evidence/platform/pod-replacement-persistence.txt).
- **Rolling update dan HPA:** Run historis rolling update metadata image mencatat 777 request tanpa kegagalan teramati, rollout 22,53 detik, dan p95 26,73 ms. Run HPA dengan 64 worker mencatat 19.865 request selesai tanpa kegagalan tercatat dan replica 2 → 3 → 2. Reapply manifest juga diperiksa agar tidak mereset replica milik HPA. Bukti: [rolling-update-result.json](../evidence/platform/rolling-update-result.json), [hpa-result.json](../evidence/platform/hpa-result.json), dan [hpa-replica-ownership.txt](../evidence/platform/hpa-replica-ownership.txt).
- **Troubleshooting dan handoff:** Menelusuri readiness 503 akibat resolusi host database, memeriksa konektivitas sebelum mengubah konfigurasi, serta menyusun kontrak integrasi dan handoff delivery. Instalasi controller Argo CD pada tahap awal dicatat sebagai persiapan integrasi, bukan bukti GitOps lengkap. Bukti: [readiness-dns-recovery-20261110.txt](../evidence/platform/readiness-dns-recovery-20261110.txt), [INTEGRATION_CONTRACT.md](../deployment/INTEGRATION_CONTRACT.md), dan [delivery-preflight.txt](../evidence/platform/delivery-preflight.txt).
- **Verifikasi demo lanjutan:** Memperbaiki target load test script M04 dari `/metrics` menjadi `/health/ready`, karena metrics publik sengaja dimatikan. Run 10.000 request menghasilkan 0 kegagalan dalam sekitar 39,75 detik; HPA sempat naik dari dua ke tiga replica, kemudian kembali ke dua. Ini run terpisah dari pengujian historis 19.865 request. Perubahan script tercatat pada commit `af9a409`.

### M08 — Capacity & FinOps / Evidence 09

- **Baseline Paket C, 23 November:** Menetapkan baseline pada main `be509cd`, menyelaraskan runtime ketika tag lama tidak tersedia, memulihkan dependensi/cluster, menyiapkan Keycloak dan worker format, serta memeriksa Job migrasi/seed, readiness, PVC, HPA dan telemetry. Collector merekam lima sampel pada 21:20:42–21:23:22 WIB tanpa token/Secret. Bukti: [runtime-preparation.md](../evidence/capacity-finops/runtime-preparation.md), [capture.json](../evidence/capacity-finops/capture.json), dan [live-metrics.txt](../evidence/capacity-finops/live-metrics.txt).
- **Worksheet dan model biaya awal:** Memasukkan backend, worker, Keycloak, platform, HPA maksimum dan surge rollout; menyusun asumsi harga, volume, token dan retensi; memperbarui risiko/roadmap dan draft Bab 10–12. Model pilot mencakup satu control-plane VM, dua worker VM, satu VM PostgreSQL self-managed, load balancer, object storage dan backup. Bukti: [analysis.json](../evidence/capacity-finops/analysis.json), [calculation-tables.md](../evidence/capacity-finops/calculation-tables.md), [finops-assumptions.json](../evidence/capacity-finops/finops-assumptions.json), dan [draft laporan](../evidence/capacity-finops/report-chapters-10-12.md).
- **Refresh 7 Desember:** Memperbarui collector, analisis, rendering evidence dan worksheet untuk API, worker format/scope, Keycloak dan Garage. Capture idle dan workload disimpan terpisah di `run-20261207-idle-v2/` dan `run-20261207-workload-v2/`, dengan metadata versi dan allowlist field. Worksheet steady state mencatat CPU request/limit 700m/2450m dan RAM 1152/2560 MiB; HPA maksimum 800m/2700m dan RAM 1280/2816 MiB. Bukti pada branch M08: `evidence/capacity-finops/M08-refresh-20261207.md` dan folder kedua run tersebut.
- **Workload dan efisiensi:** Pada 30 DOCX, upload HTTP 202 dan format/scope mock selesai 30/30. p95 end-to-end 10,352 detik dan throughput run sekitar 0,314 pemeriksaan/detik. Analisis tetap mencatat 49 format attempts dengan 19 retry, bukan hanya hasil akhir yang berhasil.
- **FinOps terbaru:** Mempertahankan estimasi infra USD 141,80/bulan. Pada skenario 50.000 pemeriksaan/bulan, infra USD 0,002836/pemeriksaan; tambahan AI proyeksi USD 10,50 menghasilkan total USD 152,30 atau USD 0,003046/pemeriksaan. Dengan tarif input/output USD 0,17/0,36 per satu juta token, asumsi abstrak 600/300 token menghasilkan USD 0,000210/panggilan dibanding full-text 8.000/1.000 token USD 0,001720, atau penghematan 87,79%. Ini menggantikan asumsi lama untuk proyeksi terbaru, tanpa mengubah hasil capture historis.
- **Metering dan kesiapan release:** Menyiapkan ledger per-attempt melalui `source/migrations/004_ai_usage_attempts.sql`, `source/src/modules/ai/usage.repository.js`, integrasi scope worker, validasi harga Groq dan pengujian. Menyiapkan hook Job serta urutan release Argo. Migration 004 diuji di database disposable dan belum dirilis ke runtime; source M08 sudah dipush sebagai commit `af9a409`, tetapi image yang memuat seluruh perubahan M08 belum dirilis.

Artefak refresh M08 tersedia di branch `feat/m08-capacity-finops-refresh` pada commit `af9a409`; keberadaannya pada branch tersebut tidak berarti sudah tergabung ke `main` atau branch refleksi. Sementara itu, verifikasi runtime lanjutan memakai image `9717c05` dan mencapai Argo `Synced/Healthy`. Capture `release-20261207/pre-release-*.json` merekam kondisi **sebelum** pemulihan, bukan bukti status sehat sesudahnya.

## 2. Pembelajaran teknis yang didukung pekerjaan

### M03 — Platform

- **Running bukan berarti siap melayani.** Startup, liveness dan readiness memiliki tujuan berbeda. Readiness melindungi trafik dari pod yang belum siap; koneksi `SELECT 1` tetap perlu dilengkapi validasi skema dan transaksi upload/laporan.
- **Persistensi harus dibuktikan dengan data.** PVC Bound belum cukup. Checksum yang sama sebelum dan setelah penggantian pod membuktikan file bertahan, tetapi PVC local-path RWO pada satu node belum membuktikan failover node.
- **Scaling berhasil belum berarti target layanan terpenuhi.** Target HPA 70% dihitung dari request, bukan limit. Pada run historis CPU sempat 249% dari request walaupun replica bertambah dan dibatasi maksimum tiga. Run demo lanjutan sempat 298%/70%; kedua run tidak digabung menjadi satu benchmark.
- **GitOps memerlukan source, artifact dan runtime yang konsisten.** Image harus dapat ditarik; Job memiliki template/selector immutable; controller Argo hidup belum cukup tanpa Application dan verifikasi sync/health. Perubahan tag harus ditelusuri sampai imageID pod.

### M08 — Kapasitas dan FinOps

- **Request, limit dan utilisasi berbeda.** Pada baseline 23 November, Keycloak memakai 568–570 MiB dengan request 512 MiB. Pada refresh workload 7 Desember, pemakaiannya 525 MiB, sekitar 2,54% di atas request. Keduanya mendukung perlunya validasi reservasi, bukan otomatis berarti limit 1 GiB tidak cukup.
- **Hindari penghitungan ganda host.** Dua node k3d berbagi satu VM Docker. Kapasitas keduanya tidak boleh dijumlahkan sebagai dua mesin fisik, dan pemakaian pod tidak ditambahkan lagi di atas container node. Headroom historis 54,05–56,48% adalah snapshot 23 November; refresh idle 42,51–44,90% dan workload 42,06–44,57% adalah snapshot berbeda.
- **Pembagi biaya harus hasil bisnis yang selesai.** Volume 50.000 pemeriksaan adalah asumsi biaya, bukan kapasitas bulanan yang telah dibuktikan. Throughput 0,314 pemeriksaan/detik hanya berlaku pada run singkat, bukan kapasitas maksimum atau kemampuan 24/7.
- **Retry dan usage yang tidak diketahui harus terlihat.** Ledger per-attempt membantu mencegah biaya tersembunyi ketika respons AI gagal diparse atau diproses ulang. Pada capture mock, 14.100 token input dan 1.530 output bersifat sintetis; provider cost nol tidak berarti biaya infrastruktur nol.
- **Perbandingan AI bergantung pada asumsi.** Proyeksi lama mencatat USD 45,00 versus USD 6,75 per 50.000 panggilan dan pengurangan 85%. Refresh memakai tarif/asumsi baru dan menghasilkan 87,79%. Angka historis tetap sah untuk asumsi lamanya, tetapi tidak digunakan sebagai proyeksi terbaru.
- **Dokumentasi juga memiliki versi.** Catatan bahwa scope AI/object storage belum diimplementasikan dan Argo belum memiliki Application berlaku untuk baseline lama. Perkembangan fitur tim setelah capture tidak boleh diubah menjadi hasil pengukuran lama atau klaim kontribusi pribadi baru.

## 3. Keputusan/trade-off desain

### M03 — PVC lokal dan kepemilikan replica

Saya menggunakan **PVC local-path RWO dengan penempatan replica pada node storage yang sama** untuk baseline lab. Pilihan ini ringan dan dapat diuji: file tetap tersedia ketika satu pod diganti. Konsekuensinya, storage menjadi titik kegagalan tunggal dan membatasi penempatan lintas node. Shared/object storage dan uji recovery diperlukan sebelum mengklaim ketahanan lintas node.

Saya juga menyerahkan jumlah replica kepada HPA dan memeriksa reapply manifest agar tidak terus mengembalikan jumlah replica yang sedang dinaikkan HPA. Nol kegagalan pada sampel rollout tetap dibatasi oleh jenis trafik, versi dan durasi pengujiannya.

### M08 — Efisiensi tanpa mengurangi kontrol layanan

Keputusan saya adalah **tidak menurunkan request atau minimum dua backend hanya berdasarkan sampel idle**. Ruang parsing DOCX, lonjakan login, antrean dan surge rollout tetap diperlukan. Probes, JWT/JWKS, tenant isolation, non-root, Secret handling, observability dan recovery dipertahankan.

Request Keycloak 768 MiB adalah kandidat untuk diuji dengan login burst dan cold start, bukan perubahan yang sudah diterapkan. Abstract-only juga kandidat optimasi; kualitas scope check, token nyata, retry dan cache harus dibandingkan sebelum dipakai sebagai keputusan final. PostgreSQL self-managed dipilih agar model biaya transparan dan mudah dipetakan ke CloudStack, dengan konsekuensi beban operasional serta risiko database/control-plane/Keycloak tunggal yang tetap dijelaskan.

## 4. Rencana perbaikan

| Prioritas | Perbaikan yang saya rencanakan                                                                                                            | Ukuran keberhasilan                                                                                    |
| --------- | ----------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------ |
| 1         | Menyelaraskan source, image immutable, manifest, Job migrasi/verify dan Argo; merilis migration 004 setelah image M08 siap.               | ImageID sesuai source release, rollout selesai, Argo Synced/Healthy, schema dan ledger tervalidasi.    |
| 2         | Memprofilkan DOCX, login dan queue dengan konkurensi, cold start dan retry yang representatif.                                            | p95, completed jobs, backlog, RAM dan throttling dapat dikaitkan dengan SLO serta versi yang sama.     |
| 3         | Menguji rightsizing Keycloak/backend/worker, termasuk kandidat request Keycloak 768 MiB.                                                  | Tidak ada OOM atau regresi layanan; minimum replica, probes dan kontrol akses tetap bekerja.           |
| 4         | Mengganti asumsi biaya dengan metering completed checks, token/retry nyata, storage dan retensi; menguji abstract-only terhadap kualitas. | Unit-cost dapat direkonsiliasi per periode dan versi, dengan harga serta cakupan biaya yang eksplisit. |
| 5         | Menguji penempatan lintas node, checksum, isolasi akses dan restore setelah integrasi storage tim; menambah alerting.                     | Dokumen/laporan tetap konsisten saat pod berpindah, restore terverifikasi, dan kegagalan terdeteksi.   |

## 5. Log kontribusi ringkas dan keterlacakan Git

### Catatan asli Paket C — 23 November 2026

Log sebelumnya dipertahankan sebagai riwayat. Tanggal dan angka pada evidence mengacu pada saat pengujian, bukan kondisi runtime terbaru.

| Waktu / tahap                     | Aktivitas terverifikasi                                             | Bukti                                                                                               |
| --------------------------------- | ------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------- |
| 2026-11-23, sebelum capture       | Pemeriksaan branch, dependensi, build/push dan penyelarasan runtime | `runtime-preparation.md`, konfigurasi tag image, snapshot resources/image                         |
| 2026-11-23 21:20:42–21:23:22 WIB | Capture final lima sampel dan probe runtime                         | `live-metrics.txt`, `capture.json`                                                              |
| 2026-11-23, setelah capture       | Kalkulasi offline, model biaya, risiko dan materi laporan           | `analysis.json`, `calculation-tables.md`, `finops-assumptions.json`, README dan draft laporan |

### Riwayat kontribusi kumulatif dari GitHub

Commit berikut tercatat dengan author RafaelKyKy. Tanggal commit adalah tanggal pencatatan di Git; tanggal pengujian mengikuti timestamp evidence. Pernyataan lama bahwa belum ada klaim commit/push adalah catatan saat penyusunan awal, dan dilengkapi keterlacakan berikut.

| Tanggal commit | Commit      | Kontribusi tercatat                                                |
| -------------- | ----------- | ------------------------------------------------------------------ |
| 2026-11-09     | `65e483f` | Baseline integrasi platform, roadmap dan evidence lab.             |
| 2026-11-09     | `e30a3d6` | Container Node.js non-root yang telah diverifikasi.                |
| 2026-11-09     | `3bdf305` | Manifest Kubernetes dan evidence validasi lokal.                   |
| 2026-11-10     | `359c51c` | Verifikasi reliability deployment, rolling update dan autoscaling. |
| 2026-11-10     | `7eeb515` | Persiapan Argo CD dan handoff integrasi CI kepada domain delivery. |
| 2026-11-10     | `6249d45` | Pelengkapan portfolio M3 dan troubleshooting readiness.            |
| 2026-11-22     | `4592e14` | Finalisasi dokumentasi dan evidence M3.                            |
| 2026-11-23     | `7dd4b0f` | Evidence kapasitas terukur, analisis FinOps dan refleksi Paket C.  |

### Pembaruan M08 dan verifikasi lanjutan

| Waktu / tahap              | Aktivitas terverifikasi                                                                                               | Bukti                                                                                                                         |
| -------------------------- | --------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------- |
| 2026-12-07                 | Capture idle dan workload v2, termasuk 30 DOCX, p95, retry, dan pemakaian resource                                    | `run-20261207-idle-v2/`, `run-20261207-workload-v2/`                                                                      |
| 2026-12-07                 | Kalkulasi worksheet, headroom, unit cost, dan pembaruan risk/roadmap M08                                              | `M08-refresh-20261207.md`, `analysis.json`, `calculation-tables.md`                                                     |
| 2026-12-07                 | Implementasi migration 004, usage repository, integrasi worker, dan tes                                               | `source/migrations/004_ai_usage_attempts.sql`, `source/src/modules/ai/usage.repository.js`, `verification-20261207-v3/` |
| Setelah capture 2026-12-07 | Verifikasi pemulihan image `9717c05`, Job immutable, Argo sync dan deployment healthy                               | Output terminal verifikasi lanjutan; `release-20261207/pre-release-*.json` hanya merekam kondisi sebelum pemulihan.         |
| 2026-12-08                 | Commit dan push perubahan M08 ke branch `feat/m08-capacity-finops-refresh`, termasuk perbaikan target load test M04 | Commit `af9a409`                                                                                                            |
| 2026-12-08                 | Pelengkapan refleksi kumulatif M03/M08 di GitHub                                                                      | Commit `17adcdf` pada branch `individual-reflection`                                                                      |

Secara keseluruhan, M03 mengajarkan saya membuktikan bahwa workload dapat dibangun, dideploy, diperiksa dan dioperasikan. M08 melanjutkannya menjadi pertanyaan apakah kapasitas dan biayanya masuk akal untuk hasil bisnis yang dihasilkan. Pembelajaran terpenting bagi saya adalah menghubungkan keputusan dengan bukti, menjaga keterlacakan versi, menyebutkan batas pengujian, dan memprioritaskan perbaikan berdasarkan dampaknya pada layanan.
