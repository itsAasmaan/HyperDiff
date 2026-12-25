# **HyperDiff: Phase-Wise Development Plan**

Desktop Engineering Architecture & Delivery Roadmap

# **1\. Executive Summary & Vision**

HyperDiff is conceived as an ultra-performant, cross-platform comparison engine engineered to replace fragmented, single-purpose diff tools. Modern engineering workflows require comparing heterogeneous targets—from multi-gigabyte log files and high-density source repositories to structured data models (JSON, YAML, CSV), binary assets, and containerized archives. HyperDiff delivers a unified, zero-latency desktop environment capable of evaluating any two inputs with deep semantic awareness.

## **Tauri v2 Architecture Justification**

Legacy developer utilities frequently rely on Electron, incurring substantial architectural overhead: bundled Chromium instances, excessive baseline memory consumption (typically 150 MB to 350 MB idle), and multi-megabyte bundle footprints. HyperDiff adopts Tauri v2 to resolve these structural inefficiencies:

* **Native System WebViews:** Employs platform-native rendering targets (WKWebView on macOS, WebView2 on Windows, WebKitGTK on Linux), reducing distribution bundle size to approximately 10–15 MB while eliminating the resource footprint of bundled browser engines.  
* **Rust-Powered Computation Core:** All file system traversal, content hashing, Myers/Patience diffing, and memory mapping execute directly within a compiled, memory-safe Rust runtime. The JavaScript layer remains strictly a declarative presentation tier.  
* **Instant Cold Starts & Minimal Idle Impact:** Native runtime initialization achieves sub-200ms cold starts with typical idle memory consumption sustained below 35 MB.  
* **Hardened Security Perimeter:** Tauri v2 introduces granular IPC capability schemas, enforcing strict least-privilege containment across file system paths, network scopes, and native shell invocations.

# **2\. Target Architecture & Tech Stack**

The application enforces an absolute decoupling between the compute-intensive Rust backend and the virtualized presentation tier.

| Layer | Technology | Primary Functionality |
| :---- | :---- | :---- |
| **Desktop Shell & IPC** | Tauri v2, IPC Channels | Manages the OS window shell, typed command dispatch, bidirectional stream piping via `ipc::Channel`, and capability-scoped security policies. |
| **Frontend Presentation** | React 19, TypeScript, Vite, Tailwind CSS | Houses reactive state management, Monaco Diff integration, and custom canvas-based virtualization for large-file rendering. |
| **Core Diff & Hashing** | `similar`, `imara-diff`, `blake3`, `memmap2`, `memchr` | Implements Myers and Patience diff algorithms, sub-millisecond BLAKE3 hash generation, memory-mapped reads for large files, and fast line breaks. |
| **I/O & Concurrency** | `rayon`, `tokio`, `ignore`, `encoding_rs` | Manages parallel directory trees, asynchronous non-blocking runtime tasks, `.gitignore` traversal, and charset auto-detection. |
| **Git Engine** | `git2` (libgit2), `gix` (gitoxide) | Provides native Git operations: commit graph parsing, tree walking, worktree diffing, file blame, and 4-way merge matrices without shell subprocesses. |
| **Universal Parsers** | `serde_json`, `calamine`, `pdfium`, `image` | Performs AST extraction for structural JSON/YAML/CSV diffs, cell extraction for Excel, PDF layout rendering, and pixel heatmaps. |
| **Persistence & Caching** | SQLite (`rusqlite`) | Maintains an embedded, indexed store for workspace history, ignore rule profiles, session states, and non-destructive merge audit trails. |

## **Core Communication & Data Flow**

* **Command Pattern:** UI actions invoke strongly typed Rust handlers via `#[tauri::command]`, enforcing contract validation through shared TypeScript interfaces (`api.ts`).  
* **Streaming Channels:** High-volume operations (e.g., directory scans and 100k-line diff calculations) stream incremental state records via `tauri::ipc::Channel` to maintain continuous 60 FPS UI responsiveness.  
* **Cooperative Cancellation:** Long-running background operations bind to `tokio_util::sync::CancellationToken` instances. Frontend cancellation signals terminate Rust-side parallel workers instantly via Rayon split points.  
* **Crash-Safe Write Pipeline:** All merge modifications, file synchronizations, and patch operations write to adjacent `.tmp` staging files, verify integrity via BLAKE3 checksums, and finalize via atomic OS renames with optional `.bak` generational retention.

# **3\. Phase-Wise Development Roadmap**

