# 11 - Panduan Demo End-to-End, Automation & Verifikasi per Evidence (Demo 11)

**Milestone:** FINAL — End-to-End Demo Script, Automation & Technical Defense (Bobot Rubrik: 2.5%)  
**Artefak Bukti:** [`11_evidence.jpg`](./11_evidence.jpg) & [`e2e-live-run.txt`](./e2e-live-run.txt)

---

## 1. Standar Evidence (Guideline 2 Section 9)

| Field | Detail |
| :--- | :--- |
| **Scope** | Penjelasan Demo 11 terintegrasi (M0–M7), panduan menjalankan seluruh automation end-to-end (`e2e-milestone-test.sh` & `run-milestone-tests.sh`), panduan verifikasi masing-masing evidence (`01`–`11`), serta 12 Bank Pertanyaan Technical Defense (§13.1). |
| **Owner** | Tim 7 (JournalFit) |
| **Source / Version** | `automation/scripts/e2e-milestone-test.sh`, `automation/scripts/tests/run-milestone-tests.sh`, `source/tests/*.test.js` + `integration/negative-authorization.test.js` (`NT-01..NT-10`), `deployment/kustomization.yaml` (`newTag: be509cd`), commit `main` (`f2f81bf`). |
| **Timestamp** | Eksekusi live baseline M2: 2026-11-23 18:55 WIB \| Sinkronisasi PR #19/#20 (Garage S3, Scope Worker AI, `host.k3d.internal`, Internal Metrics): 2026-12-02 |
| **Method** | Eksekusi otomatis `e2e-milestone-test.sh --with-trivy` pada stack aktif (PostgreSQL 17, Keycloak 26.8.2, Express 5, `worker-format` & `worker-scope` `pg-boss`, Garage S3, `k3d-capstone`, Local OCI Registry `:5001`, Argo CD, Prometheus `:9090`, Grafana `:3000`, Trivy) dan `run-milestone-tests.sh all` (`--with-load-test`, `--with-drift-test`, `--with-trivy`, `--keep-backup`). |
| **Observation** | Live E2E baseline selesai dengan **`PASS: 76 | FAIL: 0 | SKIP: 3`**; uji live tambahan pasca-merge memverifikasi HPA load balancing (`10.000/10.000 OK`, `0 fail`, `404 req/s`, CPU `5% -> 140%/70%`, pod ke-3 otomatis tercipta) serta Argo CD `selfHeal` (`service/journalfit-backend` pulih dalam `2 detik`). PR #20 menambahkan Garage S3, `worker-scope` (`AI_MODE=mock\|groq`), Tenant Admin (`003_tenant_admin.sql`), metrik internal (`:9100`/`:9101`), dan suite `NT-01..NT-10`. |
| **Interpretation** | Seluruh modul cloud-native (aplikasi, async workers, object storage S3, platform K8s, GitOps, keamanan, observability, capacity/FinOps, dan recovery) terbukti berjalan sinkron secara end-to-end dan reproducible dari satu skrip terpadu maupun per modul. |
| **Limitation** | 3 item berstatus `SKIP` pada run awal karena cold start Keycloak K8s (~72s) dan transisi health Argo CD; di lab default, `AI_MODE=mock` digunakan (mode `groq` butuh `GROQ_API_KEY`) dan Garage S3 / PVC `1Gi local-path` RWO berjalan pada 1 node worker (`k3d-capstone-agent-0`, belum multi-AZ HA). |
| **Decision Supported** | Membuktikan kesiapan runtime menyeluruh untuk sidang akhir dan memvalidasi seluruh `ADR-001` s.d. `ADR-009`. |

---

## 2. Penjelasan Demo 11 & Baseline Platform

**Demo 11** adalah tahap verifikasi dan demonstrasi terpadu yang menguji ulang seluruh evidence (`01` s.d. `10`) dalam satu alur kerja nyata di atas kluster hidup:
- **Platform Baseline Terverifikasi:** `DB_HOST=host.k3d.internal` (alias host bawaan k3d; `host.docker.internal` hanya Docker Desktop — koreksi 2026-11-23: baseline manifest kembali ke `host.k3d.internal` setelah `ENOTFOUND` pada k3d Linux), `node:22-alpine` non-root `UID 10001` (`drop ALL`), `HPA 2→3→2` (teruji 19.865 request, 0 gagal), rolling update (`777` request, `0` gagal, p95 `26,73 ms`, rollout `22,53 detik`), controlled pod deletion (`7,1 detik` self-healing, SHA-256 PVC identik), serta isolated DB restore (`0,78 detik` untuk `journalfit` 6 tabel + `101` tabel `keycloak`).
- **Batas Klaim Jujur:** Storage PVC `ReadWriteOnce` single-node bukan multi-AZ HA; baseline resource lab bukan optimasi produksi penuh; `.env`, kredensial nyata, dan secret tidak pernah disimpan di Git.

