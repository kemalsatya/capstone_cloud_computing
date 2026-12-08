# Modul 09 — tabel kalkulasi turunan

Dihasilkan dari capture.json dan finops-assumptions.json; bukan pengukuran tambahan.

## Pemakaian terukur (5 sampel)

| Kelompok | CPU min–max (m) | RAM min–max (MiB) |
|---|---:|---:|
| argocd | 17–39 | 254–256 |
| backend | 10–56 | 100–104 |
| garage | 1–7 | 7–12 |
| keycloak | 3–75 | 525–525 |
| kube-system | 11–20 | 78–81 |
| worker-format | 4–39 | 37–42 |
| worker-scope | 5–8 | 36–37 |

## Resource worksheet (CONFIGURED)

| Workload | Replicas | CPU request/limit per pod (m) | RAM request/limit per pod (MiB) |
|---|---:|---:|---:|
| journalfit-backend | 2 | 100 / 250 | 128 / 256 |
| journalfit-worker-format | 1 | 100 / 250 | 128 / 256 |
| journalfit-worker-scope | 1 | 50 / 200 | 128 / 256 |
| keycloak | 1 | 250 / 1000 | 512 / 1024 |
| garage | 1 | 100 / 500 | 128 / 512 |

## Skenario aplikasi (CONFIGURED)

Scope: journalfit-backend, journalfit-worker-format, journalfit-worker-scope, keycloak, garage

Hanya backend rollout; surge worker perlu budget terpisah. DB, monitoring dan control plane tidak masuk limit aplikasi; tetap masuk pengukuran host.

| Skenario | Backend | CPU request/limit (m) | RAM request/limit (MiB) |
|---|---:|---:|---:|
| baseline | 2 | 700 / 2450 | 1152 / 2560 |
| hpa_max | 3 | 800 / 2700 | 1280 / 2816 |
| hpa_max_rolling_surge | 4 | 900 / 2950 | 1408 / 3072 |

## Reservasi node (semua namespace; bukan pemakaian)

| Node | Request CPU (m) | Request RAM (MiB) | Allocatable CPU (m) | Allocatable RAM (MiB) | Container tanpa request CPU/RAM |
|---|---:|---:|---:|---:|---:|
| k3d-capstone-agent-0 | 850 | 1222 | 12000 | 7561.2 | 5 / 5 |
| k3d-capstone-server-0 | 300 | 454 | 12000 | 7561.2 | 8 / 8 |

## Unit-cost (assumed; USD)

| Selesai/bulan | Infrastruktur/cek | Infrastruktur/1.000 | LLM abstract/bulan | Total v2/bulan | Upload + backup (GiB) |
|---:|---:|---:|---:|---:|---:|
| 10000 | 0.014180 | 14.180 | 2.10 | 143.90 | 19.77 |
| 50000 | 0.002836 | 2.836 | 10.50 | 152.30 | 58.83 |
| 100000 | 0.001418 | 1.418 | 21.00 | 162.80 | 107.66 |