## **Phase 0: Foundation, Scaffolding & Core Architecture (Weeks 1–2)**

Establish the multi-crate workspace, configure Tauri v2 application capabilities, define the typed IPC layer, and establish cross-platform build validation.

* Initialize Tauri v2 multi-workspace project with React 19, TypeScript, and Vite.  
* Structure the Rust backend into modular domain crates: `scanner`, `diff`, `git`, `formats`, `merge`, and `commands`.  
* Configure comprehensive GitHub Actions matrix builds verifying compilation, linting (`clippy`, `eslint`), and packaging across macOS (Universal), Windows (x64), and Linux (x86\_64).  
* Establish strict dark/light mode visual tokens with Tailwind CSS adhering to WCAG 2.1 AA contrast requirements.  
* Implement strongly typed IPC bridge generating synchronized TypeScript definitions from Rust structs.  
* Define Tauri v2 application capabilities file enforcing granular disk read/write permissions.

**Exit Criteria:** Cross-platform CI pipeline passing cleanly; zero-overhead IPC communication established with round-trip latency under 1ms.

## **Phase 1: High-Speed Text & Code File Comparison (Weeks 3–5)**

Deliver a production-grade code and text comparison utility capable of handling standard development diffs and large unstructured log files.

* Implement side-by-side and unified diff rendering modes with locked, synchronized dual-pane viewport scrolling.  
* Integrate Myers and Patience diff algorithms via `similar` and `imara-diff` with dynamic heuristic switching based on file structure.  
* Support line-level differences combined with secondary intra-line word- and character-level syntax diffing.  
* Integrate tree-sitter based syntax highlighting matching file extension topologies.  
* Construct large-file processing architecture: engage `memmap2` for files exceeding 8 MB, chunking diff computations into 5,000-line virtualized windows.  
* Provide manual and automatic toggle matrices: ignore leading/trailing whitespace, normalize EOL (`\n` vs `\r\n`), and case insensitivity.  
* Integrate `encoding_rs` for real-time charset identification with automatic transcoding to UTF-8.  
* Build interactive hunk navigation controls (Next/Previous hunk) alongside non-destructive line/hunk merge capabilities (Copy Left / Copy Right).

**Exit Criteria:** Flawless side-by-side text diffing; zero UI freezing when comparing 200,000-line log files; hunk merge writes backed up with atomic rollbacks.

## **Phase 2: Recursive Folder & Archive Comparison (Weeks 6–8)**

Scale comparison functionality to recursive directory structures and archive filesystems, handling tens of thousands of nested nodes.

* Architect multi-threaded directory walking leveraging `rayon` to recursively index file metadata.  
* Construct an evaluation pipeline: short-circuit identity via matching `(size, mtime)`; fall back to chunked BLAKE3 hashing only upon size parity or collision ambiguity.  
* Design a dual-pane virtualized tree UI categorizing entries: Identical, Modified, Left Only, Right Only, and Type Mismatch.  
* Implement asynchronous streaming of traversal trees to the frontend over `ipc::Channel`, surfacing interactive progress metrics and immediate cancellation triggers.  
* Integrate `ignore` crate to parse `.gitignore`, `.diffignore`, and custom glob patterns (e.g., `node_modules`, `target`, `.git`).  
* Build synchronization modes (Mirror Left-to-Right, Mirror Right-to-Left, Bi-directional Update) with mandatory dry-run execution manifests.  
* Construct a read-only virtual filesystem (VFS) abstraction allowing users to inspect and diff directly inside `.zip`, `.tar`, and `.tar.gz` containers without disk unpacking.

**Exit Criteria:** Comparison of two directories containing 50,000 files completes initial index in under 2 seconds; archive contents navigate seamlessly within standard tree nodes.

## **Phase 3: Git Integration & Repository Comparison (Weeks 9–11)**

Embed native Git repository analytics, eliminating the need for terminal-based branch and commit reviews.

* Integrate `git2` and `gix` for deep local repository interrogation without invoking external Git processes.  
* Support localized comparison matrices: Working Tree vs. Index, Index vs. HEAD, Commit vs. Commit, Branch vs. Branch, and Tag vs. Tag.  
* Build an interactive, virtualized Git commit graph visualizer with branch swimlanes and visual tag indicators.  
* Integrate an interactive file blame viewer mapping authors, commit hashes, and timestamps directly alongside current line content.  
* Engineer an interactive 4-pane merge conflict resolution interface displaying Base, Ours, Theirs, and Result panes, with single-click conflict resolution options (Accept Ours, Accept Theirs, Combine).  
* Expose an external tool CLI interface enabling HyperDiff to function directly as a registered `git difftool` and `git mergetool`.

