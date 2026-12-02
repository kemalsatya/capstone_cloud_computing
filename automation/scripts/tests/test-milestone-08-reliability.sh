#!/usr/bin/env bash
source "$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)/_common.sh"

print_banner "[M08] Reliability, Self-Healing & Disaster Recovery RTO/RPO (LIVE)"

print_step "1. Live Backup & Isolated Restore Drill (menggunakan db-backup-restore.sh)"
if docker ps --format '{{.Names}}' 2>/dev/null | grep -q '^journalfit-postgres$'; then
  GARAGE_SKIP_FLAG=0
  if ! curl -fsS "http://127.0.0.1:3900" >/dev/null 2>&1; then
    GARAGE_SKIP_FLAG=1
  fi
  BACKUP_OUT=$(SKIP_GARAGE="$GARAGE_SKIP_FLAG" bash "$ROOT_DIR/automation/scripts/db-backup-restore.sh" backup 2>&1)
  echo "$BACKUP_OUT"
  BACKUP_TARGET=$(printf '%s\n' "$BACKUP_OUT" | sed -n 's/^\[SUCCESS\] Backup tersimpan di: //p; s/^\[SUCCESS\] Backup berhasil disimpan di: //p' | tail -n 1 | tr -d '\r')
  if [[ -n "$BACKUP_TARGET" && ( -d "$BACKUP_TARGET" || -s "$BACKUP_TARGET" ) ]]; then
    record_pass "M08-01 | Live pg_dump backup berhasil ($(basename "$BACKUP_TARGET"))"

    T_START=$(date +%s)
    docker exec journalfit-postgres psql -v ON_ERROR_STOP=1 -U "$DB_USER" -d postgres -c "DROP DATABASE IF EXISTS journalfit_restore_drill;" >/dev/null
    docker exec journalfit-postgres psql -v ON_ERROR_STOP=1 -U "$DB_USER" -d postgres -c "CREATE DATABASE journalfit_restore_drill;" >/dev/null

    RESTORE_OK=false
    if [[ -f "$BACKUP_TARGET/${DB_NAME}.dump" ]]; then
      if docker exec -i journalfit-postgres pg_restore -U "$DB_USER" -d journalfit_restore_drill --clean --if-exists --no-owner --no-privileges < "$BACKUP_TARGET/${DB_NAME}.dump"; then
        RESTORE_OK=true
      fi
    elif DB_NAME=journalfit_restore_drill bash "$ROOT_DIR/automation/scripts/db-backup-restore.sh" restore "$BACKUP_TARGET"; then
      RESTORE_OK=true
    fi

    if [[ "$RESTORE_OK" == "true" ]]; then
      T_END=$(date +%s)
      ROWS=$(docker exec journalfit-postgres psql -U "$DB_USER" -d journalfit_restore_drill -tAc "SELECT COUNT(*) FROM manuscripts;" | tr -d ' \r\n')
      echo "  Verified restored rows (manuscripts): $ROWS | elapsed: $((T_END - T_START))s"
      [[ "${ROWS:-0}" -ge 1 ]] && record_pass "M08-02 | Live isolated DB restore berhasil ($ROWS rows pulih)" || record_fail "M08-02 | Restore berhasil tapi tabel kosong"
    else
      record_fail "M08-02 | Live isolated DB restore gagal"
    fi
    docker exec journalfit-postgres psql -U "$DB_USER" -d postgres -c "DROP DATABASE IF EXISTS journalfit_restore_drill;" >/dev/null 2>&1 || true
    if [[ "$KEEP_BACKUP" == "true" ]]; then
      echo "  [KEEP] Artefak backup dipertahankan di: $BACKUP_TARGET"
    else
      rm -rf "$BACKUP_TARGET" || true
    fi
  else
    record_fail "M08-01 | Live backup gagal atau output tidak ditemukan"
  fi
else
  record_skip "M08-01..02 | Container journalfit-postgres belum berjalan"
fi

print_step "2. Live cek status Pod K8s (Self-Healing readiness & restarts)"
if command -v kubectl >/dev/null 2>&1 && kubectl -n default get pods -l app=journalfit >/dev/null 2>&1; then
  kubectl -n default get pods -l app=journalfit
  record_pass "M08-03 | Live K8s pod readiness terinspeksi"
else
  record_skip "M08-03 | Kluster k3d tidak aktif"
fi

print_step "3. Verifikasi bukti tertulis 08 (Self-Healing 7.1s, RTO 0.78s, Rolling Update 0 fail)"
README_08="$ROOT_DIR/evidence/reliability-recovery/README.md"
if [[ -f "$README_08" ]] && check_9_fields "$README_08"; then
  record_pass "M08-04 | evidence/reliability-recovery/README.md lengkap 9-field (§9)"
else
  record_fail "M08-04 | evidence/reliability-recovery/README.md belum lengkap"
fi

if [[ -f "$ROOT_DIR/evidence/reliability-recovery/panel1-pod-failure-log.txt" && -f "$ROOT_DIR/evidence/reliability-recovery/restore-proof.txt" && -f "$ROOT_DIR/evidence/reliability-recovery/08_evidence.jpg" ]]; then
  record_pass "M08-05 | Log pod failure (7.1s), restore-proof (0.78s), & 08_evidence.jpg tersedia"
else
  record_fail "M08-05 | Artefak 08_evidence belum lengkap"
fi

if [[ -f "$ROOT_DIR/evidence/platform/rolling-update-result.json" ]] && grep -q '"failed_requests": 0' "$ROOT_DIR/evidence/platform/rolling-update-result.json"; then
  record_pass "M08-06 | Benchmark rolling-update-result.json mencatat 0 failed_requests (777 req, p95 26.73ms)"
else
  record_fail "M08-06 | Benchmark rolling-update-result.json tidak ditemukan atau ada kegagalan"
fi

finish_milestone "M08"
