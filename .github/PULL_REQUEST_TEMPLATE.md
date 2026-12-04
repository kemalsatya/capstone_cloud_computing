## Summary

- **Goal / Problem:** <!-- Jelaskan singkat masalah atau fitur yang diselesaikan -->
- **Related Milestone / Evidence:** <!-- Misal: Evidence 04 (Platform K8s), Evidence 05 (CI/CD & GitOps), Evidence 08 (Reliability) -->
- **Related ADR:** <!-- Misal: ADR-003, ADR-004, atau N/A -->

---

## Changes Included

- [ ] Application (`source/`)
- [ ] Kubernetes / GitOps (`deployment/`, `automation/argocd/`)
- [ ] Automation & Tests (`automation/scripts/`)
- [ ] Documentation / Demo (`docs/`, `demo/`, `evidence/`)

**Ringkasan perubahan:**
- <!-- Perubahan 1 -->
- <!-- Perubahan 2 -->

---

## Verification & Test Results

- [ ] `cd source && node --test` lulus (`0` fail)
- [ ] `kubectl kustomize deployment/` render bersih tanpa error
- [ ] `bash automation/scripts/e2e-milestone-test.sh` (atau script milestone terkait `test-milestone-*.sh`) dijalankan & diverifikasi
- [ ] Perubahan UI/API/K8s diuji live (cantumkan ringkasan hasil / HTTP status / screenshot jika relevan)

```text
# Tempel ringkasan output test di sini (PASS / FAIL / SKIP)
```

---

## Security & GitOps Checklist

- [ ] Tidak ada file `.env`, password, API key, atau secret nyata yang ikut ter-commit (`git ls-files .env source/.env` kosong)
- [ ] Jika mengubah image/deployment: tag image memakai `SHA-7` immutable di `deployment/kustomization.yaml` (bukan `:latest`)
- [ ] Container berjalan sebagai non-root (`USER node` / `UID 10001`) dan tidak menambah privilege baru
- [ ] Manifest tetap sinkron dengan Argo CD (`selfHeal: true`, `ignoreDifferences: /spec/replicas`)

---

## Rollback Plan & Notes

- **Rollback:** `git revert <commit>` atau `kubectl -n default rollout undo deployment/journalfit-backend`
- **Residual Risks / Limitations:** <!-- Catat jika ada keterbatasan lab atau prasyarat manual -->
