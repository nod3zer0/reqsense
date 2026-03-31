# P1: Review of Existing AI-Based Software Requirements Engineering Platforms

## 1. Introduction

This review examines existing platforms that integrate artificial intelligence into the software requirements engineering (RE) process. The goal is to identify current capabilities, common approaches, and gaps in the market that can inform the design of our platform, ReqSense AI. We focus on tools that address requirements quality analysis, ambiguity detection, consistency checking, and traceability — areas aligned with IEEE 29148 quality standards.

## 2. Reviewed Platforms

### 2.1 IBM Engineering Requirements Quality Assistant (RQA)

IBM RQA is an enterprise tool powered by IBM Watson NLP, integrated into IBM DOORS Next. It detects 10 categories of quality issues in requirements, including ambiguous language, passive voice, missing actors, compound requirements, and escape clauses. Each requirement receives a quality score (1–100) based on criteria aligned with the INCOSE Guide for Writing Requirements. The tool provides real-time coaching as requirements are authored.

- **Strengths:** Industry-proven, standards-aligned (INCOSE), real-time feedback during authoring.
- **Limitations:** Locked into the IBM ecosystem, expensive enterprise licensing, limited to predefined quality issue categories.

### 2.2 QVscribe (QRA Corp)

QVscribe is a plugin-based quality analyzer that works within MS Word, Excel, IBM DOORS, and Jama. It uses NLP to score requirements across 8 quality measures: imperatives, options, weaknesses, vagueness, subjectiveness, continuances, directives, and negative imperatives. It provides color-coded inline feedback and AI-assisted (mostly combination of rules + NLP) rewrite suggestions.

- **Strengths:** Integrates into existing authoring tools, customizable analysis rules, EARS/INCOSE compliance checking.
- **Limitations:** Primarily a quality checker — does not manage the full RE lifecycle. Requires a host application.

### 2.3 Jama Connect Advisor

Jama Connect is a leading requirements management platform. Its AI Advisor module provides NLP-powered guided authoring, multi-statement analysis against INCOSE rules and EARS notation, AI-generated test cases (experimental / evolving feature) from requirements, and review comment analysis. It features "Live Traceability" for maintaining links between artifacts.

- **Strengths:** Market leader in requirements management, strong traceability support, EARS and INCOSE compliance.
- **Limitations:** Expensive, cloud-only for AI features, proprietary.

### 2.4 Visure Requirements ALM (Crew-AI)

Visure is an end-to-end ALM tool targeting safety-critical industries (aerospace, automotive, medical). Its AI-powered assistants feature assembles a virtual team of AI agents covering the entire RE lifecycle — from extracting requirements from unstructured documents to automated traceability link creation, inconsistency detection, and predictive risk analytics.

- **Strengths:** Full lifecycle coverage, strong in regulated industries, AI-driven traceability.
- **Limitations:** Complex tool with a steep learning curve, enterprise pricing.

### 2.5 Copilot4DevOps (Modern Requirements)

Built as an Azure DevOps add-on, Copilot4DevOps uses AI to convert minimal raw input into use cases, test cases, Gherkin scenarios, and user stories. It also performs automated gap and compliance checks and provides an AI chatbot for querying requirements in natural language.

- **Strengths:** Seamless Azure DevOps integration, broad feature set, claims up to 90% reduction in manual effort.
- **Limitations:** Locked to the Microsoft/Azure DevOps ecosystem.

### 2.6 NALABS (Open-Source)

NALABS is a Python-based open-source tool that detects "bad smells" in natural language requirements. It checks for ambiguous words, calculates readability scores (Flesch Reading Ease), measures subjectivity, and verifies keyword presence. It reads from Excel and outputs annotated results.

- **Strengths:** Free, open-source (MIT), simple to use, used in academic research.
- **Limitations:** Rule-based (no ML/LLM), limited to predefined smell patterns, basic NLP techniques.

### 2.7 ALICE (Academic Prototype)

ALICE (Automated Logic for Identifying Contradictions in Engineering) is a research prototype that combines formal logic with LLMs for automated contradiction detection in requirements. It uses a decision tree model addressing 7 critical questions about contradiction presence and type. It detects 60% of all contradictions in the evaluated dataset, significantly outperforming LLM-only approaches.

- **Strengths:** Hybrid formal logic + LLM approach, modular, academically rigorous.
- **Limitations:** Research prototype only, focused solely on contradiction detection.

## 3. Comparison

| Feature | IBM RQA | QVscribe | Jama | Visure | Copilot4DevOps | NALABS | ALICE |
|---|---|---|---|---|---|---|---|
| Ambiguity detection | Yes | Yes | Yes | Yes | Limited | Yes | No |
| Consistency checking | Partial | No | Limited | Yes | Yes | No | Yes |
| Traceability | No | No | Yes | Yes | Yes | No | No |
| Quality scoring | Composite score (1–100) | Multiple metrics | Yes | Limited | No | Readability-based | No |
| Standards (IEEE/INCOSE/EARS) | INCOSE-aligned | EARS, INCOSE | EARS, INCOSE | Partial | No | No | No |
| Rewrite suggestions | Yes | Yes | Yes | Limited | Yes | No | No |
| Bulk document analysis | Yes | Yes | Yes | Yes | Yes | Yes | No |
| Pricing | Enterprise | Commercial | Enterprise | Enterprise | Commercial | Free (open-source) | Research prototype |
| AI approach | NLP (Watson) | NLP + rules | NLP + LLM | LLM-assisted | LLM | Rule-based NLP | Logic + LLM |

## 4. Key Findings and Implications for ReqSense AI

Based on this review, we identify the following insights for our platform:

1. **Gap in accessible tooling.** Commercial platforms (IBM RQA, QVscribe, Jama) offer mature quality analysis but are expensive and locked into proprietary ecosystems. Open-source alternatives (NALABS) mostly rely on rule-based or limited NLP approaches. There is a clear opportunity for a modern, LLM-powered, freely accessible quality analysis tool.

2. **Standards alignment is critical.** The most successful tools align their analysis with established standards (IEEE 29148, INCOSE, EARS). ReqSense AI should structure its quality analysis around IEEE 29148 criteria.

3. **Quality scoring is expected.** Users expect a quantitative quality score per requirement, along with specific, actionable feedback. Most commercial tools provide this.

4. **Bulk analysis is a must.** All mature tools support analyzing entire specifications, not just individual requirements. ReqSense AI must support document upload and batch processing.

5. **Rewrite suggestions add value.** Tools like QVscribe and IBM RQA that suggest improved formulations are perceived as more useful than those that only flag problems.

6. **Hybrid approaches outperform pure LLM.** The ALICE study shows that combining structured methods with LLMs yields better results than LLMs alone, particularly for consistency checking. This is worth exploring in our implementation.

