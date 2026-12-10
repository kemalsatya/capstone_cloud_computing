# Refleksi Individu — Muhammad Rafi Agastya

**Tim/proyek:** Tim 7 / JournalFit

**Paket:** B — Evidence 07 (Observability & SLO) & Evidence 08 (Reliability & Disaster Recovery)

**Tanggal:** 2026-12-07

**Branch 07:** `feat/evidence-jpg-trivy-observability`
**Branch 08:** `feat/evidence-08-reliability`

## 1. Kontribusi dan bukti

### Evidence 07 — Observability & SLO

- Menyiapkan dan memulihkan runtime observabilitas lokal (`docker compose --profile observability --profile ci-cd up -d`) bersama kluster `k3d-capstone`, termasuk menyelesaikan konflik container lama (`capstone-gitea`, `capstone-grafana`, `journalfit-postgres`, `journalfit-app`, `journalfit-worker-format`) dan bentrok port `5432` dengan service PostgreSQL lokal Windows (`postgresql-x64-18`).
- Mengirimkan traffic uji HTTP ke endpoint `/health/ready` melalui Docker Compose (`127.0.0.1:8000`) dan Kubernetes Traefik Ingress (`127.0.0.1:8088`, `Host: journalfit.localhost`), seluruhnya mengembalikan `HTTP 200`.
- Memverifikasi endpoint `/metrics` pada backend (`http_requests_total` dan `http_request_duration_seconds_count`), memeriksa status scrape `UP` pada Prometheus (`http://localhost:9090/targets`) untuk target `app:8000` (`local-compose`) dan `journalfit.localhost:8088` (`k3d-ingress`), serta memverifikasi visualisasi 4 Golden Signals dan SLO pada dashboard Grafana *JournalFit - Backend & SLO Observability* (`http://localhost:3000`).

Artefak utama Evidence 07: `evidence/observability/{prometheus.yml,slo-sli.md,README.md,07_evidence.jpg,provisioning/dashboards/journalfit-slo-dashboard.json}`, `source/src/app.js`, dan `source/src/common/middlewares/metrics.js`.

### Evidence 08 — Reliability & Disaster Recovery

- **Controlled Pod Failure (Kubernetes Self-Healing):** Menghapus paksa 1 pod `journalfit-backend-56657c6848-pwqs8`; ReplicaSet otomatis menumbuhkan pod pengganti `journalfit-backend-56657c6848-vcckw` hingga berstatus `1/1 Running` dalam **~6 detik**, sementara probe `/health/ready` melalui Ingress tetap merespons `HTTP 200` tanpa downtime.
- **Controlled Drift Failure (Argo CD `selfHeal`):** Memasang Argo CD `v2.11.0` ke namespace `argocd` dan menerapkan `automation/argocd/application.yaml`, lalu menghapus paksa `service/journalfit-backend` dan memverifikasi bahwa Argo CD otomatis memulihkan service tersebut dalam hitungan detik (`AGE: 13s`, port `80/TCP,9100/TCP`).
- **Database Backup & Isolated Restore Drill:** Mengeksekusi `pg_dump -U capstone -d journalfit -Fc` dari container `journalfit-postgres`, membuat database kosong terisolasi `journalfit_demo_restore`, dan menjalankan `pg_restore` dengan durasi RTO terukur **0,42 detik** (`19.54.08,65` → `19.54.09,07`), jauh di bawah target SLO `< 5 menit`. Seluruh **6 tabel inti** (`check_results`, `findings`, `format_rule_templates`, `manuscripts`, `tenants`, `users`) dan data (`total_manuscripts = 1`) terverifikasi pulih sebelum database drill dan file dump sementara dibersihkan.

Artefak utama Evidence 08: `evidence/reliability-recovery/{README.md,panel1-pod-failure-log.txt,restore-proof.txt,08_evidence.jpg,backup_journalfit_20261124_141515.sql}`, `evidence/platform/rolling-update-result.json`, `deployment/deployment.yaml`, dan `automation/argocd/application.yaml`.

## 2. Pembelajaran teknis yang didukung pekerjaan

### Evidence 07 — Observability & SLO

- Metrik **Counter** (`http_requests_total`) dan **Histogram** (`http_request_duration_seconds`) memiliki peran berbeda dalam evaluasi SLO: Counter menghitung laju request dan rasio error `5xx`, sedangkan bucket Histogram diperlukan untuk mengestimasi latensi persentil ke-95 (`p95`) secara konsisten.
- Dashboard observabilitas yang memakai jendela waktu pendek (`now-15m`) membutuhkan traffic uji aktif agar grafik 4 Golden Signals merefleksikan kondisi layanan terkini, bukan dianggap kosong padahal scraper berjalan normal.
- Menggabungkan target `app:8000` (`local-compose`) dan `journalfit.localhost:8088` (`k3d-ingress`) dalam satu konfigurasi Prometheus mempermudah perbandingan perilaku runtime lokal dengan kluster Kubernetes.

### Evidence 08 — Reliability & Disaster Recovery

