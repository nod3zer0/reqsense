#!/usr/bin/env python3
"""
ReqSense AI - Analysis Results Statistics Generator

Parses a ReqSense-style analysis results markdown file and prints aggregate
statistics (score distribution, most common violation categories).
"""

import os
import re
import json
from pathlib import Path
from collections import defaultdict


def parse_analysis_file(filepath):
    """Parse a single analysis results markdown file."""
    requirements = []

    with open(filepath, 'r', encoding='utf-8') as f:
        content = f.read()

    # Split by requirement sections
    sections = re.split(r'\n## Requirement \d+\n', content)

    for section in sections[1:]:  # Skip header before first requirement
        req = {}

        # Extract original text
        orig_match = re.search(r'\*\*Original:\*\*(.+?)(?=\*\*Quality Score:|\*\*Ambiguity)', section, re.DOTALL)
        if orig_match:
            req['original'] = orig_match.group(1).strip()

        # Extract quality score
        score_match = re.search(r'\*\*Quality Score:\*\*\s*(\d+)/100', section)
        if score_match:
            req['score'] = int(score_match.group(1))

        # Extract ambiguity issues
        ambiguity_match = re.search(r'### Ambiguity Issues\n(.*?)(?=### Consistency|### Traceability|$)', section, re.DOTALL)
        if ambiguity_match:
            req['ambiguity'] = ambiguity_match.group(1).strip()

        # Extract consistency feedback
        consistency_match = re.search(r'### Consistency\n(.*?)(?=### Traceability|### Suggested Rewrite|$)', section, re.DOTALL)
        if consistency_match:
            req['consistency'] = consistency_match.group(1).strip()

        # Extract traceability
        traceability_match = re.search(r'### Traceability\n(.*?)(?=### Suggested Rewrite|---|$)', section, re.DOTALL)
        if traceability_match:
            req['traceability'] = traceability_match.group(1).strip()

        # Extract suggested rewrite
        rewrite_match = re.search(r'### Suggested Rewrite\n(.*?)(?=---|$)', section, re.DOTALL)
        if rewrite_match:
            req['rewrite'] = rewrite_match.group(1).strip()

        if req.get('original') and req.get('score'):
            requirements.append(req)

    return requirements


def analyze_violations(requirements):
    """Analyze common violation patterns in requirements."""
    violations = defaultdict(int)
    weasel_words = [
        'efficiently', 'flawlessly', 'comprehensive', 'various', 'fast', 'quickly',
        'seamlessly', 'intuitively', 'automatically', 'easily', 'effectively',
        'robust', 'scalable', 'flexible', 'modern', 'real-time', 'as fast as possible',
        'more efficiently', 'concise', 'some', 'any', 'appropriate', 'relevant'
    ]
    vague_terms = [
        'undefined', 'unspecified', 'depending on', 'etc.', 'such as', 'for example',
        'and any other', 'or similar', 'including but not limited to'
    ]

    modal_issues = {
        'should': 0,
        'must': 0,
        'will': 0,
        'may': 0,
        'might': 0
    }

    passive_voice_patterns = [
        r'shall be \w+ed',
        r'must be \w+ed',
        r'will be \w+ed',
        r'is \w+ed',
        r'are \w+ed',
        r'there shall be',
        r'it shall be possible'
    ]

    compound_patterns = [
        r'shall (?:collect|process|visualize|create|manage|support).*?(?:and|,)',
    ]

    for req in requirements:
        text = req.get('original', '').lower()

        # Check for weasel words
        for word in weasel_words:
            if word in text:
                violations[f'Weasel Word: {word}'] += 1

        # Check for vague terms
        for term in vague_terms:
            if term in text:
                violations[f'Vague Term: {term}'] += 1

        # Check modals
        for modal in modal_issues.keys():
            count = len(re.findall(rf'\b{modal}\b', text))
            if modal == 'should' and count > 0:
                modal_issues['should'] += count
            elif modal == 'must' and count > 0:
                modal_issues['must'] += count
            elif modal == 'will' and count > 0:
                modal_issues['will'] += count

        # Check passive voice
        for pattern in passive_voice_patterns:
            if re.search(pattern, text):
                violations['Passive Voice'] += 1
                break

        # Check compound requirements (multiple verbs)
        verbs = re.findall(r'shall\s+(\w+)', text)
        if len(verbs) >= 2:
            violations['Compound Requirement'] += 1

    # Add modal counts to violations
    for modal, count in modal_issues.items():
        if count > 0:
            violations[f'Wrong Modal: {modal}'] = count

    return dict(violations)


def process_directory(directory):
    """Process all analysis files in a directory."""
    all_requirements = []
    dir_path = Path(directory)

    if not dir_path.exists():
        print(f"Directory not found: {directory}")
        return [], {}

    # Find all .md files in the directory (including subdirectories)
    md_files = list(dir_path.glob('*.md'))  # Files directly in the directory
    for subdir in dir_path.iterdir():
        if subdir.is_dir():
            md_files.extend(subdir.glob('*.md'))  # Files in subdirectories

    print(f"\nProcessing directory: {directory}")
    print(f"Found {len(md_files)} markdown files")

    for md_file in md_files:
        filename = md_file.name
        # Match analysis result files (named like 1.md, 2.md, or containing analysis-results/pv258)
        is_match = (
            'analysis-results' in filename.lower() or
            'pv258' in filename.lower() or
            re.match(r'^\d+\.md$', filename)  # Files named like 1.md, 2.md, etc.
        )
        if is_match:
            print(f"  Parsing: {filename}")
            try:
                reqs = parse_analysis_file(md_file)
                all_requirements.extend(reqs)
                print(f"    -> Found {len(reqs)} requirements")
            except Exception as e:
                print(f"    -> Error: {e}")

    # Analyze violations
    violations = analyze_violations(all_requirements)

    return all_requirements, violations


