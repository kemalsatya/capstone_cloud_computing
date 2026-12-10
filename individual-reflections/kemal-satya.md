# Refleksi Individu - Kemal Satya Wibowo

**Tim/proyek:** Tim 7 / Journalfit

**Tanggal:** 2026-12-10

**Tanggung jawab**:  03 (Application & Data), 06 (Security)

**Branch kerja:** `feat/app-minimal-mvp`, `feat/app-to-keycloak`, `feat/update-manuscripts-scope-ai`

## 1. Kontribusi

### Milestone 03 - Application & Data

* **Persiapan container:** Inisiasi`docker-compose.yaml` berisi service-service yang dibutuhkan untuk workflow repo sekaligus milik aplikasi yang dibangun itu sendiri.
* **Modular monolith:** Pemisahan modul/domain terpisah (`auth`, `manuscripts`, `tenant`, `rules`, `parser`, `ai`, `storage`, `queue`, `health`, `suggester`, `workers`) dan `index.js` pada tiap modul sebagai entrypoint. Proses bisnis dan akses data ke database dipisah menjadi layer-layer (`controllers → services → repositories`). Namun, saat ini aplikasi belum mengadopsi modularity yang lebih jauh, seperti penggunaan import lewat contract/interface.
* **S3-compatible object storage:** Menginstrumentasikan aplikasi dengan object storage Garage sebagai alternatif Minio untuk menyimpan dokumen dalam alur aplikasi.
* Isolasi Tenant: Didefinisikan 6 entitas relasional (`tenants`, `users`, `format_rule_templates`, `manuscripts`, `check_results`, dan `findings`).
* **AI abstract checker:** Dibuat service `worker-format` yang memanfaatkan AI (default: groq) untuk mengecek kata kunci dan abstract dari draft manuscript milih author agar sesuai dengan fokus tenant atau jurnal.
* **API Documentation**: Menyediakan `source/src/docs/openapi.yaml`sebagai dokumentasi API yang digunakan dalam aplikasi. Dilengkapi dengan mekanisme *toggle access* sebagai opsi langkah pengamanan, berupa variable `ENABLE_DOCS` yang secara default memiliki value bool `false`.

### Milestone 06 - Security

* **Keycloak as SSO:** Integrasi Keycloak dengan aplikasi sebagai tools autentikasi terpusat dengan kontrol akses per role dan group/tenant, dijelaskan dalam `deployment/keycloak/realm-journalfit.json`. Percobaan akses ilegal dengan Header spoof   `X-Tenant-ID`diabaikan dan identifikasi user dilakukan dengan mengecek JWT yang disertakan.
* **App run as non-root:** Pendefinisian Image Journalfit dalam `Dockerfile` diset default sebagai user non-root sebagai langkah pencegahan aksi pembobolan sehingga tidak langsung mendapat akses root di container.
* **Secret outside Git:** Digunakan  `.gitignore` untuk menjaga secrets, file, dan kredensial yang ingin dijaga dari potensi kerentanan lebih jauh.

## 2. Pembelajaran teknis yang didukung pekerjaan

### Milestone 03 - Application & Data

* **Akses API Documentation tidak selalu diperlihatkan:** Dokumentasi API rupanya tidak selalu dibuka untuk alasan keamanan. langkah tersebut dilakukan untuk mengurangi permukaan serangan serta melindungi logika bisnis internal dan data sensitif.
* Akses aplikasi dalam container biasa dan kubernetes memiliki perilaku yang berbeda, mulai dari port, konfigurasi serta bagaimana data datang menuju aplikasi.
* Tools alternative seperti Garage dapat menjadi pilihan dengan mengukur kebutuhan aplikasi sehingga dapat mengurasi pengunaan sumber daya untuk menggunakan tools yang lebih terkenal tetapi tidak memanfaatkan fitur-fitur yang ada secara penuh.

### Milestone 06 - Security

* **Manajemen Users:** Integrasi sso keycloak tidak memisahkan manajemen users. Table users tetap ada di database utama (aplikasi) dan hanya perlu menambahkan kolom-kolom pendukung untuk integrasi dengan keycloak, seperti kolom `keycloak_sub`.
* **Pengamanan autentikasi:** Pengamanan request dari potensi kerentanan seperti dengan header spoof bisa diselesaikan dengan menggunakan JWT sebagai satu-satunya sumber terpercaya untuk mengidentifikasi user.
* **Pemilihan http error code:** Menggunakan http error code 404 alih-alih 403 untuk aksi akses data yang tidak sah. Pemilihan http error code tersebut lebih aman sebab lebih eksplisit menjelaskan bahwa tidak ada data atau sumber untuk user tersebut. Dengan code 403, penyerang dapat memahami bahwa user yang diserang memiliki sumber data yang tersimpan di database.

## 3. Keputusan / trade-off desain

### Milestone 03 - Application & Data

JournalFit dibangun sebagai **modular monolith** di atas Node.js/Express daripada microservices secara penuh atau serverless. Pilihan ini paling masuk akal untuk tim berempat dengan kapasitas memori laptop sekitar 7,4 GiB: satu image, satu Dockerfile, dan satu `npm test` membuat pipeline CI/CD sederhana, sementara pemisahan logis per modul (`auth`, `manuscripts`, `tenant`, `rules`, `parser`, `ai`, `storage`, `queue`, `health`, `suggester`, `workers`) tetap menjaga batas domain yang jelas. Konsekuensinya, HPA menskalakan seluruh modul sekaligus, bukan parser DOCX secara independen. 

