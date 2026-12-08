/* ola://homelab — terminal emulator.
 *
 * A tiny virtual filesystem + shell, all client-side. Nothing here talks to
 * a server: every file below is content baked into this script, so the whole
 * site is a static bundle nginx can serve as-is.
 *
 * Features: ls, cd, cat, grep (-i/-l/-n), tree, open, clear, shortcuts,
 * Tab completion, Up/Down history, Ctrl+L, quoted paths with spaces.
 */

'use strict';

// ---------------------------------------------------------------------------
// Virtual filesystem. Directories are {type:'dir', children:{...}},
// files are {type:'file', content:'...'}.
// All content is original and sanitized: no proprietary company names and
// no internal links — placeholders like [work stream] stand in for real work.
// ---------------------------------------------------------------------------

const FS = {
  type: 'dir',
  children: {
    home: {
      type: 'file',
      content:
`Oladipupo — Senior DevOps / SRE Engineer
========================================

Senior DevOps engineer, monitoring first: SLIs, SLOs, and error budgets
for services people actually depend on — and a homelab built to go
beyond managed tooling, where I break things on purpose and learn how
they come back.

  monitoring  ·  Azure / AKS  ·  Kubernetes  ·  GitOps  ·  automation

WHAT I BUILT / WHAT BROKE / WHAT I LEARNED
-------------------------------------------

[1] SLI, SLO & error-budget dashboard — [work stream]
    Built:  analysed one work stream end to end, defined what feeds its
            SLI, its SLO, and its error budget, and shipped a dashboard
            the team can open in a meeting.
    Broke:  the first draft measured what was easy (CPU, pod restarts)
            instead of what users feel. It paged nobody and proved nothing.
    Learned: an SLO starts from the user journey, not the metric catalog.
            If the signal can't burn an error budget, it isn't an SLI.

[2] Two-node Proxmox + k3s homelab, GitOps delivery
    Built:  Proxmox cluster, 3-node k3s on Ubuntu VMs, Cilium CNI,
            Sealed Secrets, Argo CD, Cloudflare Tunnel — every change
            through a branch, a PR, and a review.
    Broke:  a pasted network config took a whole Proxmox node offline
            mid-evening. Restored from a clean interfaces file.
    Learned: backup first, edit files (never paste config into a shell),
            and verify the cluster is quorate before touching the network.

[3] Break-and-learn drills, with postmortems
    Built:  a Chaos Lab track — one fault per PR, alert-first diagnosis,
            fix through Git, postmortem before the next break.
    Broke:  an etcd restore test, a VLAN mis-paste, a node that would
            not come back after a RAM swap. Each one on purpose or
            survived, each one written up.
    Learned: recovery is a skill you rehearse. The postmortem is the
            deliverable — the fix is just the homework.

Note: some repos are private; happy to walk through the setup live.

Try:  about · projects · notes · slo · drills · contact
      ls projects/ · cat notes/lessons-learned/etcd-restore`,
    },
    about: {
      type: 'file',
      content:
`about — Oladipupo
=================

Senior DevOps engineer focused on monitoring: SLIs, SLOs, SLAs, and
the alerting that makes them real. Day to day I work with Azure and
AKS, Azure Managed Grafana, Azure Monitor (Log Analytics), and Dynatrace.

I passed the CKA and then kept going — the exam was the floor, not the
ceiling. The homelab is where the rest happens: Kubernetes internals,
GitOps, automation, and self-managed observability, practised by
breaking a small cluster and fixing it in the open.

Currently: AZ-104 preparation, and building this lab into portfolio
evidence — a public repo, runbooks, drill postmortems, and this site.

  github   https://github.com/naseopid
  lab repo https://github.com/naseopid/homelab
  domain   ola-esan.com

Type 'contact' for how to reach me.`,
    },
    contact: {
      type: 'file',
      content:
`contact
=======

  GitHub   https://github.com/naseopid
  Lab repo https://github.com/naseopid/homelab
  Website  https://ola-esan.com

The best way to talk shop: open an issue or a discussion on the lab
repo, or find me through GitHub. For work enquiries, a short note
with the role, the stack, and the location gets the fastest reply.`,
    },
    notes: {
      type: 'dir',
      children: {
        'az-104-cheatsheet': {
          type: 'file',
          content:
`AZ-104 cheat sheet — identities, governance, storage
==================================================

Entra ID
  - Tenants, users, groups; role assignments are the unit of access.
  - RBAC roles: Owner > Contributor > Reader; least privilege wins.
  - Conditional Access: who, what, where — require MFA for admins.

Subscriptions & governance
  - Management groups > subscriptions > resource groups.
  - Azure Policy: assign, audit, remediate. Policy beats memory.
  - Resource locks (CanNotDelete / ReadOnly) protect shared infra.
  - Cost alerts & budgets: set them before the bill surprises you.

Storage accounts
  - Redundancy: LRS < ZRS < GRS < GZRS. Pick by blast radius, not habit.
  - Keys vs SAS: keys are root-level; SAS is scoped and expiring.
  - Network rules: default-deny, then allow the VNets that need it.
  - Blob tiers: Hot / Cool / Cold / Archive — lifecycle rules move data.

Exam tip: know what each service does AND what it costs when misused.`,
        },
        'kubernetes-cheatsheet': {
          type: 'file',
          content:
`Kubernetes cheat sheet — the commands I actually use
=====================================================

Cluster state
  kubectl get nodes -o wide
  kubectl get pods -A
  kubectl describe pod <name> -n <ns>     # events tell the story
  kubectl logs <pod> -n <ns> --previous   # the crashed run

Debugging
  kubectl exec -it <pod> -- sh
  kubectl port-forward svc/<svc> 8080:80
  kubectl rollout status deploy/<name>
  kubectl rollout undo deploy/<name>      # the one-command revert

k3s specifics (this lab)
  sudo k3s etcd-snapshot save --name <name>   # snapshot; k3s appends
                                                # node name + timestamp
  sudo systemctl stop k3s
  sudo k3s server --cluster-init --cluster-reset \\
       --cluster-reset-restore-path=<snapshot>  # restore, then start k3s

Cilium / Hubble
  kubectl -n kube-system get pods -l k8s-app=cilium
  hubble observe --namespace website          # watch the flows

Rule of thumb: describe first, logs second, exec last.`,
        },
        'cilium-notes': {
          type: 'file',
          content:
`Cilium notes — why it is the CNI here
=======================================

- eBPF-based networking: pod IPs, policy, and observability in one place.
- Hubble shows live flows between pods — the fastest way to see a
  NetworkPolicy deny in action instead of guessing.
- Installed from day one with Flannel disabled, so there was never a
  CNI migration to survive later.
- kube-proxy replacement is deliberately deferred: it is a later drill,
  not a day-one risk.
- Lesson: choose the CNI at install time. Retrofitting networking
  under running workloads is the kind of pain drills are for.`,
        },
        'lessons-learned': {
          type: 'dir',
          children: {
            'etcd-restore': {
              type: 'file',
              content:
`Lesson — etcd snapshot restore (2026-12-07)
=============================================

What happened:  restores are not an etcd-snapshot subcommand in this
  k3s version. The first attempt failed with "No help topic for
  'restore'" — the restore is a server flag instead.

What worked:  stop k3s, then
  sudo k3s server --cluster-init --cluster-reset \\
       --cluster-reset-restore-path=<snapshot>
  then Ctrl+C and systemctl start k3s. Verified with a canary
  namespace deleted after the snapshot and restored by it.

Lesson:  read the tool's help before trusting memory, and always
  prove a backup with a restore — a snapshot you have never
  restored is a hope, not a backup.`,
            },
            'vlan-outage': {
              type: 'file',
              content:
`Lesson — the VLAN 20 outage (2026-12-06)
==========================================

What happened:  interface config lines were pasted directly into a
  shell instead of into /etc/network/interfaces. The node went
  unavailable mid-evening.

What worked:  a clean no-VLAN interfaces file over local console,
  then re-applying the VLAN config from the file with backups taken
  first (cp to /root/*.bak), and verifying with ping + pvecm status.

Lesson:  files are edited, shells are executed — never confuse the
  two. Backup before network edits, and confirm quorum before and
  after. The cluster survived because corosync had a second link.`,
            },
            'ram-upgrade': {
              type: 'file',
              content:
`Lesson — Dell RAM upgrade (2026-12-06)
========================================

What happened:  after installing a 2x16 GB DDR4 SO-DIMM kit, the
  node was unreachable — "no route to host" from its peer.

What worked:  reseating the modules correctly. The fix was physical,
  not network: RAM placement.

Lesson:  when a hardware change and a network symptom arrive
  together, check the hardware first. And: thin-pool overcommit
  warnings are not failures, but disks must never be allowed to
  fill — that is the real storage risk on these small SSDs.`,
            },
          },
        },
      },
    },
    projects: {
      type: 'dir',
      children: {
        'slo-dashboard': {
          type: 'dir',
          children: {
            README: {
              type: 'file',
              content:
`Project — SLI / SLO / error-budget dashboard ([work stream])
=============================================================

Built:  analysed one [work stream] end to end — what feeds its SLI,
  its SLO, and its error budget — and shipped a dashboard for it.

Broke:  the first version tracked infrastructure signals (CPU, pod
  restarts) that never mapped to user pain. Pretty graphs, zero
  paging value.

Learned:  start from the user journey. An SLI that cannot burn an
  error budget is a vanity metric. Validate thresholds with the
  service owners before calling the SLO done.

Stack: Azure Monitor, Log Analytics, Azure Managed Grafana.
Status: analysis + dashboard delivered; threshold validation is the
  open next step with owners.`,
            },
          },
        },
        homelab: {
          type: 'dir',
          children: {
            README: {
              type: 'file',
              content:
`Project — two-node Proxmox + k3s homelab (this lab)
====================================================

Hardware:  Lenovo ThinkCentre Tiny (pve1, 16 GB) + Dell OptiPlex
  3070 Micro (pve2, 32 GB), TP-Link TL-SG108E switch.
Cluster:   3-node k3s (1 server + 2 agents) on Ubuntu 24.04 VMs,
  Cilium CNI with Hubble, Sealed Secrets, Argo CD GitOps,
  Cloudflare Tunnel for the website.
Workflow:  public repo https://github.com/naseopid/homelab — every
  change is a branch, a PR, and a review. main is protected and
  only Argo CD deploys from it.

See also: notes/lessons-learned/ for what broke along the way.`,
            },
          },
        },
        grafana_kubernetes: {
          type: 'dir',
          children: {
            README: {
              type: 'file',
              content:
`Project — monitoring stack (Grafana / Prometheus)
=================================================

What it is:  a trimmed, self-managed observability stack for the
  lab — the Phase 4 project. Grafana with PostgreSQL, Prometheus
  with Alertmanager, kube-state-metrics, and node-exporter.

SLO additions (original to this lab):
  - Website availability + latency SLIs as recording rules.
  - Multi-window burn-rate alerts on the error budget.
  - Grafana dashboards kept in Git, next to the rules.

Storage guardrails (small SSDs, honest caps):
  - Prometheus 25 GB / 30 days, Loki 20 GB / 7-14 days,
    Tempo 10 GB / 3-7 days (sampled traces only).
  - Disk alerts at 70% and 85%. Backups copied to utility-01.

Status: planned for Phase 4 — after the website is live via GitOps.`,
            },
          },
        },
        'stateful-demo': {
          type: 'dir',
          children: {
            README: {
              type: 'file',
              content:
`Project — stateful demo workload
=================================

What it is:  one small stateful app to exercise storage and
  backup/restore — a namespace, a PVC, Services, and a
  StatefulSet, with a README and settings per deployment.

Why:  stateless apps hide storage problems. This one exists to
  prove PVC provisioning, pod rescheduling with data intact,
  and restore from backup — before anything important depends
  on storage.

Status: planned — runs after storage is settled (local-path now,
  Longhorn only once the third node exists for replicas).`,
            },
          },
        },
        'config-snapshot': {
          type: 'dir',
          children: {
            README: {
              type: 'file',
              content:
`Project — sanitized config snapshot
====================================

What it is:  the Phase 1 Ansible baseline plus sanitized
  dotfiles and helper scripts, published as a reference —
  structure only, no secrets, ever.

Contents:  inventory (single source of truth for VM IPs),
  baseline playbook, k3s server/agent roles, and the
  /etc/hosts template generated from inventory.

Secrets:  handled by Sealed Secrets. The sealing key is backed
  up off-cluster (Mac + utility-01) and never committed.`,
            },
          },
        },
      },
    },
  },
};

