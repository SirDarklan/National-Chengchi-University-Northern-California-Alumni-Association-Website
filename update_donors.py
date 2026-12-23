"""Run python3 update_donors.py [spreadsheet.xlsx] to refresh the 2026 list."""

import argparse
import html
import posixpath
import re
import zipfile
from pathlib import Path
from tempfile import NamedTemporaryFile
from xml.etree import ElementTree as ET


def read_names(book):
    workbook = ET.fromstring(book.read("xl/workbook.xml"))
    sheet = workbook.find(".//{*}sheet[@name='Output']")
    if sheet is None:
        raise ValueError("Missing Output sheet")
    link = sheet.get("{http://schemas.openxmlformats.org/officeDocument/2006/relationships}id")
    links = ET.fromstring(book.read("xl/_rels/workbook.xml.rels"))
    target = next(rel.get("Target") for rel in links if rel.get("Id") == link)
    path = posixpath.normpath(posixpath.join("xl", target)).lstrip("/")
    sheet_data = ET.fromstring(book.read(path))
    strings = []
    if "xl/sharedStrings.xml" in book.namelist():
        table = ET.fromstring(book.read("xl/sharedStrings.xml"))
        strings = [cell_text(item) for item in table.findall("{*}si")]

    def value(cell):
        if cell.get("t") == "inlineStr":
            return cell_text(cell)
        raw = cell.findtext("{*}v", "")
        return strings[int(raw)] if raw and cell.get("t") == "s" else raw.strip()

    rows = iter(sheet_data.findall(".//{*}sheetData/{*}row"))
    header = next(rows)
    columns = {}
    for cell in header.findall("{*}c"):
        title = value(cell).lower()
        for language in ("english", "chinese"):
            if language + " name" in title:
                columns[language] = cell.get("r").rstrip("0123456789")
    if len(columns) != 2:
        raise ValueError("Expected English and Chinese name columns in Output")
    for row in rows:
        cells = {c.get("r").rstrip("0123456789"): c for c in row.findall("{*}c")}
        english, chinese = [
            value(cells[col]) if col in cells else ""
            for col in (columns["english"], columns["chinese"])
        ]
        if not (english or chinese):
            continue
        if english.casefold() == "anonymous":
            yield "Anonymous", ""
            continue
        if "&" in english:
            chinese = re.sub(r"\s*[/／&]\s*", " & ", chinese)
        yield english, chinese


def cell_text(element):
    return "".join(t.text or "" for t in element.findall(".//{*}t")).strip()


def donor_sort_key(entry):
    """Sort joint entries by the first donor, ignoring parenthetical names."""
    english, chinese = entry
    first = (english or chinese).split("&", 1)[0].split("(", 1)[0].strip().casefold()
    surname = first.split()[-1] if first else ""
    return (first == "anonymous", surname, first)


def donor_label(english, chinese):
    label = html.escape(english or chinese, quote=False)
    if english and chinese:
        label += f' <span lang="zh-Hant">({html.escape(chinese, quote=False)})</span>'
    return label


def donor_item(english, chinese):
    people = [name.strip() for name in english.split("&")]
    translations = [name.strip() for name in chinese.split("&")]
    if len(people) == 2 and len(translations) <= 2:
        first = donor_label(people[0], translations[0])
        second = donor_label(people[1], translations[1] if len(translations) == 2 else "")
        label = f"{first} &amp; {second}"
    else:
        label = donor_label(english, chinese)
    return f"          <li>{label}</li>\n"


def update_page(names):
    names = sorted(names, key=donor_sort_key)
    if not names:
        raise ValueError("Output contains no names")
    page = Path(__file__).with_name("donors.html")
    source = page.read_text(encoding="utf-8")
    start = source.index('id="donors-2026"')
    end = source.index("</section>", start)
    section = source[start:end]
    count = str(len(names))
    heading, listing = section.split("<ul>", 1)
    heading, changes = re.subn(r'(?<=aria-label=")\d+|(?<=>)\d+(?=</span>)',
                               count, heading)
    if changes != 4:
        raise ValueError("Unexpected donor count markup")
    items = "".join(donor_item(*entry) for entry in names)
    section = heading + "<ul>\n" + items + "        </ul>" + listing.split("</ul>", 1)[1]
    updated = source[:start] + section + source[end:]
    if updated != source:
        with NamedTemporaryFile("w", dir=page.parent, encoding="utf-8", delete=False) as temp:
            temp.write(updated)
        replacement = Path(temp.name)
        replacement.chmod(page.stat().st_mode)
        replacement.replace(page)
    print(f"donors.html contains {count} donor entries.")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("spreadsheet", nargs="?", type=Path,
                        default=Path.home() / "Downloads" / "Donors list.xlsx")
    args = parser.parse_args()
    try:
        with zipfile.ZipFile(args.spreadsheet) as book:
            names = list(read_names(book))
        update_page(names)
    except (OSError, ValueError, KeyError, StopIteration, ET.ParseError, zipfile.BadZipFile) as error:
        parser.error(f"Could not update donors.html. {error}")