Untuk isolasi tenant, dipilih **shared database, shared schema, logical isolation** dengan foreign key `tenant_id` pada setiap entitas inti. Dibandingkan database-per-tenant atau Row-Level Security, pendekatan ini paling hemat memori dan mudah diuji lewat negative isolation test, tetapi keamanannya sangat bergantung pada disiplin penulisan `WHERE tenant_id = ...` di repository. Karena itu PostgreSQL RLS ditandai sebagai langkah penguatan berikutnya.

Minio juga diganti dengan **Garage** sebagai object storage S3-compatible, dan pemanggilan LLM eksternal ditahan dengan **deterministic rule engine** terlebih dahulu (parser `mammoth` + aturan kata/abstrak/kata kunci). Kedua keputusan ini muncul dari pertimbangan yang sama: memakai alat yang sesuai kebutuhan, bukan yang paling populer. Garage lebih ringan untuk lab lokal, dan pemeriksaan deterministik membuat biaya AI pada tahap awal menjadi nol sebelum AI dipanggil hanya untuk abstrak guna menekan token.

### Milestone 06 - Security

Autentikasi header `X-Tenant-ID` dan mock token diganti dengan **Keycloak OIDC/JWKS** sebagai satu-satunya sumber identitas. Header manual tidak bisa diverifikasi secara kriptografis dan mudah dipalsukan, sedangkan SaaS IdP berbayar (Auth0/Cognito) membutuhkan akses internet keluar yang tidak cocok untuk lab lokal k3d. Konsekuensinya, pod Keycloak memakan memori tambahan (utilisasi terukur sekitar 596 MiB) dan cold-start sekitar 72 detik, sehingga untuk sementara dijalankan sebagai satu replika dengan mode `Recreate`.

Untuk respons akses lintas-tenant, dipilih **404 alih-alih 403**. Meski 403 lebih umum, 404 lebih aman karena tidak membocorkan fakta bahwa sebuah ID naskah benar-benar ada di database (mencegah resource enumeration). Trade-off-nya, debugging menjadi sedikit lebih sulit karena 404 juga dipakai untuk resource yang memang tidak ada.

Secret juga dipisahkan dari Git dan ConfigMap (hanya `.env.example` yang dilacak, secret disuntikkan lewat `secretKeyRef`), dan **Trivy** dijadikan report-only dulu (`exit-code: 0`). External Secrets/Vault terasa berlebihan untuk lab lokal, dan memblokir pipeline dengan temuan yang seluruhnya berasal dari npm CLI bawaan image akan menghentikan build tanpa alasan yang tepat. Akibatnya, secret k8s masih dibuat imperatif dan gate Trivy baru benar-benar memblokir setelah npm/npx dihapus dari runtime image.

## 4. Rencana perbaikan

### Milestone 03 - Application & Data

* Memperdalam modularitas dengan memperkenalkan contract/interface antar-modul agar dependensi tidak lagi menunjuk langsung ke implementasi repository.
* PostgreSQL RLS diaktifkan untuk memperkuat isolasi tenant di level database, bukan hanya di layer service/repository.
* Worker parser dipisahkan menjadi komponen yang dapat diskalakan independen dari API.
* Alur object storage end-to-end (upload, report, dan restore) dituntaskan.
* pemeriksaan AI abstract-only dibandingkan dengan full-text secara terukur untuk memastikan penghematan token tidak menurunkan kualitas pemeriksaan.

### Milestone 06 - Security

* Menghapus npm/npx dari runtime image melalui multi-stage build, lalu Trivy diaktifkan sebagai blocking gate (`exit-code: 1`).
* Pembuatan Secret dimigrasikan ke External Secrets Operator atau Vault, dan rightsizing Keycloak diuji dengan login burst dan cold start sebelum menambah replika.
*  `sslmode=require`/TLS akan ditambahkan saat database berpindah ke managed PostgreSQL, serta catatan batas Trivy ditutup agar klaim "memblokir" benar-benar terbukti di pipeline.

## 5. Log kontribusi ringkas

| Waktu / tahap  | Aktivitas terverifikasi                                                                                 | Bukti                                                                                                                                            |
| -------------- | ------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------ |
| 2026-11-08–09 | Inisiasi repository, baseline folder, konfigurasi environment dan koneksi database                      | Commit `3e3431a`, `193436f`, `68c0905`, `cb2e767`                                                                                        |
| 2026-11-09     | Implementasi modular monolith, endpoint inti, dan template pull request                                 | Commit `d8c6ea6`, `e5bd970` dan merge `747c958`                                                                                            |
| 2026-11-10     | Dockerfile awal dan `.dockerignore` dengan runtime non-root                                           | Commit `3ffb92f`                                                                                                                               |
| 2026-11-17     | Skema v2, seeding, docker-compose standalone, dan skrip cluster/automation                              | Commit `20888a4`, `8d94b97`                                                                                                                  |
| 2026-11-20     | Integrasi Keycloak sebagai SSO dan deployment Keycloak                                                  | Commit `5f88737`, `5e8e5cb` dan merge `66fdad1`, `2dc3593`                                                                               |
| 2026-11-23     | Evidence keamanan: JWT auth, isolasi tenant, header spoof, secret hardening, Trivy scan                 | Commit `bdaca4d`, `158277e`, `6fa1bcc`, `fbc98bd`, `071f11a` serta `evidence/security/*`                                             |
| 2026-11-24     | Perbaikan alias host database di k3d                                                                    | Commit `dc9bd20`                                                                                                                               |
| 2026-11-28     | Scope AI, tenant admin, listing manuscript, Garage S3, backup/restore, metrik queue, suite NT-01..NT-10 | Commit `da53d45`, `a5528dd`, `a652bbc`, `b075a5e`, `48b67ee`, `aa786cc`, `93a8183`, `40e0900`, `6c55c47` dan merge `f2f81bf` |