// ---------------------------------------------------------------------------
// State
// ---------------------------------------------------------------------------

let cwd = [];            // current directory as path segments from root
let history = [];        // entered commands, oldest first
let histIndex = -1;      // position while browsing history (-1 = fresh line)

const outputEl = document.getElementById('output');
const inputEl = document.getElementById('input');
const promptEl = document.getElementById('prompt');
const locationEl = document.getElementById('location');
const sideTreeEl = document.getElementById('side-tree');

// ---------------------------------------------------------------------------
// Output helpers
// ---------------------------------------------------------------------------

function print(text = '', cls = '') {
  const line = document.createElement('div');
  if (cls) line.className = cls;
  line.textContent = text;
  outputEl.appendChild(line);
  scrollDown();
}

function printHTML(html) {
  const line = document.createElement('div');
  line.innerHTML = html;
  outputEl.appendChild(line);
  scrollDown();
}

function scrollDown() {
  const term = document.getElementById('terminal');
  term.scrollTop = term.scrollHeight;
}

function promptString() {
  const path = cwd.length === 0 ? '~' : '~/' + cwd.join('/');
  return `ola@ola-esan.com:${path}$`;
}

function refreshChrome() {
  promptEl.textContent = promptString();
  locationEl.textContent = cwd.length === 0 ? '~' : '~/' + cwd.join('/');
  renderSidebar();
}