- Pemulihan cepat (~6 detik) dengan zero downtime saat penghapusan pod bergantung pada kombinasi **ReplicaSet**, jumlah minimal `2` replika, serta `readinessProbe` (`/health/ready`) yang memastikan Traefik Ingress hanya mengirim trafik ke pod yang benar-benar siap.
- Mekanisme `selfHeal: true` pada Argo CD bekerja berdasarkan perbandingan terus-menerus antara *desired state* di Git dan *live state* di kluster; penghapusan manual `Service` langsung dikoreksi tanpa intervensi operator.
- File backup `pg_dump` belum cukup membuktikan kesiapan disaster recovery tanpa **isolated restore drill**: memulihkan ke database sementara (`journalfit_demo_restore`) memvalidasi skema, jumlah baris, dan RTO aktual tanpa mengganggu database utama yang aktif.
- Perbedaan perilaku shell di Windows (`cmd.exe` vs Git Bash) memengaruhi eksekusi skrip pemulihan — misalnya perintah `time` di `cmd.exe` adalah perintah pengubah jam sistem yang mengonsumsi *stdin*, sehingga proses redirect `pg_restore` gagal jika dijalankan langsung dengan sintaks Bash di `cmd.exe`.

## 3. Keputusan / trade-off desain

### Evidence 07 — Observability & SLO

Keputusan yang diambil adalah mempertahankan konfigurasi Prometheus dengan **retensi penyimpanan singkat 3 hari** dan interval scrape **10 detik** untuk efisiensi resource laptop pengembangan, serta berfokus pada pemantauan dashboard Grafana sebelum menambahkan sistem *alerting* eksternal. Trade-off-nya, riwayat metrik jangka panjang tidak tersimpan dan deteksi insiden masih bergantung pada pemantauan dashboard secara aktif.

### Evidence 08 — Reliability & Disaster Recovery

Keputusan yang dipertahankan adalah penggunaan **PVC `ReadWriteOnce` (`local-path`) dengan *node pinning*** (`journalfit-storage: uploads`, **ADR-005**) dan **backup `pg_dump` manual disertai *isolated restore drill*** (**ADR-008**). Pendekatan ini dipilih karena paling deterministik dan ringan untuk kluster `k3d` single-node, dengan trade-off yang diakui secara eksplisit: persistensi PVC belum mendukung failover lintas node, dan jadwal backup belum otomatis berjalan melalui `CronJob`.

## 4. Rencana perbaikan

### Evidence 07 — Observability & SLO

- Menambahkan **Alertmanager** dengan aturan peringatan proaktif apabila terjadi error `5xx > 0`, target `up == 0`, atau latensi `p95` mendekati batas SLO.
- Melakukan pengujian metrik di bawah beban konkurensi yang lebih tinggi dan bervariasi (termasuk upload `.docx` ke endpoint bisnis) agar distribusi histogram latensi merepresentasikan beban nyata.

### Evidence 08 — Reliability & Disaster Recovery

- Mengotomatiskan eksekusi `pg_dump` melalui **Kubernetes `CronJob`** berkala yang menyimpan artefak backup ke *off-site object storage* beserta verifikasi checksum dan uji restore otomatis.
- Memigrasikan penyimpanan upload dokumen dari PVC `ReadWriteOnce` ke *object storage* terdistribusi (seperti S3/Garage) agar replika pod dapat berjalan lintas node.
- Menyelaraskan manifest dan *Secret* workload tambahan pada sinkronisasi Argo CD agar status health `application/journalfit-backend` dapat mencapai `Healthy` sepenuhnya, bukan hanya `Synced`.

## 5. Log kontribusi ringkas

| Waktu / tahap                | Aktivitas terverifikasi                                                                                                                                                    | Bukti                                                                                   |
| ---------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------- |
| 2026-12-07 19:24–19:32 WIB  | Pembersihan container bentrok, penghentian service `postgresql-x64-18` di port `5432`, menyalakan Docker Compose & kluster `k3d-capstone` hingga pod `1/1 Running` | Output `docker ps`, `k3d cluster start`, `kubectl get pods`                       |
| 2026-12-07 ~19:35–19:40 WIB | Uji traffic `/health/ready`, scrape `/metrics`, verifikasi target `UP` di Prometheus dan grafik 4 Golden Signals di Grafana                                          | Endpoint `:8000/metrics`, `:9090/targets`, `:3000`, `evidence/observability/`   |
| 2026-12-07 19:42 WIB         | Controlled pod failure (`pwqs8` → `vcckw` pulih ~6 detik, Ingress `/health/ready` tetap `HTTP 200`)                                                               | Output `kubectl delete pod`, `kubectl get pods`, `curl.exe`                       |
| 2026-12-07 19:50–19:52 WIB  | Instalasi Argo CD `v2.11.0`, apply `application.yaml`, dan uji drift `selfHeal` pada `service/journalfit-backend` (`AGE: 13s`)                                   | `kubectl -n argocd get pods,applications.argoproj.io`, `kubectl delete/get service` |
| 2026-12-07 19:54 WIB         | Backup `pg_dump -Fc` & isolated restore ke `journalfit_demo_restore` (RTO `0,42 detik`, 6 tabel pulih, `total_manuscripts = 1`, cleanup selesai)                   | Output `pg_dump`, `pg_restore`, `psql \dt`, `SELECT COUNT(*)`                   |
