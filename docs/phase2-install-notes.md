# Phase 2 — cluster install notes

Installed 2026-12-07. k3s server and agents are installed via the Ansible
roles in `ansible/roles` (pinned k3s v1.31.2+k3s1). The items below were
installed by hand and are recorded here until Argo CD manages them in Phase 3.

## Cilium (CNI)

- Installed with Helm from a Mac with kubectl access.
- `helm install cilium cilium/cilium --namespace kube-system`
  with `operator.replicas=1`, Hubble enabled (relay + UI),
  `kubeProxyReplacement=false` (kube-proxy replacement is a later drill).

## Sealed Secrets

- Controller v0.41.2 installed from the release manifest
  (`controller.yaml`), because the Bitnami Labs Helm repo returned 404
  for its index at the time.
- Sealing key backed up off-cluster: `~/sealed-secrets-key-backup.yaml`
  . Never commit the key to this repo.

## etcd snapshots

- Snapshot with `sudo k3s etcd-snapshot save --name <name>` on k3s-server-01.
  k3s appends the node name and a timestamp to the file name.
- Copy off the Dell to utility-01. Restore tested 2026-12-07.