function renderSidebar() {
  // A small static tree with the current directory highlighted.
  const walk = (node, prefix, depth) => {
    let out = '';
    for (const [name, child] of Object.entries(node.children || {})) {
      const isDir = child.type === 'dir';
      const here = isDir && cwd.join('/') === [...prefix, name].join('/');
      out += '  '.repeat(depth) + (isDir ? '▸ ' : '  ')
        + `<span class="${isDir ? 'dir' : ''}${here ? ' here' : ''}">${name}${isDir ? '/' : ''}</span>\n`;
      if (isDir && depth < 2) out += walk(child, [...prefix, name], depth + 1);
    }
    return out;
  };
  sideTreeEl.innerHTML = walk(FS, [], 0);
}

// ---------------------------------------------------------------------------
// Path handling — resolves relative/absolute paths, ".", "..", and
// quoted segments. Returns {node} or {error}.
// ---------------------------------------------------------------------------

function resolvePath(raw, base = cwd) {
  if (raw === undefined || raw === '') return { node: nodeAt(base), path: base };
  const absolute = raw.startsWith('/') || raw.startsWith('~');
  const parts = raw.replace(/^~\/?/, '').split('/').filter(p => p !== '' && p !== '.');
  const stack = absolute ? [] : [...base];
  for (const part of parts) {
    if (part === '..') {
      stack.pop();
    } else {
      stack.push(part);
    }
  }
  const node = nodeAt(stack);
  if (!node) return { error: `no such file or directory: ${raw}` };
  return { node, path: stack };
}

