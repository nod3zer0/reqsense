---
title: "Final Summary Report: ReqSense AI - AI-Based Requirements Engineering Platform"
course: "PV258 - Software Requirements Engineering"
date: "May 2026"
author: "Matěj Šmida, David Skřeček, René Češka"
documentclass: article
fontsize: 11pt
geometry: margin=1in
toc: true
numbersections: true
colorlinks: true
linkcolor: blue
urlcolor: blue
citecolor: blue
---


# Final Summary Report: ReqSense AI - AI-Based Requirements Engineering Platform

---

## Executive Summary

This report presents the final evaluation of ReqSense AI, an AI-powered platform for analyzing software requirements specifications (SRS) against IEEE 29148 quality standards. To evaluate the platform end to end, we performed "dogfooding": the platform was applied to its own software requirements specification (110 requirements), which is the evaluation corpus retained in this public repository (see `reqsense-self-analysis.md`).

**Key Findings:**
- Our own SRS scored **86.9/100** average (110 requirements), with 90% of requirements scoring 80+
- Most common violations found in our own SRS: passive voice (5 occurrences), the weasel words "any" and "modern", and the vague term "etc."
- AI excels at structural checks and pattern detection but cannot replace human domain expertise

---

## Introduction

### Purpose

Software Requirements Engineering is foundational to successful system development. Poor-quality requirements lead to scope creep, budget overruns, and failed projects. The IEEE 29148 standard provides guidelines for writing clear, unambiguous, verifiable requirements, but manual review is time-consuming and error-prone.

ReqSense AI addresses this challenge by leveraging generative AI to automate requirements quality analysis, providing instant feedback on ambiguity, consistency, traceability, and offering concrete rewrite suggestions.

### AI-Assisted Document Creation

AI was used during the creation of this report for the following tasks:

- **Formatting:** Applying consistent markdown structure and LaTeX metadata
- **Brainstorming:** Identifying relevant sections and metrics for analysis
- **Sanity Checks:** Validating calculations and checking logical consistency
- **Image Generation:** Creating ASCII diagrams and visualizations

Human contributions included organizing data, writing narrative paragraphs, developing data processing scripts, and making editorial decisions throughout the document.

### Platform Overview

ReqSense AI provides the following core functions:

| Function | Description |
|----------|-------------|
| Single Requirement Analysis | Instant quality scoring and feedback for individual requirements |
| Batch Document Analysis | Process entire SRS documents with dashboard visualization |
| Requirements Generation | Convert unstructured stakeholder needs into IEEE-compliant requirements |
| Test Case Generation | Produce Gherkin (Given-When-Then) test cases from requirements |
| FR/NFR Classification | Automatically categorize requirements as functional or non-functional |
| EARS Notation Check | Validate conformance to Event-Driven, State-Driven, and other EARS patterns |
| Contradiction Detection | Identify conflicting requirements within a specification |
| MoSCoW Prioritization | Assign Must/Should/Could/Won't priorities with justification |
| Effort Estimation | Provide story point estimates using Fibonacci scale |

---

## Methodology

### Analysis Framework

Each requirement was evaluated against IEEE 29148 criteria:

1. **Ambiguity** - Detection of vague terms, undefined concepts, subjective language
2. **Consistency** - Verification against other requirements and constraints
3. **Traceability** - Assessment of upstream/downstream linkages
4. **Verifiability** - Evaluation of measurable criteria presence
5. **Quality Score** - Composite score (0-100) based on above factors

---

## Results

### Self-Analysis: ReqSense AI Platform SRS

**Overview:** 110 requirements from our own platform specification (`reqsense-self-analysis.md`)

| Metric | Value |
|--------|-------|
| Average Quality Score | **86.9/100** |
| Lowest Score | 60/100 |
| Highest Score | 95/100 |
| Median Score | 90/100 |
| Requirements Scoring 80+ | 99 (90.0%) |
| Requirements Scoring 60-80 | 11 (10.0%) |

**Issues AI Identified in Our SRS:**

| Category | Count | Examples |
|----------|-------|----------|
| Passive Voice | 5 | "shall be provided", "must be validated" |
| Weasel Word: any | 3 | "any other", "any time" |
| Weasel Word: modern | 2 | "modern web browsers" |
| Vague Term: etc. | 2 | ambiguous shorthand |
| Weasel Word: appropriate | 2 | undefined suitability |
| Compound Requirement | 1 | multiple constraints merged |
| Weasel Word: quickly | 1 | undefined speed |
| Weasel Word: automatically | 1 | unqualified claim |

**Reflection:** Despite achieving a high average score (86.9), AI analysis revealed subtle issues we had missed during manual review, demonstrating the value of automated second-pass analysis even for experienced requirements engineers.

---

## Discussion

### Opportunities: Where Generative AI Excels

Based on our analysis, generative AI demonstrates particular strength in:

