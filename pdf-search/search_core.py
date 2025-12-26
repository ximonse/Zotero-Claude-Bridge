import io
import os
import re
import time
import unicodedata
from difflib import SequenceMatcher

# Try PyMuPDF first (fast), fallback to pdfminer
try:
    import fitz  # PyMuPDF
    PDF_BACKEND = "pymupdf"
except Exception:
    PDF_BACKEND = "pdfminer"
    from pdfminer.high_level import extract_text
    from pdfminer.layout import LAParams
    from pdfminer.pdfpage import PDFPage


def cleanup_hyphenation(text):
    if not text:
        return ""
    text = re.sub(r"(\w)-\s+(\w)", r"\1\2", text)
    text = re.sub(r"[\r\n]+", " ", text)
    return text


def split_into_sentences(text):
    if not text:
        return []
    parts = re.split(r"([.!?])\s+(?=[A-Z])", text)
    result = []
    i = 0
    while i < len(parts):
        if i + 1 < len(parts) and parts[i + 1] in ".!?":
            result.append(parts[i] + parts[i + 1])
            i += 2
        else:
            if parts[i].strip():
                result.append(parts[i])
            i += 1
    return [s.strip() for s in result if s.strip()]


def get_context_sentences(sentences, match_index, num_before, num_after):
    start_idx = max(0, match_index - num_before)
    prev_sentences = sentences[start_idx:match_index] if match_index > 0 else []
    end_idx = min(len(sentences), match_index + 1 + num_after)
    next_sentences = sentences[match_index + 1:end_idx] if match_index < len(sentences) - 1 else []
    return prev_sentences, next_sentences


def normalize_for_fuzzy_match(text):
    if not text:
        return ""
    normalized = unicodedata.normalize("NFKC", text)
    normalized = normalized.replace("\u00ad", "")
    normalized = re.sub(r"[\u2010\u2011\u2012\u2013\u2014\u2015]", "-", normalized)
    normalized = re.sub(r"(?<=\w)-(?=\w)", "", normalized)
    normalized = re.sub(r"[\u2018\u2019\u201c\u201d\"']", "", normalized)
    normalized = re.sub(r"[^\w]+", " ", normalized, flags=re.UNICODE)
    normalized = re.sub(r"\s+", " ", normalized).strip().lower()
    return normalized


def fuzzy_phrase_match(phrase, sentence):
    phrase_norm = normalize_for_fuzzy_match(phrase)
    sentence_norm = normalize_for_fuzzy_match(sentence)
    if not phrase_norm or not sentence_norm:
        return 0.0
    return SequenceMatcher(None, phrase_norm, sentence_norm).ratio()


def extract_text_with_pages(pdf_path):
    text_by_page = {}
    if PDF_BACKEND == "pymupdf":
        doc = fitz.open(pdf_path)
        for page_num in range(len(doc)):
            page = doc[page_num]
            text = cleanup_hyphenation(page.get_text())
            text_by_page[page_num + 1] = text
        doc.close()
    else:
        with open(pdf_path, "rb") as file:
            for page_num, page in enumerate(PDFPage.get_pages(file), 1):
                output = io.StringIO()
                laparams = LAParams()
                from pdfminer.converter import TextConverter
                from pdfminer.pdfinterp import PDFResourceManager, PDFPageInterpreter
                resource_manager = PDFResourceManager()
                device = TextConverter(resource_manager, output, laparams=laparams)
                interpreter = PDFPageInterpreter(resource_manager, device)
                interpreter.process_page(page)
                text = cleanup_hyphenation(output.getvalue())
                text_by_page[page_num] = text
                device.close()
                output.close()
    return text_by_page