---

## 3. Panduan Step-by-Step Menjalankan Demo (Public Quickstart)

Jalankan seluruh perintah berikut dari root repositori (`capstone_cloud_computing/`) menggunakan **Git Bash** (Windows) atau **Bash** (Linux/macOS).

### Prasyarat
1. **Docker Desktop** menyala (`docker info` berhasil).
2. **Port lokal tersedia:** `8000` (API), `8081` (Keycloak), `8088` (k3d Ingress), `8082` (Argo CD), `9090` (Prometheus), `3000` (Grafana).
3. Tool tersedia: `git`, `node` (v22+), `docker`, `curl`, `jq`, `kubectl`, `k3d`, dan `bash`.

### Step 1 — Cek Environment & Nyalakan Layanan Dasar
```bash
cp -n .env.example .env
bash automation/scripts/doctor.sh
docker compose --profile ci-cd --profile observability up -d
```

### Step 2 — Uji Aplikasi, Swagger UI & Keycloak JWT (`03` & `06`)
1. Buka **Swagger UI** di `http://localhost:8000/docs` (atau via K8s Ingress: `http://journalfit.localhost:8088/docs`).
2. Buka **Keycloak** di `http://localhost:8081` (atau `http://keycloak.localhost:8088`) — realm `journalfit` sudah terimpor otomatis.
3. Verifikasi negative authorization & isolasi lintas-tenant (`401`, `403`, `404`, `200`):
```bash
bash automation/scripts/tests/test-milestone-06-security.sh
```

### Step 3 — Verifikasi Kluster Kubernetes, Ingress & HPA (`04` & `09`)
```bash
# Cek node, pod, service, ingress, PVC, dan HPA
kubectl --context k3d-capstone get nodes
kubectl --context k3d-capstone -n default get deploy,pods,svc,ingress,pvc,hpa

# Cek health endpoint melalui Traefik Ingress (:8088)
curl -i -H "Host: journalfit.localhost" http://localhost:8088/health/live
curl -i -H "Host: journalfit.localhost" http://localhost:8088/health/ready

# Opsional: uji beban HPA 10.000 request (scale-up 2 -> 3 pod)
bash automation/scripts/tests/test-milestone-04-platform-k8s.sh --with-load-test
```

### Step 4 — Demo GitOps Argo CD: Drift, Sync & Rollback (`05`)
```bash
# 1. Jalankan port-forward Argo CD UI di terminal terpisah, lalu buka https://localhost:8082
kubectl --context k3d-capstone port-forward svc/argocd-server -n argocd 8082:443

# 2. Ambil password admin awal (jangan tampilkan saat rekam layar)
kubectl --context k3d-capstone -n argocd get secret argocd-initial-admin-secret \
  -o jsonpath="{.data.password}" | base64 -d && echo

# 3. Uji drift detection & self-heal otomatis (atau jalankan simulasi rollback)
bash automation/scripts/tests/test-milestone-05-cicd-gitops.sh --with-drift-test
bash automation/scripts/simulate-rollback.sh
```

### Step 5 — Observability, Backup/Restore & Verifikasi ADR (`07`, `08`, `10`)
- **Prometheus:** `http://localhost:9090/targets` (pastikan target `UP`).
- **Grafana:** `http://localhost:3000` (dashboard SLO JournalFit siap pakai).
- **Backup & Restore PostgreSQL (terisolasi):**
```bash
bash automation/scripts/tests/test-milestone-08-reliability.sh
```
- **Verifikasi ADR-001 s.d. ADR-009:**
```bash
bash automation/scripts/tests/test-milestone-10-adr.sh
```