function nodeAt(path) {
  let node = FS;
  for (const seg of path) {
    if (!node.children || !node.children[seg]) return null;
    node = node.children[seg];
  }
  return node;
}

// Split a command line into tokens, honouring single/double quotes so
// paths with spaces work:  cat "my notes/file"  keeps one token.
function tokenize(line) {
  const tokens = [];
  const re = /"([^"]*)"|'([^']*)'|(\S+)/g;
  let m;
  while ((m = re.exec(line)) !== null) tokens.push(m[1] ?? m[2] ?? m[3]);
  return tokens;
}

// Collect every file under a directory (used by grep on a directory).
function collectFiles(node, basePath) {
  let out = [];
  for (const [name, child] of Object.entries(node.children || {})) {
    const p = [...basePath, name];
    if (child.type === 'file') out.push({ path: p, node: child });
    else out = out.concat(collectFiles(child, p));
  }
  return out;
}

// ---------------------------------------------------------------------------
// Commands. Each takes (args) and prints its own output.
// ---------------------------------------------------------------------------

function cmdHelp() {
  print(`Available commands:
  ls [path]              list a directory
  cd <path>              change directory (.. goes up, ~ goes home)
  cat <file>             print a file
  grep [-i] [-l] [-n] <pattern> [file|dir...]
                         search files; -i ignore case, -l names only,
                         -n show line numbers
  tree [path]            show the directory tree
  open <path>            open a file (cat) or a directory (cd)
  clear                  clear the screen (also Ctrl+L)
  pwd                    print the working directory

Shortcuts: home · about · projects · notes · slo · drills · contact
Tips: Tab completes paths, Up/Down recalls history, type anywhere —
      clicking anywhere focuses the input.`, 'dim');
}

