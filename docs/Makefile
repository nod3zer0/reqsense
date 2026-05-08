# ReqSense AI - Documentation Makefile
# PV258 - Software Requirements Engineering

.PHONY: all help pdf analyze clean

# Default target
all: pdf

help:
	@echo "Available targets:"
	@echo "  make pdf     - Generate PDF report from final-summary-report.md"
	@echo "  make analyze - Run requirements analysis statistics generator"
	@echo "  make clean   - Remove generated files"

# Generate PDF from markdown
pdf: final-summary-report.pdf

final-summary-report.pdf: final-summary-report.md
	pandoc $< -o $@ --pdf-engine=pdflatex

# Run the analysis results statistics generator
analyze:
	python3 analyze_results.py

# Clean generated files
clean:
	rm -f final-summary-report.pdf
	rm -f statistics.json
