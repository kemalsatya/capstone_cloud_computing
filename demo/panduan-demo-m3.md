# Panduan Demo dan Screenshot M3

Jalankan dari root repository dengan Docker Desktop dan cluster capstone aktif.
Semua perintah berikut read-only. Tidak perlu menghapus pod atau menjalankan load
test lagi saat mengambil screenshot. Periksa hasil sebenarnya sebelum memberi caption.

## Workload dan jalur layanan

```powershell
Get-Date -Format 'yyyy-MM-dd HH:mm:ss zzz'
kubectl --context k3d-capstone get nodes
kubectl --context k3d-capstone -n default get deployment,pods,service,ingress,pvc,hpa
```

Simpan screenshot yang terbaca sebagai 04_01_cluster-workload.jpg. Node harus Ready,
pod aplikasi Ready, dan PVC Bound. Running saja tidak berarti siap menerima trafik.

## Health melalui Ingress

```powershell
$headers = @{ Host = 'journalfit.localhost' }
foreach ($path in '/health/live', '/health/ready') {
    $r = Invoke-WebRequest -UseBasicParsing -Uri "http://127.0.0.1:8088$path" -Headers $headers
    "$path | HTTP $($r.StatusCode) | $($r.Content)"
}
```

Simpan sebagai 04_02_health.jpg. Endpoint ready memeriksa koneksi PostgreSQL; bukan
seluruh proses bisnis. Jika 503, baca pesan dan simpan kondisi gagal sebagai troubleshooting.

## Identitas dan resource

```powershell
$pod = kubectl --context k3d-capstone -n default get pods -l app=journalfit -o name | Select-Object -First 1
kubectl --context k3d-capstone -n default exec $pod -- id
$d = kubectl --context k3d-capstone -n default get deployment journalfit-backend -o json | ConvertFrom-Json
$c = $d.spec.template.spec.containers[0]
$c.resources | ConvertTo-Json -Depth 3
$c.livenessProbe.httpGet
$c.readinessProbe.httpGet
```

Simpan sebagai 04_03_nonroot-resources-probes.jpg, atau beberapa gambar jika satu
gambar terlalu padat. Jangan menampilkan isi Secret/.env atau token. UID pod10001
berasal dari manifest; Dockerfile source baru default-nya USER node/UID 1000.

## Bukti tersimpan

```powershell
$r = Get-Content evidence/platform/rolling-update-result.json -Raw | ConvertFrom-Json
$r | Select-Object timestamp, requests, failed_requests, traffic_seconds
$r.rollout | Select-Object exit_code, seconds
$h = Get-Content evidence/platform/hpa-result.json -Raw | ConvertFrom-Json
$h | Select-Object timestamp, observed_scale_up, observed_scale_down
```

Sebutkan bahwa ini rekaman pengujian, bukan pengulangan live. Bukti raw request ada
pada CSV dan timeline HPA. Untuk pemulihan DNS terbaru gunakan
evidence/platform/readiness-dns-recovery-20261110.txt; stage-e-final-state.txt
merekam kondisi sebelum masalah DNS setelah restart ditemukan.

## Opsi Automation (Script `.sh` di Git Bash)

Jika ingin verifikasi, sinkronisasi cluster, atau build/push image secara otomatis tanpa mengetik perintah satu per satu, jalankan dari root repo melalui **Git Bash**:

```bash
# 1. Cek prasyarat tools & port
bash automation/scripts/doctor.sh

# 2. Pastikan cluster k3d-capstone, label storage, dan alias host.k3d.internal siap
bash automation/scripts/create-cluster.sh
bash automation/scripts/fix-k3d-host-alias.sh

# 3. Build & push image immutable (SHA-7) ke registry lokal :5001, lalu sync tag di Kustomize
mkdir -p /tmp/regcfg && printf '{}\n' > /tmp/regcfg/config.json
DOCKER_CONFIG=/tmp/regcfg bash automation/scripts/build-and-tag.sh --push
rm -rf /tmp/regcfg
bash automation/scripts/prepare-image-update.sh "$(git rev-parse --short=7 HEAD)"

# 4. Siapkan DB & Secret Keycloak lalu apply manifest K8s
bash automation/scripts/setup-keycloak.sh
kubectl --context k3d-capstone apply -k deployment/

# 5. Verifikasi platform & Kubernetes M3 (tambahkan --with-load-test untuk uji HPA 10.000 req)
bash automation/scripts/tests/test-milestone-04-platform-k8s.sh
bash automation/scripts/tests/test-milestone-04-platform-k8s.sh --with-load-test

# Atau jalankan sinkronisasi + verifikasi full end-to-end sekaligus (otomatis build, push, secret, k3d, Argo CD, Trivy):
bash automation/scripts/e2e-milestone-test.sh --update-k8s-tag --with-trivy
```

## Paket 04-platform-kubernetes

Jika dosen hanya menerima 04_evidence.jpg, pilih panel workload, health dan
probes/resource yang tetap terbaca. Gabungkan hanya screenshot asli, bukan teks
keberhasilan buatan. Gunakan Save as JPEG; mengganti ekstensi PNG tidak mengubah format.
README pengumpulan menjelaskan scope, pemilik, timestamp, source/version, metode,
observasi, interpretasi dan keterbatasan. File foto pengumpulan tidak dibuat oleh
panduan ini dan belum dianggap sudah diserahkan.
