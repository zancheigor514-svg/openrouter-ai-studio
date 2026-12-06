import io
import re
import unicodedata
import zipfile
import xml.etree.ElementTree as ET

WORD_NS = "http://schemas.openxmlformats.org/wordprocessingml/2006/main"
PACKAGE_NS = "http://schemas.openxmlformats.org/package/2006/relationships"
CONTENT_TYPES_NS = "http://schemas.openxmlformats.org/package/2006/content-types"
ET.register_namespace("w", WORD_NS)

CREATE_WORDS = re.compile(r"\b(crie|criar|cria|gere|gerar|gera|redija|redigir|elabore|elaborar|prepare|preparar|escreva|escrever|faca|fazer|monte|produza|formule)\b")
DELIVER_WORDS = re.compile(r"\b(anexe|anexar|envie|enviar|envia|devolva|devolver|entregue|entregar|mande|mandar|manda)\b")
WANT_WORDS = re.compile(r"\b(quero|queria|preciso|gostaria)\b")
DOCUMENT_WORDS = re.compile(r"\b(minuta|contrato|peticao|parecer|relatorio|notificacao|oficio|procuracao|recurso|contestacao|politica|documento|arquivo|peca|acordo|termo|resumo|docx|word|pdf|anexo)\b")
ANALYSIS_WORDS = re.compile(r"\b(analise|analisar|revise|revisar|avalie|avaliar|examine|examinar|compare|comparar|resuma|resumir|explique|explicar)\b")
EXPLICIT_FILE_WORDS = re.compile(r"\b(docx|word|pdf|anexo|arquivo)\b")


def _normalize(text):
    decomposed = unicodedata.normalize("NFKD", text.lower())
    return "".join(char for char in decomposed if not unicodedata.combining(char))


def is_document_request(message):
    text = _normalize(message)
    if re.match(r"\s*(como|voce consegue|voce pode|da para|e possivel)\b", text):
        return False
    has_document = bool(DOCUMENT_WORDS.search(text))
    if not has_document:
        return False
    explicit_attachment = bool(DELIVER_WORDS.search(text) and has_document)
    wants_document = bool(WANT_WORDS.search(text) and has_document)
    create_match = CREATE_WORDS.search(text)
    if ANALYSIS_WORDS.search(text) and not explicit_attachment and (not create_match or create_match.group() == "faca"):
        return False
    return bool(create_match or explicit_attachment or (wants_document and not ANALYSIS_WORDS.search(text)))


def _word_tag(name):
    return f"{{{WORD_NS}}}{name}"


def build_docx(content):
    document = ET.Element(_word_tag("document"))
    body = ET.SubElement(document, _word_tag("body"))
    clean_content = re.sub(r"[\x00-\x08\x0B\x0C\x0E-\x1F]", "", content)

    for line in clean_content.splitlines() or [clean_content]:
        value = line
        heading_level = 0
        for marker, level in (("### ", 3), ("## ", 2), ("# ", 1)):
            if value.startswith(marker):
                value = value[len(marker):]
                heading_level = level
                break
        if value.startswith(("- ", "* ")):
            value = chr(8226) + " " + value[2:]

        paragraph = ET.SubElement(body, _word_tag("p"))
        run = ET.SubElement(paragraph, _word_tag("r"))
        properties = ET.SubElement(run, _word_tag("rPr"))
        fonts = ET.SubElement(properties, _word_tag("rFonts"))
        fonts.set(_word_tag("ascii"), "Arial")
        fonts.set(_word_tag("hAnsi"), "Arial")
        size = ET.SubElement(properties, _word_tag("sz"))
        size.set(_word_tag("val"), str({1: 32, 2: 28, 3: 24}.get(heading_level, 22)))
        if heading_level:
            ET.SubElement(properties, _word_tag("b"))
        text = ET.SubElement(run, _word_tag("t"))
        text.set("{http://www.w3.org/XML/1998/namespace}space", "preserve")
        text.text = value

    section = ET.SubElement(body, _word_tag("sectPr"))
    page_size = ET.SubElement(section, _word_tag("pgSz"))
    page_size.set(_word_tag("w"), "11906")
    page_size.set(_word_tag("h"), "16838")
    page_margin = ET.SubElement(section, _word_tag("pgMar"))
    for side in ("top", "right", "bottom", "left"):
        page_margin.set(_word_tag(side), "1440")

    content_types = ET.Element(f"{{{CONTENT_TYPES_NS}}}Types")
    default_rels = ET.SubElement(content_types, f"{{{CONTENT_TYPES_NS}}}Default")
    default_rels.set("Extension", "rels")
    default_rels.set("ContentType", "application/vnd.openxmlformats-package.relationships+xml")
    default_xml = ET.SubElement(content_types, f"{{{CONTENT_TYPES_NS}}}Default")
    default_xml.set("Extension", "xml")
    default_xml.set("ContentType", "application/xml")
    override = ET.SubElement(content_types, f"{{{CONTENT_TYPES_NS}}}Override")
    override.set("PartName", "/word/document.xml")
    override.set("ContentType", "application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml")

    relationships = ET.Element(f"{{{PACKAGE_NS}}}Relationships")
    relationship = ET.SubElement(relationships, f"{{{PACKAGE_NS}}}Relationship")
    relationship.set("Id", "rId1")
    relationship.set("Type", "http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument")
    relationship.set("Target", "word/document.xml")

    output = io.BytesIO()
    with zipfile.ZipFile(output, "w", zipfile.ZIP_DEFLATED) as archive:
        archive.writestr("[Content_Types].xml", ET.tostring(content_types, encoding="utf-8", xml_declaration=True))
        archive.writestr("_rels/.rels", ET.tostring(relationships, encoding="utf-8", xml_declaration=True))
        archive.writestr("word/document.xml", ET.tostring(document, encoding="utf-8", xml_declaration=True))
    return output.getvalue()


def make_docx_filename(content):
    title = next((line.strip().lstrip("# ").strip() for line in content.splitlines() if line.strip()), "documento-juridico")
    normalized = _normalize(title).encode("ascii", "ignore").decode("ascii")
    slug = re.sub(r"[^a-z0-9]+", "-", normalized).strip("-")[:70]
    return f"{slug or 'documento-juridico'}.docx"
