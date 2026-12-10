# Refleksi Individu — Liaurentino

**Tim/proyek:** Tim 7 / JournalFit

**Paket:** D — Modul 10 (ADR), 01 (Business), 02 (Architecture), 11 (Demo & Defense), serta Otomasi CI/CD, GitOps & E2E Test Suite

**Tanggal:** 2026-12-07

**Branch:** `fix/e2e-demo-and-pr-template`

## 1. Kontribusi dan bukti

- **CI/CD, GitOps & Observability dasar (`68cd21f`, `eee48ee`, `cf78b0d`, `a9d5993`, `792d678`, `d9e9bab`, `1d7f827`):** Menyelaraskan struktur repositori capstone, menyiapkan pipeline build/tag immutable (`SHA7`), manifest Argo CD (`automation/argocd/application.yaml`), skrip rollback, provisioning dashboard SLO Grafana + target Prometheus k3d Ingress, serta menyelaraskan pipeline ke Node 22.
- **Arsitektur & ADR — Paket D (`d416c93`, `1d7f827`, `2d27cc0`, `226c11d`):** Menyusun dan mengaudit `ADR-001` hingga `ADR-009` (termasuk penambahan `ADR-009` untuk Keycloak OIDC tenant claim dan penyelarasan pasca-PR #20 untuk Scope AI, Garage S3, dan `pg_restore`), membangun model ArchiMate 3.2 (`architecture/journalfit-architecture.archimate`) beserta 4 view arsitektur (`02_evidence.jpg`), ringkasan bisnis (`01_evidence.jpg`), dan bukti conformance ADR (`10_evidence.jpg`).
- **Otomasi Verifikasi & E2E Demo (`82e607a`, `add65ab`, `dc50140`, `5681149`, `52350a1`):** Mengganti pengecekan statis menjadi skrip pengujian operasional live berbasis Bash untuk seluruh milestone `01`–`11` (`automation/scripts/tests/`), menambahkan fallback CoreDNS `host.k3d.internal` dan uji load/drift, memperbaiki injeksi secret Garage S3 ke `worker-scope` serta idempotensi seed DB, dan menyusun bukti E2E Demo 11 (`demo/e2e-live-run.txt`, `demo/panduan-demo-m3.md`, `11_evidence.jpg`).

Artefak utama:

- `decisions/ADR-001..009`, `decisions/adr-conformance-test.txt`, `decisions/10_evidence.jpg`
- `architecture/journalfit-architecture.archimate`, `architecture/ARCHIMATE_SPECIFICATION.md`, `evidence/business/01_evidence.jpg`, `evidence/architecture/02_evidence.jpg`
- `automation/argocd/application.yaml`, `automation/scripts/`, `automation/scripts/tests/`
- `demo/e2e-live-run.txt`, `demo/panduan-demo-m3.md`, `demo/11_evidence.jpg`

## 2. Pembelajaran teknis yang didukung pekerjaan

- **Pengujian live jauh lebih valid daripada cek statis:** Mengubah skrip verifikasi milestone `01`–`11` ke Bash operasional live langsung mengungkap bug integrasi nyata yang sebelumnya tersembunyi—seperti ketidaksesuaian key `garage_rpc_secret`, kredensial S3 yang belum terinjeksi ke `worker-scope`, serta kegagalan seed saat dijalankan ulang.
- **Idempotensi & immutability di Kubernetes/GitOps:** Resource `Job` di Kubernetes (`journalfit-db-setup`) memiliki `spec.template` dan `spec.selector` yang *immutable*. Ketika tag image berubah di `deployment/kustomization.yaml`, Argo CD gagal melakukan in-place apply terhadap Job lama sampai Job lama dihapus atau diberi sync-option/hook khusus. Begitu pula skrip seed DB wajib idempoten agar aman dijalankan berulang.
- **Konsistensi antara arsitektur, ADR, dan runtime aktual:** Setiap perubahan besar di kode (seperti integrasi Keycloak OIDC di PR #11/#12 dan Scope AI + Garage S3 di PR #20) menuntut pembaruan serentak pada diagram ArchiMate, ADR, manifest K8s, dan skrip E2E agar tidak terjadi *documentation drift*.
- **Isolasi jaringan kluster lokal (`k3d`):** Di lingkungan k3d lokal, resolusi `host.k3d.internal` dan sinkronisasi tag image antara registry host (`localhost:5001`) dengan alias in-cluster (`registry:5000`) perlu ditangani eksplisit agar pod tidak terjebak `ImagePullBackOff` atau gagal terhubung ke layanan host.

## 3. Satu keputusan/trade-off desain

Keputusan yang diambil adalah **memisahkan verifikasi menjadi skrip Bash modular per milestone (`01`–`11`) yang mengeksekusi perintah live (`kubectl`, `curl`, `psql`, `docker`)**, alih-alih mempertahankan skrip pengecekan file statis berbasis Python.

- **Keuntungan:** Setiap klaim pada laporan, ADR, dan demo dapat direproduksi langsung terhadap runtime aktual di satu perintah, sehingga meminimalkan risiko klaim palsu saat demo defense.
- **Trade-off:** Eksekusi test menjadi bergantung pada kesiapan lingkungan lokal (Docker Desktop, kluster `k3d-capstone`, Keycloak, dan PostgreSQL harus aktif lebih dulu) dan membutuhkan waktu eksekusi lebih lama dibanding cek statis.

## 4. Rencana perbaikan

- Menambahkan anotasi Argo CD (`argocd.argoproj.io/sync-options: Force=true,Replace=true` atau `PreSync` hook dengan `BeforeHookCreation`) pada `deployment/db-setup-job.yaml` agar pembaruan tag image otomatis tidak terhambat error immutability `Job`.
- Mengintegrasikan sebagian suite `automation/scripts/tests/` ke dalam GitHub/Gitea Actions untuk verifikasi otomatis pada setiap Pull Request.
- Memperkuat pemisahan environment demo lokal dan staging agar manajemen secret (Keycloak, DB, Garage S3) tidak lagi mengandalkan setup manual per mesin.

## 5. Log kontribusi ringkas

| Waktu / tahap            | Aktivitas terverifikasi                                                                                                                                         | Bukti                                                                                                  |
| ------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------ |
| 2026-11-09 – 2026-11-10 | Setup struktur proyek, pipeline CI/CD, manifest Argo CD, dan skrip rollback                                                                                     | `68cd21f`, `eee48ee`, `cf78b0d`, `a9d5993`, `a8923ea`                                        |
| 2026-11-17 – 2026-11-18 | Sinkronisasi manifest K8s, E2E script, provisioning Grafana/Prometheus, ADR-001..008, dan panduan pembagian tugas M2                                            | `792d678`, `d9e9bab`, `d416c93`, `ac5fcfc`                                                     |
| 2026-11-22 – 2026-11-24 | Penambahan ADR-009 Keycloak, model ArchiMate 3.2 (`01`/`02`), ADR conformance (`10`), E2E Demo (`11`), dan refactor test suite live Bash `01`–`11` | `1d7f827`, `8d66fed`, `13ec3c5`, `2d27cc0`, `82e607a`, `067929f`, `add65ab`, `dc50140` |
| 2026-12-02 – 2026-12-04 | Penyelarasan docs/tests pasca-PR #20 (Scope AI, Garage S3, `pg_restore`), perbaikan secret `worker-scope` & seed idempoten, serta update panduan demo M3    | `226c11d`, `5681149`, `52350a1`                                                                  |