def generate_statistics(requirements, violations):
    """Generate comprehensive statistics from parsed requirements."""
    if not requirements:
        return {}

    scores = [req['score'] for req in requirements]

    stats = {
        'total_requirements': len(requirements),
        'score_stats': {
            'average': sum(scores) / len(scores),
            'min': min(scores),
            'max': max(scores),
            'median': sorted(scores)[len(scores) // 2]
        },
        'score_distribution': {
            '0-20': len([s for s in scores if s < 20]),
            '20-40': len([s for s in scores if 20 <= s < 40]),
            '40-60': len([s for s in scores if 40 <= s < 60]),
            '60-80': len([s for s in scores if 60 <= s < 80]),
            '80-100': len([s for s in scores if s >= 80])
        },
        'violations': violations
    }

    return stats


def print_table(headers, rows):
    """Print a formatted table."""
    # Calculate column widths
    col_widths = [len(h) for h in headers]
    for row in rows:
        for i, cell in enumerate(row):
            col_widths[i] = max(col_widths[i], len(str(cell)))

    # Print header
    header_line = " | ".join(h.ljust(col_widths[i]) for i, h in enumerate(headers))
    print(header_line)
    print("-" * len(header_line))

    # Print rows
    for row in rows:
        print(" | ".join(str(cell).ljust(col_widths[i]) for i, cell in enumerate(row)))


def main():
    base_dir = Path(__file__).parent

    # Only the ReqSense AI self-analysis corpus is retained for publication.
    # Third-party requirement corpora were removed before the public release.
    domains = {
        'ReqSense AI Self (reqsense-self-analysis.md)': base_dir / 'reqsense-self-analysis.md'
    }

    all_stats = {}

    print("=" * 70)
    print("ReqSense AI - Requirements Analysis Statistics")
    print("=" * 70)

    for domain_name, domain_path in domains.items():
        if domain_path.is_file():
            # Single file
            reqs = parse_analysis_file(domain_path)
            violations = analyze_violations(reqs)
        else:
            # Directory
            reqs, violations = process_directory(domain_path)

        stats = generate_statistics(reqs, violations)
        all_stats[domain_name] = stats

        print(f"\n{'=' * 70}")
        print(f"Domain: {domain_name}")
        print(f"{'=' * 70}")

        if stats:
            print(f"\nTotal Requirements: {stats['total_requirements']}")
            print(f"\nScore Statistics:")
            print(f"  Average: {stats['score_stats']['average']:.1f}/100")
            print(f"  Min: {stats['score_stats']['min']}/100")
            print(f"  Max: {stats['score_stats']['max']}/100")
            print(f"  Median: {stats['score_stats']['median']}/100")

            print(f"\nScore Distribution:")
            for range_name, count in stats['score_distribution'].items():
                pct = (count / stats['total_requirements']) * 100
                print(f"  {range_name}: {count} ({pct:.1f}%)")

            if stats['violations']:
                print(f"\nTop Violations:")
                sorted_violations = sorted(stats['violations'].items(), key=lambda x: x[1], reverse=True)[:10]
                for violation, count in sorted_violations:
                    print(f"  {violation}: {count}")
        else:
            print("No requirements found.")

    # Generate combined report
    print(f"\n{'=' * 70}")
    print("COMBINED STATISTICS")
    print(f"{'=' * 70}")

    total_reqs = sum(s['total_requirements'] for s in all_stats.values() if s)
    total_scores = []
    for domain, stats in all_stats.items():
        if stats and 'requirements' in domain.lower():
            pass  # We don't have raw scores stored, just stats

    print(f"\nTotal Requirements Analyzed: {total_reqs}")

    # Generate CSV output
    csv_output = []
    csv_output.append(['Domain', 'Total Requirements', 'Average Score', 'Min Score', 'Max Score', 'Median Score'])

    for domain_name, stats in all_stats.items():
        if stats:
            csv_output.append([
                domain_name,
                stats['total_requirements'],
                f"{stats['score_stats']['average']:.1f}",
                stats['score_stats']['min'],
                stats['score_stats']['max'],
                stats['score_stats']['median']
            ])

    print("\n\nCSV Output (for spreadsheet import):")
    print("-" * 70)
    for row in csv_output:
        print(','.join(str(c) for c in row))

    # Save detailed JSON output
    json_output = {}
    for domain_name, stats in all_stats.items():
        if stats:
            json_output[domain_name] = {
                'total_requirements': stats['total_requirements'],
                'average_score': stats['score_stats']['average'],
                'min_score': stats['score_stats']['min'],
                'max_score': stats['score_stats']['max'],
                'median_score': stats['score_stats']['median'],
                'score_distribution': stats['score_distribution'],
                'top_violations': dict(sorted(stats['violations'].items(), key=lambda x: x[1], reverse=True)[:10])
            }

    with open(base_dir / 'statistics.json', 'w', encoding='utf-8') as f:
        json.dump(json_output, f, indent=2, ensure_ascii=False)

    print(f"\n\nDetailed statistics saved to: statistics.json")


if __name__ == '__main__':
    main()