**Exit Criteria:** HyperDiff operates natively as the primary `git mergetool` for complex 3-way conflicts; commit graphs render smoothly across repos with over 20,000 commits.

## **Phase 4: Structured Data & Semantic Comparison (Weeks 12–14)**

Provide intelligent diffing engines aware of document schemas and structural syntax, bypassing trivial formatting anomalies.

* Construct structural AST diff engines for JSON, YAML, TOML, and XML documents via `serde_json`, `serde_yaml`, and equivalent AST collectors.  
* Implement order-independent key comparison, enabling users to isolate semantic value mutations while ignoring key transposition and whitespace shifts.  
* Develop a high-performance tabular diff viewer for CSV, TSV, and Excel (`.xlsx` via `calamine`) sheets.  
* Support primary-key selection within tabular datasets to anchor row associations accurately during additions, deletions, and shifts.  
* Provide interactive column-level and cell-level color highlighting indicating added, removed, and modified values.  
* Integrate SQLite schema and table comparison, computing schema structural alterations (`ALTER TABLE` simulations) and row data diffs.  
* Implement a dual-mode visualizer: switch instantaneously between structured node trees and raw text diffs.

**Exit Criteria:** Reordered JSON key payloads report zero false-positive mutations; 500,000-cell CSV datasets process and diff in under 1.5 seconds.

## **Phase 5: Binary, Media & Document Comparison (Weeks 15–17)**

Extend diff operations to binary streams, compiled artifacts, visual assets, and enterprise document formats.

* Construct a 16-byte aligned Hex/Binary diff viewer with synchronized hexadecimal and ASCII representation panes.  
* Implement byte-level difference highlighting, offset jump controls, and block-level entropy delta graphs.  
* Develop visual image comparison tooling supporting PNG, JPG, WebP, SVG, and GIF formats.  
* Implement four distinct image evaluation viewports:  
  * Side-by-side synchronized canvas.  
  * Alpha-blended opacity slider (overlay mode).  
  * Interactive swipe/curtain reveal divider.  
  * Sub-pixel color difference heatmap highlighting altered RGB channels.  
* Build PDF document comparison using `pdfium` or `lopdf`: support text-stream diffing as well as side-by-side visual rasterization comparison for layout shift detection.  
* Build media metadata extraction diffing audio/video containers (duration, stream codecs, bitrates) and photographic EXIF structures.

**Exit Criteria:** Hex engine performs smooth scrolling across 100 MB binary files; image heatmap highlights pixel-level changes accurately between asset revisions.

## **Phase 6: Universal "Everything" Mode, CLI & Productivity (Weeks 18–20)**

Streamline data ingress, terminal interaction, session durability, and external export mechanisms.

* Implement universal drag-and-drop landing targets that automatically resolve and route inputs (single file, folders, Git repos, or URLs).  
* Support ad-hoc clipboard comparison workflows: Clipboard vs. Clipboard and Clipboard vs. File System Target.  
* Implement network fetching: fetch and diff remote HTTP endpoints, raw URLs, and authenticated JSON REST APIs directly within the UI.  
* Compile and distribute a standalone CLI companion executable (`hyperdiff <pathA> <pathB>`) supporting `--wait` hooks for seamless IDE integration.  
* Construct export pipelines generating self-contained HTML diff reports, raw CSV metrics, standard unified patch files (`.patch`), and Markdown summaries.  
* Implement a workspace database to save comparison sessions, window states, ignore rules, and historical merge audit logs.

**Exit Criteria:** Terminal commands launch diff sessions instantaneously; standalone HTML reports capture the complete state for offline review.

## **Phase 7: Performance Tuning, Security & Release (Weeks 21–22)**

Harden runtime security, optimize memory allocations, and finalize platform packaging and update pipelines.

* Conduct end-to-end memory profiling using Instruments and Valgrind, eliminating allocation hot loops in Myers diff and BLAKE3 pipelines.  
* Restrict Tauri capability definitions to minimal production scopes, enforcing read-only boundaries where write permissions are unneeded.  
* Standardize CSS and font rendering targets across WebKitGTK, WKWebView, and WebView2 to eliminate platform-specific layout variances.  
* Deploy automated cryptographic code-signing pipelines: Apple Notarization (macOS), Authenticode (Windows), and verified GPG signing (Linux).  
* Implement `tauri-plugin-updater` with public-key manifest verification for seamless background updates.  
* Finalize production installer distributions: `.dmg` / `.pkg` for macOS, `.msi` / `.exe` for Windows, and `.AppImage` / `.deb` for Linux.

