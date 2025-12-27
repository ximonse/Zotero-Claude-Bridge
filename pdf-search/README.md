# PDF Search (headless)

This is a headless extraction/search module copied from the_pdf_extractor.
It supports boolean, proximity, and citation search and can emit Zotero HTML.

## Requirements
- Python 3
- `pip install pymupdf` (recommended) or `pip install pdfminer.six`

## CLI usage

Boolean search:
python search_cli.py --paths C:\path\file1.pdf C:\path\file2.pdf --query '"learning" AND method'

Proximity search:
python search_cli.py --paths C:\path\file.pdf --proximity-term1 alpha --proximity-term2 beta --proximity-distance 5

Citation search from file:
python search_cli.py --paths-file paths.txt --citations-file citations.txt --include-zotero-html

Outputs:
- JSON to stdout (or --out-json)
- Zotero HTML in JSON (optional) and/or --out-zotero-html