function cmdLs(args) {
  const { node, error } = resolvePath(args[0]);
  if (error) return print(`ls: ${error}`, 'err');
  if (node.type === 'file') return print(args[0]);
  const names = Object.keys(node.children || {}).sort();
  if (names.length === 0) return print('(empty directory)', 'dim');
  // Directories first, trailing slash; mimic ls -F loosely.
  const dirs = names.filter(n => node.children[n].type === 'dir').map(n => n + '/');
  const files = names.filter(n => node.children[n].type === 'file');
  printHTML(
    dirs.map(d => `<span class="dir">${d}</span>`).join('  ')
    + (dirs.length && files.length ? '  ' : '')
    + files.map(f => `<span class="file">${f}</span>`).join('  ')
  );
}

function cmdCd(args) {
  if (!args[0]) { cwd = []; refreshChrome(); return; }
  const { node, path, error } = resolvePath(args[0]);
  if (error) return print(`cd: ${error}`, 'err');
  if (node.type !== 'dir') return print(`cd: not a directory: ${args[0]}`, 'err');
  cwd = path;
  refreshChrome();
}

function cmdCat(args) {
  if (!args[0]) return print('cat: missing file — usage: cat <file>', 'err');
  const { node, error } = resolvePath(args[0]);
  if (error) return print(`cat: ${error}`, 'err');
  if (node.type !== 'file') return print(`cat: ${args[0]}: Is a directory`, 'err');
  print(node.content);
}

function cmdGrep(args) {
  // Parse flags first: -i, -l, -n, and combined forms like -in.
  const flags = { i: false, l: false, n: false };
  const rest = [];
  for (const a of args) {
    if (/^-[iln]+$/.test(a)) {
      for (const ch of a.slice(1)) flags[ch] = true;
    } else rest.push(a);
  }
  const pattern = rest.shift();
  if (!pattern) return print('grep: missing pattern — usage: grep [-i] [-l] [-n] <pattern> [file...]', 'err');

  let targets = rest.length > 0 ? rest : ['.'];
  let files = [];
  for (const t of targets) {
    const { node, path, error } = resolvePath(t);
    if (error) { print(`grep: ${error}`, 'err'); continue; }
    if (node.type === 'file') files.push({ path, node });
    else files = files.concat(collectFiles(node, path));
  }
  if (files.length === 0) return print('grep: no files to search', 'err');

  const re = new RegExp(pattern.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), flags.i ? 'i' : '');
  let matchedAny = false;
  for (const { path, node } of files) {
    const label = path.join('/');
    const lines = node.content.split('\n');
    const hits = lines
      .map((text, i) => ({ text, i }))
      .filter(({ text }) => re.test(text));
    if (hits.length === 0) continue;
    matchedAny = true;
    if (flags.l) { print(label); continue; }
    for (const { text, i } of hits) {
      print(`${files.length > 1 ? label + ':' : ''}${flags.n ? (i + 1) + ':' : ''}${text}`);
    }
  }
  if (!matchedAny) print('(no matches)', 'dim');
}