def parse_boolean_query(query):
    if not query:
        return {"expression": None}

    def extract_quotes(text):
        quotes = []
        pattern = r"\"([^\"]*)\""
        matches = list(re.finditer(pattern, text))
        new_text = text
        for i, match in enumerate(matches):
            placeholder = f"__QUOTE_{i}__"
            quotes.append(match.group(1))
            new_text = new_text.replace(match.group(0), placeholder)
        return new_text, quotes

    processed_query, quoted_phrases = extract_quotes(query)

    def parse_expression(expr):
        if "AND" not in expr and "OR" not in expr and "NOT" in expr:
            parts = expr.split("NOT", 1)
            left = parts[0].strip()
            right = parts[1].strip() if len(parts) > 1 else None
            if left and left.startswith("__QUOTE_") and left.endswith("__"):
                idx = int(left[8:-2])
                left = quoted_phrases[idx]
            if right and right.startswith("__QUOTE_") and right.endswith("__"):
                idx = int(right[8:-2])
                right = quoted_phrases[idx]
            return {"op": "NOT", "left": left if left else None, "right": right if right else None}

        if "AND" not in expr and "OR" not in expr and "NOT" not in expr:
            if expr.startswith("__QUOTE_") and expr.endswith("__"):
                idx = int(expr[8:-2])
                return {"term": quoted_phrases[idx], "is_quoted": True}
            return {"term": expr, "is_quoted": False}

        if "AND" in expr:
            parts = expr.split("AND", 1)
            left = parts[0].strip()
            right = parts[1].strip() if len(parts) > 1 else None
            return {"op": "AND", "left": parse_expression(left) if left else None, "right": parse_expression(right) if right else None}

        if "OR" in expr:
            parts = expr.split("OR", 1)
            left = parts[0].strip()
            right = parts[1].strip() if len(parts) > 1 else None
            return {"op": "OR", "left": parse_expression(left) if left else None, "right": parse_expression(right) if right else None}

        return {"expression": None}

    parsed_exprs = []

    def handle_parentheses(text):
        pattern = r"\(([^()]*)\)"
        match = re.search(pattern, text)
        if not match:
            return parse_expression(text)
        inner_expr = match.group(1)
        placeholder = f"__EXPR_{len(parsed_exprs)}__"
        parsed_exprs.append(parse_expression(inner_expr))
        new_text = text.replace(f"({inner_expr})", placeholder)
        return handle_parentheses(new_text)

    expression = handle_parentheses(processed_query)

    def replace_expr_placeholders(expr):
        if not expr:
            return None
        if "term" in expr:
            term = expr["term"]
            if isinstance(term, str) and term.startswith("__EXPR_") and term.endswith("__"):
                idx = int(term[7:-2])
                return parsed_exprs[idx]
            return expr
        if "op" in expr:
            expr["left"] = replace_expr_placeholders(expr["left"])
            expr["right"] = replace_expr_placeholders(expr["right"])
        return expr

    expression = replace_expr_placeholders(expression)

    return {"expression": expression, "quoted_phrases": quoted_phrases}


def check_boolean_match(sentence, query_parts, fuzzy_phrase_ratio=None):
    if "expression" not in query_parts or not query_parts["expression"]:
        return False, []

    def evaluate_expression(expr, sentence_text):
        if "term" in expr:
            term = expr["term"]
            is_quoted = expr.get("is_quoted", False)
            if is_quoted:
                if fuzzy_phrase_ratio is not None:
                    ratio = fuzzy_phrase_match(term, sentence_text)
                    if ratio >= fuzzy_phrase_ratio:
                        return True, [term]
                    return False, []
                if term.lower() in sentence_text.lower():
                    return True, [term]
                return False, []
            if "*" in term:
                pattern = term.replace("*", ".*")
                regex = re.compile(pattern, re.IGNORECASE)
                if regex.search(sentence_text):
                    return True, [term]
                return False, []
            if term.lower() in sentence_text.lower():
                return True, [term]
            return False, []

        if "op" in expr:
            operation = expr["op"]
            left = expr["left"]
            right = expr["right"]
            if operation == "AND":
                left_match, left_terms = evaluate_expression(left, sentence_text) if left else (True, [])
                right_match, right_terms = evaluate_expression(right, sentence_text) if right else (True, [])
                return left_match and right_match, left_terms + right_terms
            if operation == "OR":
                left_match, left_terms = evaluate_expression(left, sentence_text) if left else (False, [])
                right_match, right_terms = evaluate_expression(right, sentence_text) if right else (False, [])
                return left_match or right_match, left_terms if left_match else right_terms
            if operation == "NOT":
                if not left:
                    right_match, _ = evaluate_expression(right, sentence_text) if right else (False, [])
                    return not right_match, []
                left_match, left_terms = evaluate_expression(left, sentence_text)
                if not left_match:
                    return False, []
                right_match, _ = evaluate_expression(right, sentence_text) if right else (False, [])
                return left_match and not right_match, left_terms
        return False, []

    return evaluate_expression(query_parts["expression"], sentence)


def check_proximity_match(text, term1, term2, max_distance):
    if not term1 or not term2:
        return False
    text_lower = text.lower()
    term1_lower = term1.lower()
    term2_lower = term2.lower()
    words = re.findall(r"\b\w+\b", text_lower)
    term1_positions = [i for i, word in enumerate(words) if word == term1_lower]
    term2_positions = [i for i, word in enumerate(words) if word == term2_lower]
    for pos1 in term1_positions:
        for pos2 in term2_positions:
            if abs(pos1 - pos2) <= int(max_distance):
                return True
    return False