### Step 6 — Automation Penuh Sekaligus (Full E2E + Semua Milestone `01`–`11`)
```bash
# Jalankan seluruh tahap Live E2E (M0–M7 + Trivy image scan)
bash automation/scripts/e2e-milestone-test.sh --with-trivy

# Jalankan seluruh suite pengujian modular per milestone (01–11)
bash automation/scripts/tests/run-milestone-tests.sh all
```

**Opsi Flag `e2e-milestone-test.sh`:**
- `--with-trivy` : aktifkan pemindaian kerentanan image (`HIGH,CRITICAL`).
- `--skip-k8s` : lewati sinkronisasi & verifikasi live kluster `k3d`.
- `--skip-argocd` : lewati instalasi/cek Argo CD.
- `--skip-observability` : lewati aktivasi Prometheus & Grafana.
- `--keep-backup` : simpan berkas `.sql` hasil uji backup.
- `--cleanup` : matikan stack Docker Compose otomatis setelah selesai.

---

## 4. Cara Pakai Masing-Masing per Evidence (`01` s.d. `11`)

Jalankan dari root repo `capstone_cloud_computing`:

| Evidence | Perintah Verifikasi / Pengujian Live per Modul | Hasil yang Diharapkan |
| :--- | :--- | :--- |
| **`01-business`** | `bash automation/scripts/tests/test-milestone-01-business.sh` | **6/6 PASS** (9-field README, `01_evidence.jpg`, ArchiMate Motivation/Strategy/Business, jujur Roadmap v2). |
| **`02-architecture`** | `bash automation/scripts/tests/test-milestone-02-architecture.sh` | **6/6 PASS** (`journalfit-architecture.archimate` 4 views valid XML + 4 PNG capture murni Archi + `02_evidence.jpg`). |
| **`03-application-data`** | `bash automation/scripts/tests/test-milestone-03-application-data.sh` | Live `npm test` (**63/64 PASS**), live `/health/ready`, & live `psql \dt` 6 tabel inti PostgreSQL. |
| **`04-platform-kubernetes`** | `bash automation/scripts/tests/test-milestone-04-platform-k8s.sh` | Live `kubectl kustomize`, `kubectl get deploy,pods,svc,ingress,pvc,hpa`, & live Traefik Ingress `:8088` HTTP 200. |
| **`05-ci-cd-gitops`** | `bash automation/scripts/tests/test-milestone-05-cicd-gitops.sh` | Cek immutable SHA-7 (`0c2cf92`), live registry `:5001`, live status Argo CD, & workflow CI Trivy. |
| **`06-security`** | `bash automation/scripts/tests/test-milestone-06-security.sh --with-trivy` | Live Keycloak JWT, `401` tanpa/bad token, `404` lintas-tenant (`author.b -> ms-001`), `403` RBAC, `X-Tenant-ID` diabaikan, & live Trivy scan. |
| **`07-observability-slo`** | `bash automation/scripts/tests/test-milestone-07-observability.sh` | Live scrape `/metrics`, 10-req SLO latency probe, live Prometheus `:9090` & Grafana `:3000`. |
| **`08-reliability-recovery`** | `bash automation/scripts/tests/test-milestone-08-reliability.sh` | Live `pg_dump` backup & isolated DB restore drill + K8s pod readiness + bukti `7,1s` / `0,78s` / `0` fail. |
| **`09-capacity-finops`** | `bash automation/scripts/tests/test-milestone-09-capacity-finops.sh` | Live `docker stats` & `kubectl top pods`, cek resource requests/limits di manifest `deployment/`. |
| **`10-decisions-adr`** | `bash automation/scripts/tests/test-milestone-10-adr.sh` | **11/11 PASS** (`9/9 ADR` conformance terhadap kode/manifest/CI + 9-field README + `10_evidence.jpg`). |
| **`11-demo-defense`** | `bash automation/scripts/tests/test-milestone-11-demo.sh` | Live `doctor.sh`, ping semua endpoint demo, 12 Q&A §13.1, & bukti `e2e-live-run.txt` / `11_evidence.jpg`. |

---

## 5. Bank Pertanyaan Technical Defense (Guideline 2 Section 13.1)