**Exit Criteria:** Clean code-signing passes across all platforms; application distribution bundle size remains under 15 MB; automated updater functions cleanly.

# **4\. Risks, Trade-offs & Mitigations**

```
+---------------------------------------------------------------------------------------+
|                                    RISK MATRIX                                        |
+------------------------------+---------------------------+----------------------------+
| RISK IDENTIFIED              | SEVERITY & IMPACT         | MITIGATION STRATEGY        |
+------------------------------+---------------------------+----------------------------+
| System WebView Inconsistency | High: Visual artifacts &  | Automated Playwright runs  |
| across target OS platforms   | styling variations across | across WebKitGTK, WebKit,  |
|                              | Linux, macOS, & Windows   | and WebView2 runtimes.     |
+------------------------------+---------------------------+----------------------------+
| UI Thread Exhaustion during  | High: Application frame   | Offload compute to Rust;   |
| massive file diffing (>50MB) | drops or unresponsive     | virtualize UI layers via   |
|                              | script warnings           | custom DOM recycling.      |
+------------------------------+---------------------------+----------------------------+
| Data Loss or File Corruption | Critical: Unintended file | Write staging files, verify|
| during merge/sync execution  | truncation during live    | BLAKE3 sums, and commit    |
|                              | in-place merges           | via atomic OS renames.     |
+------------------------------+---------------------------+----------------------------+
| Git Credential Incompatibilities| Medium: Broken operations| Use native git2 bindings;  |
| across system-level SSH agents| on private/enterprise     | fall back to system git    |
|                              | repositories              | binary when required.      |
+------------------------------+---------------------------+----------------------------+
```

## **Technical Trade-Offs**

* **libgit2 vs. Shelling Out to System Git:** `libgit2` (via `git2`) provides cross-platform execution without external dependencies. However, custom user configurations, advanced credential helpers, and complex SSH keys can occasionally fail. HyperDiff uses `git2` for high-speed local read and diff tasks, while falling back gracefully to the host system's `git` binary for network-authenticated operations (fetch, push, credential retrieval).  
* **DOM Virtualization vs. Pure Canvas:** While Monaco Editor handles standard source files well, it degrades when rendering massive unified views with mixed metadata. For files exceeding 50,000 lines, HyperDiff bypasses the DOM entirely, engaging a high-performance raw `<canvas>` virtualized renderer to sustain 60 FPS scrolling.

# **5\. Milestone & Timeline Summary Table**

| Phase | Duration | Core Deliverables | Key Risk & Dependency |
| :---- | :---- | :---- | :---- |
| **Phase 0** | Weeks 1–2 | Tauri v2 workspace, Rust backend skeleton, typed IPC gateway, CI/CD pipeline. | Toolchain consistency across target OS environments. |
| **Phase 1** | Weeks 3–5 | Side-by-side/unified text diff, Myers/Patience engine, chunked memory mapping, hunk merges. | UI responsiveness under massive single-file inputs. |
| **Phase 2** | Weeks 6–8 | Parallel directory tree traversal, BLAKE3 pre-filtering, virtual archive inspection. | File system I/O bottlenecks and open file handle limits. |
| **Phase 3** | Weeks 9–11 | Local Git inspection, commit graph, interactive 4-pane merge conflict resolver. | Divergent SSH/credential agent states on user machines. |
| **Phase 4** | Weeks 12–14 | Semantic JSON/YAML/TOML AST diffs, tabular CSV/Excel comparisons, SQLite parsing. | Memory spikes parsing large, deeply nested AST structures. |
| **Phase 5** | Weeks 15–17 | 16-byte hex diff, visual image comparison modes (heatmap, swipe), PDF text/visual diff. | GPU/rendering bottlenecks during real-time image blending. |
| **Phase 6** | Weeks 18–20 | Universal drag-and-drop, standalone CLI wrapper, session cache, report export. | IPC synchronization latencies between CLI and running GUI. |
| **Phase 7** | Weeks 21–22 | Capability auditing, memory optimization, code signing, installers, auto-updater. | Platform notarization and security entitlement hurdles. |