def highlight_matches(text, terms):
    highlighted = text
    for term in terms:
        if term and term.lower() in highlighted.lower():
            pattern = re.compile(re.escape(term), re.IGNORECASE)
            offset = 0
            for match in pattern.finditer(highlighted):
                start, end = match.span()
                start += offset
                end += offset
                original = highlighted[start:end]
                replacement = f"[{original}]"
                highlighted = highlighted[:start] + replacement + highlighted[end:]
                offset += len(replacement) - (end - start)
    return highlighted


def search_documents(paths, boolean_query=None, proximity_term1=None, proximity_term2=None, proximity_distance=5, context_before=1, context_after=1):
    results = []
    query_parts = parse_boolean_query(boolean_query) if boolean_query else None
    for pdf_path in paths:
        text_by_page = extract_text_with_pages(pdf_path)
        pdf_name = os.path.basename(pdf_path)
        for page_num, page_text in text_by_page.items():
            sentences = split_into_sentences(page_text)
            for i, sentence in enumerate(sentences):
                boolean_match = False
                matched_terms = []
                if query_parts and "expression" in query_parts and query_parts["expression"]:
                    boolean_match, matched_terms = check_boolean_match(sentence, query_parts)
                proximity_match = False
                if proximity_term1 and proximity_term2:
                    proximity_match = check_proximity_match(sentence, proximity_term1, proximity_term2, proximity_distance)
                    if proximity_match and proximity_term1 not in matched_terms:
                        matched_terms.append(proximity_term1)
                    if proximity_match and proximity_term2 not in matched_terms:
                        matched_terms.append(proximity_term2)
                if boolean_match or proximity_match:
                    prev_sentences, next_sentences = get_context_sentences(sentences, i, context_before, context_after)
                    highlighted_sentence = highlight_matches(sentence.strip(), matched_terms)
                    context_parts = []
                    if prev_sentences:
                        context_parts.append(" ".join(prev_sentences))
                    context_parts.append(highlighted_sentence)
                    if next_sentences:
                        context_parts.append(" ".join(next_sentences))
                    formatted_context = "\n".join(context_parts)
                    results.append({
                        "source": pdf_path,
                        "pdf_name": pdf_name,
                        "page": page_num,
                        "context": formatted_context,
                        "matched_terms": matched_terms,
                        "mode": "boolean" if boolean_match else "proximity"
                    })
    return results


def parse_citations(text):
    import html
    text = html.unescape(text)

    highlights = re.findall(r'<span[^>]*class=["\"]highlight["\"][^>]*>(.*?)</span>', text, flags=re.IGNORECASE | re.DOTALL)
    if highlights:
        cleaned = []
        for highlight in highlights:
            highlight = re.sub(r"<[^>]+>", "", highlight).strip()
            highlight = re.sub(r"^[\"']|[\"']$", "", highlight)
            if highlight and len(highlight) > 5:
                cleaned.append(highlight)
        if cleaned:
            return cleaned

    text = re.sub(r"<br\s*/?>", "\n", text, flags=re.IGNORECASE)
    text = re.sub(r"</p>\s*<p>", "\n\n", text, flags=re.IGNORECASE)
    text = re.sub(r"<p>", "", text, flags=re.IGNORECASE)
    text = re.sub(r"</p>", "\n", text, flags=re.IGNORECASE)
    text = text.replace("\\n", "\n")

    citations = re.split(r"\n\s*\n+", text)
    cleaned = []
    for citation in citations:
        citation = re.sub(r"<[^>]+>", "", citation)
        citation = citation.strip()
        citation = re.sub(r"^[\"']|[\"']$", "", citation)
        if citation and len(citation) > 10:
            cleaned.append(citation)
    return cleaned