| Pertanyaan Penguji | Jawaban Teknis Tim 7 (Sinkron `7e8607b`) | Penjawab Utama |
| :--- | :--- | :--- |
| **1. Why is this workload cloud-suitable rather than simply hosted?** | Multi-tenancy antar jurnal (`tenant_id`), elastisitas trafik lonjakan *deadline* via HPA (2–3 pod) + antrean asinkron `pg-boss`, & portabilitas OCI/Kustomize ke CloudStack/Public Cloud. | Tim 7 |
| **2. Control plane vs data plane?** | Control plane: GitHub Actions CI, OCI Registry (`:5001` / `registry:5000`), Argo CD Controller, & k3s master. Data plane: Traefik Ingress (`:8088`), Keycloak OIDC pod, Backend Express pods, `worker-format`, PVC, & PostgreSQL. | Tim 7 |
| **3. What happens if one application pod is deleted?** | Traffic segera diarahkan ke pod kedua via Service/Readiness Probe, ReplicaSet menumbuhkan pod baru dalam **7,1 detik** (`08_evidence`, 0 request gagal), dan file `.docx` tetap aman di PVC bersama (SHA-256 identik). | Tim 7 |
| **4. What does your readiness probe protect against?** | Mencegah Traefik/Service mengirim request ke pod saat startup atau ketika koneksi ke PostgreSQL/queue terputus (`/health/ready` mengembalikan 503). | Tim 7 |
| **5. Where is configuration stored and why?** | Non-secret di `ConfigMap` (`PORT`, `DB_HOST`, `AUTH_MODE`, `KEYCLOAK_ISSUER`, `KEYCLOAK_JWKS_URI`); kredensial sensitif di `Kubernetes Secret` (`journalfit-backend-secret`, `keycloak-db-secret`, `keycloak-admin-secret`), terpisah dari Git. | Tim 7 |
| **6. Which secret would be most damaging if leaked?** | `DB_PASSWORD` / `KC_DB_PASSWORD` (kredensial PostgreSQL) & `KC_BOOTSTRAP_ADMIN_PASSWORD` (admin Keycloak), karena membuka akses penuh lintas-tenant di database atau kemampuan menerbitkan/memanipulasi identitas & role user. | Tim 7 |
| **7. How do you prove tenant or role isolation?** | Melalui negative tests JWT Keycloak aktual: tanpa/bad token -> `401`, `author.b` (`tenant-b`) akses `ms-001` (`tenant-a`) -> `404 NOT_FOUND` (anti-enumerasi), `editor.a` memanggil endpoint upload (`author`-only) -> `403 FORBIDDEN`, dan header palsu `X-Tenant-ID` diabaikan total. | Tim 7 |
| **8. What does your scan prove and what does it not prove?** | Trivy membuktikan tidak ada CVE `HIGH/CRITICAL` OS/npm terdeteksi di image build; namun **tidak** menjamin bebas bug logika bisnis, salah konfigurasi runtime/Keycloak, atau zero-day yang belum masuk database CVE. | Tim 7 |
| **9. What is your most useful service signal and why?** | Gabungan HTTP Error Rate `5xx` & Latensi `p95` (`/metrics` API `:8000` & Worker `:9101`), karena lonjakan error/latensi langsung menandakan masalah koneksi DB, kegagalan JWKS, atau kejenuhan CPU sebelum pod crash. | Tim 7 |
| **10. Recovery target and was it actually tested?** | Target RTO `< 5 menit`. Sudah diuji nyata (`08_evidence`): restore `pg_dump` ke DB validasi terisolasi (`journalfit_restore_test`) selesai dalam **0,78 detik** (6 tabel identik) + DB `keycloak` (**101 tabel** identik). | Tim 7 |
| **11. Which resource is currently over- or under-provisioned?** | CPU backend saat idle (~1% dari target 70% HPA) punya *headroom* longgar untuk lonjakan parsing `.docx`, sedangkan pod Keycloak (`~596 MiB` saat cold start 72s dari limit `1Gi`) merupakan konsumen memori terbesar yang perlu sizing khusus saat migrasi cloud. | Tim 7 |
| **12. What changes when moving from k3d to real IaaS/private cloud?** | Ganti PostgreSQL host alias (`host.k3d.internal`) ke Managed DB, ganti PVC `local-path` RWO ke Object Storage S3/MinIO atau RWX storage multi-AZ, aktifkan HTTPS/TLS pada Ingress, ganti Keycloak Direct Access Grant menjadi Authorization Code + PKCE, dan gunakan container registry privat terautentikasi. | Tim 7 |