function cmdTree(args) {
  const { node, error } = resolvePath(args[0]);
  if (error) return print(`tree: ${error}`, 'err');
  const start = args[0] ? args[0].replace(/\/$/, '') : '.';
  print(start);
  const walk = (n, prefix) => {
    const entries = Object.entries(n.children || {}).sort();
    entries.forEach(([name, child], i) => {
      const last = i === entries.length - 1;
      const branch = last ? '└── ' : '├── ';
      print(`${prefix}${branch}${name}${child.type === 'dir' ? '/' : ''}`);
      if (child.type === 'dir') walk(child, prefix + (last ? '    ' : '│   '));
    });
  };
  if (node.type === 'dir') walk(node, '');
  else print(node.content.split('\n')[0]);
}

function cmdOpen(args) {
  if (!args[0]) return print('open: missing path — usage: open <file|dir>', 'err');
  const { node, error } = resolvePath(args[0]);
  if (error) return print(`open: ${error}`, 'err');
  if (node.type === 'dir') return cmdCd([args[0]]);
  return cmdCat([args[0]]);
}

function cmdClear() {
  outputEl.innerHTML = '';
}

function cmdPwd() {
  print(cwd.length === 0 ? '~' : '~/' + cwd.join('/'));
}

// Service level objectives — same content as the on-page SLO pane.
// These are TARGETS, not measurements: no live data exists yet, so the
// error budget is honestly "no data yet" until Phase 4 observability
// (kube-prometheus-stack recording rules + burn-rate alerts) feeds it.
function cmdSlo() {
  print(`service level — website SLOs (targets)`);
  print(`========================================`, 'dim');
  print(`availability`);
  print(`  SLI:    successful requests / total requests`);
  print(`  target: 99.9% over 30 days (~43 min allowed downtime)`);
  print(`  error budget remaining: — no data yet`, 'hl');
  print(`latency`);
  print(`  SLI:    requests served in under 300 ms`);
  print(`  target: 95% of requests < 300 ms (p95)`);
  print(`  error budget remaining: — no data yet`, 'hl');
  print(``);
  print(`These are targets, not measurements. Live data lands with Phase 4`, 'dim');
  print(`observability (kube-prometheus-stack recording rules + burn-rate alerts).`, 'dim');
}

// Shortcuts jump straight to the content they name.
const SHORTCUTS = {
  home: () => cmdCat(['home']),
  about: () => cmdCat(['about']),
  projects: () => { cmdCd(['projects']); cmdLs([]); },
  notes: () => { cmdCd(['notes']); cmdLs([]); },
  slo: () => cmdSlo(),
  drills: () => { cmdCd(['notes/lessons-learned']); cmdLs([]); },
  contact: () => cmdCat(['contact']),
};

const COMMANDS = {
  help: cmdHelp,
  ls: cmdLs,
  cd: cmdCd,
  cat: cmdCat,
  grep: cmdGrep,
  tree: cmdTree,
  open: cmdOpen,
  clear: cmdClear,
  pwd: cmdPwd,
  ...SHORTCUTS,
};

// ---------------------------------------------------------------------------
// Running a line
// ---------------------------------------------------------------------------

function runCommand(line) {
  const trimmed = line.trim();
  printHTML(`<span class="cmd-line"><span class="p">${promptString()}</span> ${escapeHtml(trimmed)}</span>`);
  if (!trimmed) return;
  history.push(trimmed);
  histIndex = -1;
  const [name, ...args] = tokenize(trimmed);
  const fn = COMMANDS[name];
  if (!fn) {
    print(`${name}: command not found — type 'help' for the list`, 'err');
    return;
  }
  fn(args);
}