def find_citation_by_endpoints(citation, text):
    citation_normalized = " ".join(citation.split())
    words = citation_normalized.split()

    if len(words) < 6:
        return find_short_citation(citation_normalized, text)

    first_three_words = words[:3]
    last_three_words = words[-3:]

    first_pattern = r"\s+".join(re.escape(w) for w in first_three_words)
    last_pattern = r"\s+".join(re.escape(w) for w in last_three_words)

    first_matches = list(re.finditer(first_pattern, text, re.IGNORECASE))
    if not first_matches:
        return None

    best_match = None
    best_length_diff = float("inf")

    for first_match in first_matches:
        first_start = first_match.start()
        first_end = first_match.end()
        remaining_text = text[first_end:]
        last_match = re.search(last_pattern, remaining_text, re.IGNORECASE)
        if not last_match:
            continue
        last_start_in_original = first_end + last_match.start()
        last_end_in_original = first_end + last_match.end()
        match_start = first_start
        match_end = last_end_in_original
        matched_text = text[match_start:match_end]
        matched_len = len(matched_text)
        citation_len = len(citation_normalized)
        length_diff = abs(matched_len - citation_len)
        if length_diff < citation_len * 1.0 and length_diff < best_length_diff:
            best_match = (matched_text, 1.0, match_start, match_end)
            best_length_diff = length_diff

    return best_match


def find_short_citation(citation, text):
    words = citation.split()
    if not words:
        return None
    pattern = r"\s+".join(re.escape(w) for w in words)
    match = re.search(pattern, text, re.IGNORECASE)
    if match:
        return (match.group(0), 1.0, match.start(), match.end())
    return None


def citation_search_documents(paths, citations, context_before=1, context_after=1):
    results = []
    for citation_idx, citation in enumerate(citations):
        for pdf_path in paths:
            text_by_page = extract_text_with_pages(pdf_path)
            pdf_name = os.path.basename(pdf_path)
            found = False
            for page_num, page_text in text_by_page.items():
                match_result = find_citation_by_endpoints(citation, page_text)
                if not match_result:
                    continue
                matched_text, similarity, match_start, match_end = match_result
                sentences = split_into_sentences(page_text)
                match_sentence_idx = -1
                char_count = 0
                for idx, sent in enumerate(sentences):
                    sent_start = char_count
                    sent_end = char_count + len(sent)
                    if sent_start <= match_start < sent_end or sent_start < match_end <= sent_end:
                        match_sentence_idx = idx
                        break
                    char_count = sent_end + 1

                prev_sentences = []
                next_sentences = []
                if match_sentence_idx >= 0:
                    prev_sentences, next_sentences = get_context_sentences(sentences, match_sentence_idx, context_before, context_after)

                context_parts = []
                if prev_sentences:
                    context_parts.append(" ".join(prev_sentences))
                context_parts.append(matched_text.strip())
                if next_sentences:
                    context_parts.append(" ".join(next_sentences))

                full_context = "\n".join(context_parts)

                results.append({
                    "source": pdf_path,
                    "pdf_name": pdf_name,
                    "page": page_num,
                    "context": full_context,
                    "matched_terms": [f"Citation {citation_idx + 1} ({int(similarity * 100)}% match)"],
                    "mode": "citation"
                })
                found = True
                break
            if found:
                break
    return results


def get_citation_from_filename(filename, page):
    basename = os.path.splitext(os.path.basename(filename))[0]
    match = re.search(r"\b(19|20)\d{2}\b", basename)
    if match:
        year = match.group()
        author_part = basename[: match.start()].strip()
        author_part = re.sub(r"[\.\-_]+$", "", author_part).strip()
        if author_part:
            return f"{author_part}, {year}, p. {page}"
        return f"{basename}, p. {page}"
    return f"{basename}, p. {page}"


def build_zotero_html(results):
    import html
    html_content = "<!DOCTYPE html><html><head><meta charset=\"utf-8\"></head><body><div class=\"zotero-notes\"><div class=\"zotero-note\">"
    for result in results:
        context = result.get("context", "")
        context = re.sub(r"[\r\n]+", " ", context)
        context_safe = html.escape(context)
        matched_terms = result.get("matched_terms", [])
        if matched_terms:
            for term in matched_terms:
                if term and term.strip():
                    pattern = re.compile(re.escape(term.strip()), re.IGNORECASE)
                    context_safe = pattern.sub(f"<b>{term.strip()}</b>", context_safe)
        pdf_path = result.get("source", "")
        page = result.get("page", 1)
        citation_text = get_citation_from_filename(pdf_path, page)
        pdf_url = f"file:///{pdf_path.replace('\\\\', '/')}#page={page}"
        entry = f"<p><span class=\"highlight\"><span style=\"background-color: #ffd40080\">{context_safe}</span></span> <span class=\"citation\">(<a href=\"{pdf_url}\">{citation_text}</a>)</span> (<a href=\"{pdf_url}\">pdf</a>)</p>"
        html_content += entry
    html_content += "</div></div></body></html>"
    return html_content
