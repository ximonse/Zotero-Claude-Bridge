import argparse
import json
import os
import sys

from search_core import (
    PDF_BACKEND,
    build_zotero_html,
    citation_search_documents,
    parse_citations,
    search_documents,
)

if hasattr(sys.stdout, "reconfigure"):
    sys.stdout.reconfigure(encoding="utf-8")
if hasattr(sys.stderr, "reconfigure"):
    sys.stderr.reconfigure(encoding="utf-8")


def parse_paths(args):
    paths = []
    if args.paths:
        for entry in args.paths:
            paths.extend(entry)
    if args.paths_file:
        with open(args.paths_file, "r", encoding="utf-8") as handle:
            for line in handle:
                line = line.strip()
                if line:
                    paths.append(line)
    if not paths and not sys.stdin.isatty():
        try:
            payload = json.load(sys.stdin)
            if isinstance(payload, dict) and "paths" in payload:
                paths.extend(payload.get("paths", []))
            elif isinstance(payload, list):
                paths.extend(payload)
        except Exception:
            pass
    return paths


def parse_citation_input(args):
    if args.citations_text:
        return parse_citations(args.citations_text)
    if args.citations_file:
        with open(args.citations_file, "r", encoding="utf-8") as handle:
            return parse_citations(handle.read())
    return []


def main():
    parser = argparse.ArgumentParser(description="Local PDF search for Zotero Bridge.")
    parser.add_argument("--paths", nargs="+", action="append", help="PDF paths (can be repeated)")
    parser.add_argument("--paths-file", help="Text file with one PDF path per line")
    parser.add_argument("--query", help="Boolean search query")
    parser.add_argument("--proximity-term1", help="First proximity term")
    parser.add_argument("--proximity-term2", help="Second proximity term")
    parser.add_argument("--proximity-distance", type=int, default=5, help="Max distance for proximity search")
    parser.add_argument("--context-before", type=int, default=1, help="Sentences before match")
    parser.add_argument("--context-after", type=int, default=1, help="Sentences after match")
    parser.add_argument("--citations-text", help="Raw citation text or Zotero HTML")
    parser.add_argument("--citations-file", help="File containing citations or Zotero HTML")
    parser.add_argument("--include-zotero-html", action="store_true", help="Include Zotero HTML in JSON output")
    parser.add_argument("--out-zotero-html", help="Write Zotero HTML to file")
    parser.add_argument("--out-json", help="Write JSON output to file")

    args = parser.parse_args()

    paths = parse_paths(args)
    if not paths:
        raise SystemExit("No PDF paths provided.")

    boolean_query = args.query
    proximity_term1 = args.proximity_term1
    proximity_term2 = args.proximity_term2
    citations = parse_citation_input(args)

    if not boolean_query and not (proximity_term1 and proximity_term2) and not citations:
        raise SystemExit("Provide --query, proximity terms, or citations.")

    results = []
    if boolean_query or (proximity_term1 and proximity_term2):
        results.extend(
            search_documents(
                paths,
                boolean_query=boolean_query,
                proximity_term1=proximity_term1,
                proximity_term2=proximity_term2,
                proximity_distance=args.proximity_distance,
                context_before=args.context_before,
                context_after=args.context_after,
            )
        )
    if citations:
        results.extend(
            citation_search_documents(
                paths,
                citations,
                context_before=args.context_before,
                context_after=args.context_after,
            )
        )

    payload = {
        "backend": PDF_BACKEND,
        "resultCount": len(results),
        "results": results,
    }

    if args.include_zotero_html or args.out_zotero_html:
        payload["zoteroHtml"] = build_zotero_html(results)

    if args.out_zotero_html:
        with open(args.out_zotero_html, "w", encoding="utf-8") as handle:
            handle.write(payload.get("zoteroHtml", ""))

    output = json.dumps(payload, ensure_ascii=False)

    if args.out_json:
        with open(args.out_json, "w", encoding="utf-8") as handle:
            handle.write(output)
    else:
        sys.stdout.write(output)


if __name__ == "__main__":
    main()
