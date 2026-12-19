# Traceworks · Offline record explorer

Open **index.html** directly in a modern browser. No installation, server or network connection is needed. The dashboard makes no network requests. Start in Historical SECOM or use **Review a local update**. See [the manual import contract](#manual-import-contract) below.

**This historical dataset does not demonstrate cross-system traceability or prove root causes.** The explorer cannot reconstruct stages, batches, equipment or upstream events. It replaces the earlier simulated IND06 workflow. The original measurements have not been independently verified.

## Historical SECOM provenance and license

Michael McCann & Adrian Johnston (2008). [SECOM](https://doi.org/10.24432/C54305) [Dataset]. [UCI Machine Learning Repository](https://archive.ics.uci.edu/dataset/179/secom). [Creative Commons Attribution 4.0 International](https://creativecommons.org/licenses/by/4.0/). See [license and changes](raw/LICENSE.md).

The user downloaded secom.zip from UCI. The local copy in raw/ and its three extracted members (secom.data, secom_labels.data and secom.names) retain the original bytes. [SHA256SUMS](raw/SHA256SUMS) pins all four files. These local fingerprints detect changes since import. They are not publisher authentication.

| Item | File check |
| --- | --- |
| Matrix and label rows | 1,567 each |
| Anonymous fields | 590 on every line, including NaNs |
| Test labels | 1,463 pass (−1), 104 fail (1), 6.64% fail |
| Missing fields | 41,951 literal NaNs |
| Constant among observed values | 116 columns |
| Test times | 19/07/2008 11:55:00 through 17/10/2008 06:07:00 |
| Distinct timestamps | 1,534 in nondecreasing file order |

**UCI and secom.names report 591 features.** The downloaded matrix has 590. The reason is unknown. Neither label nor timestamp is counted as a measurement. No column was synthesized, padded or dropped.

## Transformations and interpretation

prepare.py parses whitespace-delimited fields, converts observed tokens to numbers and NaN to JSON null, and combines each line with the same numbered label line in data.js as [label, original timestamp string, values]. It validates calendar dates using DD/MM/YYYY HH:MM:SS without assuming a time zone. Repeated times are retained. File order is the only alignment available. There is no shared identifier to independently confirm the pairing. Row and column numbers are one-based positions.

The overview covers the entire file. The selector starts at row 3, the first fail label. Choose a row and expand a column with Enter or Space. Use the feature dropdown to inspect any of the 590 columns. Each record change restores the six largest absolute standardized distances. For example, row 3 has 20 missing cells and column 559 reads 1.5021, about 6.05 sample standard deviations above its observed mean.

Each column uses all its observed values across both labels, including the selected row when present. No imputation. Distance = (value − mean) / sample SD, with variance divided by n − 1. Values are sorted by absolute unrounded distance, with ties in file order. Missing entries, fewer than two observations and zero spread receive no score. The bar caps at 5σ. Means and SDs display up to six significant digits and distances two decimals. Extreme values may reflect skew, very small spread or scanning many columns. These are descriptive comparisons only, without predictive, inferential or causal interpretation.

The chart groups consecutive source rows in windows of 36 (shorter last window). Choose another row in the selector to change windows. Height represents missing cells on a fixed scale from zero to the observed maximum of 152. Orange denotes a fail label. Focus a bar and use Left/Right or Home/End to preview counts and labels. On small screens Up/Down moves by 12 positions. Enter or Space selects a row. The summary levels on scroll on larger screens. System reduced motion disables animations.

## Reproduce locally

From the project directory with Python 3.14 and Node 24 (standard libraries only), run

```
python prepare.py --check
node --test analysis.test.js snapshot.test.js
node check-ui.cjs
```

The first command checks hashes, compares extracted bytes to the ZIP, parses dates and fields, and checks data.js byte for byte. Run python prepare.py without --check to regenerate data.js from the pinned files. The Node tests compare every value and label to the original lines, check counts and exclusions, and recalculate a displayed distance using online variance.

Open the generated check-ui.html in Edge. Below the frames, expect five RESULT arrays for widths 320, 390, 768, 1024 and 1440. Each shows width, "ok", initial tilt, reduced-motion preference and an empty overflow list. Repeat with reduced motion enabled. Checks cover displayed totals, timestamp, missing count, sample distances, expansion, chart keyboard focus, activation, last-row selection, missing and constant columns and scroll behavior. These are browser geometry and scripted interaction checks, not physical device or assistive technology testing.

## Manual import contract

**There is no live connection.** Use only an authorized, de-identified export from one known system. Keep the export and its source documentation securely outside this project. Require the owner to supply the system identifier, schema revision, export identifier, coverage cutoff, record count and stable nonpersonal IDs. Keep the feature dictionary, label definition, extraction scope, units, exporter identity and approval with that owner. Confirm those against the preview before applying. The app cannot authenticate the producer, detect mislabelled units or prove completeness or truth.

1. Open **Review a local update**. Select a UTF-8 TSV snapshot. Read the source, cutoff, schema, export ID, row delta, failures, gaps and latest test. Review alone changes no displayed dataset.
2. Choose **Apply snapshot** or **Cancel review**. The manual view selects the last row. Only the accepted snapshot contributes to its totals, chart and per-column statistics. Historical SECOM remains a separate, unchanged view.
3. For updates, submit a complete cumulative snapshot. The same source, schema and ordered header are required. Use a new export ID and strictly later cutoff. Include every accepted data line unchanged and in order, followed by at least one new row. This is replacement after validation, never concatenation. Replays, changed prefixes, deltas and deletions fail. Even a different decimal spelling of an existing value fails. Tied timestamps are allowed. IDs define duplicates, so identical measurements with distinct IDs can be valid.
4. Switch freely between **Historical SECOM** and **Manual snapshot**. **Clear import** discards the manual view and pending review. Clear before starting an unrelated series or a separately authorized corrected baseline. Reloading also resets all import history. Duplicate and continuity checks apply within the current accepted series only. Keep the last authorized file to reopen it later.

### TW1 layout

One literal tab separates fields. This is a layout with placeholders, not sample data. Angle brackets are not literal. The three required header names are literal.

```text
TW1	<source>	<schema>	<export-id>	<as-of>	<row-count>
id	tested_at	label	<feature-key>	...
<record-id>	<test-time>	<label>	<value>	...
END	<export-id>	<row-count>
```

- UTF-8, LF or CRLF, optional final newline. No quoting, blank lines, surrounding spaces or comments. Maximum 12 MiB, 1–10,000 records, 1–600 features and one million feature cells. Counts are positive integers without leading zeros. The final line must match the export ID and count. Counts and the trailer catch structural truncation, not omissions by a producer that also changes the manifest.
- Source, schema, export ID, record IDs and feature keys are case-sensitive ASCII tokens of 1–64 characters. Start with a letter or digit. Remaining characters may also include dot, underscore, colon and hyphen. All header names must be unique. Each row needs a unique ID and exactly the header width.
- Timestamps use UTC YYYY-MM-DDTHH:mm:ssZ with valid calendar dates and no fractions. Tests are nondecreasing and no later than the declared coverage cutoff. The cutoff cannot exceed the local clock. It describes export coverage, not necessarily the last test. Import time is the local machine's UTC timestamp at Apply. A cutoff older than 24 hours is flagged stale even on immediate import. This illustrative policy is recalculated every minute and on visibility changes. Recent coverage implies no guarantee of timely tests. No manual file means unavailable. A rejected file leaves the prior view intact.
- Labels are exactly -1 for pass and 1 for fail. Each feature is an optional minus sign and a decimal integer part (1–12 digits without leading zeros except zero), optionally followed by a dot and 1–9 digits. At most 15 significant digits. No exponents, infinities or NaNs. Explicit NA represents one missing measurement. Empty cells, missing metadata, missing labels and wholly missing rows fail. Columns with insufficient observations or no spread have no distance. The chart baseline marks labels even at zero missing cells.
- All inputs are kept in tab memory. No uploads, web storage, logging, telemetry or external endpoints. Browser or OS file history and memory management are outside the app. Use a trusted local device. Source strings are restricted tokens. The page blocks outbound connections and form submissions. No identity, authentication or audit service exists.

### Checks and automatic updates

The Node suite also exercises parsing, replay and partial-file rejection, stale boundaries, invalid dates, arithmetic, missing values and offline API constraints. The browser harness uses isolated test-only fixtures and File objects for review, rejection, apply, switch and clear. It checks focus, displayed arithmetic, horizontal overflow and remote resource entries. Test inputs never load in index.html.

Automatic updates would require an authorized system of record for test results, a data owner-approved schema and dictionary, documented identity and correction rules, and a read-only export integration. The owner would need to provide authenticated access, provenance and completeness controls, a schedule and freshness target. A separate approved local connector could stage complete snapshots, verify producer integrity and reconcile counts, retain a protected audit trail and last accepted version, quarantine errors, and alert on missed exports. This build implements none of that connectivity. Cross-system tracing would additionally require authorized event records and validated linkage keys. Such links cannot be inferred from test rows.

## CiP-DMD part trace

The separate `trace.html` view uses three user-downloaded metadata files from the authors' ownCloud. The source README reports 928 piston rods, 847 cylinder bottoms, and 802 assembled cylinders. The paper reports 847 pneumatic cylinders. The supplied files contain 898 rod rows, 985 bottom rows, and 803 cylinder rows. The audit counts 802 cylinders with assembly quality data, 715 cylinders with unique matches to both component files, and 458 with at least one quality measurement on all three parts. These populations are unresolved and are not presented as completeness or freshness claims.

The direct spot check is preserved. Cylinder `300002` links to bottom `103504` and rod `200102`. Rod `200102` has quality measurements and an empty `process_data` array. Bottom ID `103604` occurs twice identically and is unreferenced, so it cannot supply a unique trace. Missing, placeholder, duplicate and ambiguous links remain visible as inaccessible records.

All QC statuses are source-provided and have not been independently verified. The source README defines groove-diameter limits of 39.906–39.999. The supplied bottom metadata contains 845 groove-diameter readings ranging from -0.3675 to 0.8155, including `-0.0385` for bottom `111203` with `qc_pass: true`. The measurement convention is unresolved. Groove diameter remains visible with its original value and source flag, but is excluded from every ranked comparison. No conversion is applied.

For the selected cylinder `300048`, final assembly `rework` and `pressure` are separate source-provided checks. The review cohort requires both checks to have `qc_pass: true` on another cylinder. There are 738 eligible other cylinders. For each flagged upstream feature, the denominator includes only unique linked components with a recorded measurement for that exact process and feature. The numerator counts source flags among those measurements. For `300048`, the bottom comparisons are parallelism 65/736 = 8.83% and surface roughness 177/736 = 24.05%. The lower unrounded fraction appears first as a review order. It is not a cause probability and does not establish causality.

The article is cited as Jourdan et al., *A new benchmark dataset for machine learning applications in discrete manufacturing: CiP-DMD*, DOI 10.5281/zenodo.8420132. No dataset redistribution license was found in the local source materials. The downloaded README is used for verification only and is not copied into this repository. CiP-DMD files are excluded by `.gitignore` and `cip-local.js` is generated locally only. The private GitHub repository is recorded in the local submission handoff only. No push was performed.

## Local submission handoff

The seven-slide deck is `submission/Traceworks-IND06.pptx`. It follows the required order: Problem Statement, Proposed Solution, Target Users, Technical Approach, Market & Business Potential, Scalability & Future Scope, and If We Had More Time. Team: Qwen 2.0. Members: Juhi Vardhan (team leader) and Ram Charan. GitHub repository: pending confirmation at `github.com/paravastujuhivardhan-netizen/Hackday-IND06`. Deployment link: unavailable. The deck is prepared locally only; no repository push, visibility change, upload or submission occurred.

## Automatic source assessment · 19 December 2026 UTC

No automatic source was connected. The existing archive and manual importer remain offline.

- [NIST SMS Test Bed](https://www.nist.gov/laboratories/tools-instruments/smart-manufacturing-systems-sms-test-bed) documents public MTConnect access to CNC lab equipment. The published HTTPS host smstestbed.nist.gov failed local DNS resolution for both /vds/current and /vds/probe (curl error 6), including outside the restricted sandbox. The main www.nist.gov site returned HTTP 200. This is a local access finding, not evidence of permanent retirement. No HTTP response from the stream means no observed schema, device identities, timestamps or freshness. The [NIST general disclaimers](https://www.nist.gov/copyrights-disclaimers) do not by themselves establish stream-specific automated polling terms.
- [Memex identifies the public agent.mtconnect.org example as a simulator](https://memexoee.com/solutions/mtconnect/). [MachineMetrics](https://developers.machinemetrics.com/docs/data-and-apis/authentication/) requires company-scoped authorization. No authorized machine account was supplied. Aggregate output indexes do not qualify.
- Before enabling any connector, confirm permitted automated use, rate limits and the owner-approved endpoint. Validate the actual device schema and per-observation UTC timestamps across successive reads. Check unavailable flags and clock skew. A new response time alone does not imply fresh measurements. Present equipment data separately without inferring test outcomes or linking it to other datasets.

