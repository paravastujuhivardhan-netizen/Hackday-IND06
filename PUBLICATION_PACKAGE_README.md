# Traceworks IND06 local publication package

This package contains the reviewable application source and documentation for local publication review.

Excluded deliberately:

- `data.js` and `cip-local.js`, which are generated data bundles.
- `raw/`, including SECOM files and CiP-DMD-derived local material.
- `submission/`, `.deck/`, browser smoke pages, and temporary outputs.
- Git metadata, credentials, personal files, and downloaded source archives.

## Run gap

The package is source-complete but data-free. Opening `index.html` directly will not render the SECOM record view because `data.js` is intentionally absent. A reviewer must obtain the authorized SECOM archive separately and run `prepare.py` to generate that local bundle. The manual-import workflow remains available in the source, but it requires a user-provided TW1 snapshot. The CiP-DMD trace view requires the three locally authorized metadata files and `prepare-cip.cjs`, and those files are excluded because redistribution terms remain unconfirmed.

The included tests are source-level tests. Data-backed tests require the excluded local inputs and are therefore not expected to pass in this package without those files. No network endpoint, upload, deployment, repository push, visibility change, or submission is performed by this package.

## Attribution and limits

SECOM attribution and CC BY 4.0 terms are documented in the project README and `LICENSE.md`. CiP-DMD attribution is retained in the project README, while the dataset remains excluded. CiP-DMD is a learning-factory experiment with unresolved population differences. QC statuses are source-provided and have not been independently verified. Groove diameter remains excluded from ranked comparisons because its source values conflict with the README bounds and no conversion is justified.

Team: Qwen 2.0. Members: Juhi Vardhan (team leader) and Ram Charan. GitHub repository: `github.com/paravastujuhivardhan-netizen/Hackday-IND06`, pending publication by the user. Deployment link: unavailable.