function escapeHtml(s) {
  return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

// ---------------------------------------------------------------------------
// Tab completion — completes the token under the cursor against command
// names (first token) or paths in the current directory (later tokens).
// ---------------------------------------------------------------------------

function complete() {
  const value = inputEl.value;
  const cursor = inputEl.selectionStart ?? value.length;
  const before = value.slice(0, cursor);
  const match = before.match(/(?:^|\s)([^\s]*)$/);
  const token = match ? match[1] : '';
  const tokenStart = before.length - token.length;

  let candidates = [];
  if (tokenStart === 0) {
    // First token: complete command names.
    candidates = Object.keys(COMMANDS).filter(c => c.startsWith(token));
  } else {
    // Path token: complete entries in the directory part of the token.
    const slash = token.lastIndexOf('/');
    const dirPart = slash === -1 ? '' : token.slice(0, slash + 1);
    const base = token.slice(slash + 1);
    const { node } = resolvePath(dirPart || '.');
    if (node && node.type === 'dir') {
      candidates = Object.keys(node.children || {})
        .filter(n => n.startsWith(base))
        .map(n => dirPart + n + (node.children[n].type === 'dir' ? '/' : ''));
    }
  }
  if (candidates.length === 0) return;
  if (candidates.length === 1) {
    inputEl.value = value.slice(0, tokenStart) + candidates[0] + value.slice(cursor);
    inputEl.selectionStart = inputEl.selectionEnd = tokenStart + candidates[0].length;
    return;
  }
  // Several matches: show them, complete the shared prefix.
  printHTML(`<span class="cmd-line"><span class="p">${promptString()}</span> ${escapeHtml(value)}</span>`);
  print(candidates.join('  '), 'dim');
  const shared = candidates.reduce((a, b) => {
    let i = 0;
    while (i < a.length && a[i] === b[i]) i++;
    return a.slice(0, i);
  });
  if (shared.length > token.length) {
    inputEl.value = value.slice(0, tokenStart) + shared + value.slice(cursor);
    inputEl.selectionStart = inputEl.selectionEnd = tokenStart + shared.length;
  }
}

// ---------------------------------------------------------------------------
// Input wiring — type-from-anywhere, history, Ctrl+L.
// ---------------------------------------------------------------------------

inputEl.addEventListener('keydown', (e) => {
  if (e.key === 'Enter') {
    runCommand(inputEl.value);
    inputEl.value = '';
    e.preventDefault();
  } else if (e.key === 'Tab') {
    complete();
    e.preventDefault();
  } else if (e.key === 'ArrowUp') {
    if (history.length > 0) {
      histIndex = histIndex === -1 ? history.length - 1 : Math.max(0, histIndex - 1);
      inputEl.value = history[histIndex];
      inputEl.selectionStart = inputEl.selectionEnd = inputEl.value.length;
    }
    e.preventDefault();
  } else if (e.key === 'ArrowDown') {
    if (histIndex !== -1) {
      histIndex = histIndex + 1 >= history.length ? -1 : histIndex + 1;
      inputEl.value = histIndex === -1 ? '' : history[histIndex];
    }
    e.preventDefault();
  } else if (e.key === 'l' && e.ctrlKey) {
    cmdClear();
    e.preventDefault();
  }
});

// Type-from-anywhere: any click or keypress lands in the input.
document.addEventListener('click', (e) => {
  if (e.target.closest('button')) return; // sidebar buttons handle themselves
  inputEl.focus();
});
document.addEventListener('keydown', (e) => {
  if (document.activeElement !== inputEl && !e.ctrlKey && !e.metaKey) inputEl.focus();
});

// Sidebar shortcut buttons run their command as if typed.
document.querySelectorAll('.side-links button').forEach(btn => {
  btn.addEventListener('click', () => runCommand(btn.dataset.cmd));
});

// ---------------------------------------------------------------------------
// Boot
// ---------------------------------------------------------------------------

function boot() {
  print(`ola://homelab — terminal portfolio`, 'hero');
  print(`k3s cluster up · Cilium · Argo CD · Cloudflare Tunnel`, 'dim');
  print(`Type 'help' for commands, or try:  ls · cat home · projects · notes`, 'dim');
  print('');
  runCommand('home');
  refreshChrome();
  inputEl.focus();
}

boot();
