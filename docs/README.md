# ReqSense AI — Documentation

This folder contains the public documentation for ReqSense AI. Private course
material (other teams' requirement corpora and the resulting per-team analysis
outputs) was removed before publication; this folder only retains material
about the ReqSense platform itself.

## Files

- **final-summary-report.md** — final project report. The sections describing
  the evaluation on other teams' requirement corpora were removed before
  publication; the retained sections describe the platform, the IEEE 29148
  analysis framework, the self-analysis of ReqSense AI's own SRS, and the
  discussion of where generative AI helps and where it does not.
- **reqsense-self-analysis.md** — result of running ReqSense AI on its own
  SRS (110 requirements). This is the only analysis corpus retained, as it
  was produced from the team's own specification and contains no third-party
  material.
- **analyze_results.py** — script that parses a ReqSense-style analysis
  results markdown file and prints aggregate statistics (score distribution,
  most common violation categories).

## Usage

```bash
# Aggregate statistics for the retained self-analysis
python3 analyze_results.py

# Regenerate the PDF report (requires pandoc with a LaTeX engine)
make pdf
```

## Structure

```
docs/
├── final-summary-report.md      # Final report (public sections only)
├── reqsense-self-analysis.md    # ReqSense AI self-analysis corpus
├── analyze_results.py           # Statistics generator
├── Makefile                     # Build automation
├── adr/                         # Architecture decision records
└── README.md                    # This file
```