**1. Structural Pattern Detection**
- Immediate identification of missing "shall" keywords
- Detection of grammar errors and formatting inconsistencies
- Consistency enforcement across document sections

**2. Weasel Word Identification**
- Flags vague adverbs/adjectives ("efficiently", "comprehensive", "fast")
- Provides context-aware replacement suggestions
- Achieves ~90% accuracy on known pattern matching

**3. Format Standardization**
- Enforces IEEE 29148 conventions consistently
- Ensures requirement ID naming patterns
- Validates JSON/schema output structures

**4. Instant Rewrite Generation**
- Produces concrete alternatives with measurable metrics
- Provides multiple rewrite options for comparison
- Reduces time from problem identification to solution

### Limitations: Critical Boundaries

Our evaluation also revealed important limitations:

**1. Lack of Business Context**
AI can flag "more efficiently" as vague but cannot invent the correct business metric. For example:
- AI suggests: "reduce processing time by X%"
- Human expert determines: "X = 20% based on current baseline of 5 minutes"

**2. High-Level Architectural Awareness**
AI analyzes requirements in isolation or small groups, missing:
- Systemic design flaws spanning multiple components
- Cascading impacts of architectural decisions
- Emergent properties from requirement interactions

**3. Hallucination Risk**
AI may suggest:
- Non-existent protocols or standards
- Technically infeasible implementations
- Incorrect regulatory references

**Mitigation:** Always validate AI suggestions against authoritative sources.

**4. Subjective Quality Judgments**
Terms like "user-friendly" and "intuitive" remain difficult to quantify without:
- User research data
- Usability testing results
- Established benchmarks

### The Human-in-the-Loop Imperative

Our findings support a hybrid approach:

```
+---------------------------------------------------------+
|             Requirements Engineering Workflow           |
+---------------------------------------------------------+
|                                                         |
|  +-------------+    +------------+                      |
|  |   Draft     |--> |    AI      |  Fast,               |
|  | Requirements|    |  Analysis  |  Scalable            |
|  +-------------+    +------------+                      |
|                          |                              |
|                    Issues Flagged                       |
|                          |                              |
|  +------------+     +------------+                      |
|  |   Final    | <-- |   Human    |  Context,            |
|  | Approval   |     |  Review    |  Judgment            |
|  +------------+     +------------+                      |
|                                                         |
+---------------------------------------------------------+
```

**Key Insight:** AI handles syntax and surface semantics; humans handle meaning and business context.

---

## Conclusions

### Summary of Findings

1. **Self-Analysis Value:** Automated second-pass review found issues that manual review had missed in our own specification, which averaged 86.9/100 (passive voice, vague quantifiers such as "any").

2. **AI Effectiveness:** ReqSense AI identified the structural and semantic violations in the analyzed document (110 requirements).

3. **Common Patterns:** In our own SRS, passive voice and weasel words ("any", "modern", "automatically") were the most frequent violation categories.

4. **Self-Improvement:** The self-analysis discovered issues we had missed during manual review, such as undefined "modern web browsers" and ambiguous "etc." usage.

### Impact and Value Proposition

ReqSense AI delivers value by:

- **Reducing Review Time:** Automated first-pass analysis saves hours of manual review
- **Improving Consistency:** Enforces standards uniformly across large documents
- **Educational Support:** Helps students learn IEEE 29148 conventions through instant feedback
- **Risk Mitigation:** Catches issues early before they propagate to design and implementation

### Future Work

Recommended enhancements:

1. **Tool Integration:** Connect with Jira, DOORS, and other requirements management platforms
2. **Custom Metric Configuration:** Allow teams to define domain-specific quality thresholds
3. **Collaboration Features:** Real-time multi-user editing with AI-assisted conflict resolution
4. **Learning from Corrections:** Improve suggestions based on team acceptance/rejection patterns

---

## Appendix A: Detailed Statistics

### Score Distribution Histogram

\begin{table}[h]
\centering
\caption{Score Distribution (ReqSense AI Self-Analysis)}
\label{tab:score-distribution}
\begin{tabular}{l c}
\hline
\textbf{Score Range} & \textbf{ReqSense Self} \\
\hline
0-20   & 0\%    \\
20-40  & 0\%    \\
40-60  & 0\%    \\
60-80  & 10.0\% \\
80-100 & 90.0\% \\
\hline
\end{tabular}
\end{table}


### Most Common Violation Phrases (Self-Analysis)

| # | Phrase/Pattern | Occurrences |
|---|----------------|-------------|
| 1 | Passive voice constructions | 5 |
| 2 | any (vague quantifier) | 3 |
| 3 | modern (undefined baseline) | 2 |
| 4 | such as / etc. (vague terms) | 2 |
| 5 | appropriate (undefined suitability) | 2 |
| 6 | Compound requirement | 1 |
| 7 | quickly (undefined speed) | 1 |
| 8 | automatically (unqualified claim) | 1 |
| 9 | should (instead of shall) | 1 |
| 10 | must (instead of shall) | 1 |

