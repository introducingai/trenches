"""Make the Pass the Print host card. Requires Python 3 and ReportLab.

Usage: python make-card.py <64-lowercase-hex-checkpoint> <output.pdf>
"""

import argparse
import re
from pathlib import Path

from reportlab.graphics import renderPDF
from reportlab.graphics.barcode.qr import QrCodeWidget
from reportlab.graphics.shapes import Drawing
from reportlab.lib.colors import HexColor
from reportlab.lib.pagesizes import A5
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont
from reportlab.pdfgen import canvas


BONE = HexColor("#F8F5EC")
BLUE = HexColor("#203C87")
INK = HexColor("#1E2421")
MUTED = HexColor("#45514D")
RULE = HexColor("#BFC5B8")
WIDTH, HEIGHT = A5
LEFT = 25
RIGHT = WIDTH - LEFT


def text(c, x, top, message, font="Helvetica", size=11, color=INK):
    registered = "Card-" + font
    c.setFillColor(color)
    c.setFont(registered if registered in pdfmetrics.getRegisteredFontNames() else font, size)
    c.drawString(x, HEIGHT - top, message)


def rule(c, top):
    c.setStrokeColor(RULE)
    c.setLineWidth(0.7)
    c.line(LEFT, HEIGHT - top, RIGHT, HEIGHT - top)


def draw_qr(c, raw, x, top, size):
    code = QrCodeWidget(raw, barLevel="M", barWidth=size, barHeight=size, barBorder=4)
    graphic = Drawing(size, size)
    graphic.add(code)
    c.setFillColorRGB(1, 1, 1)
    c.rect(x, HEIGHT - top - size, size, size, fill=1, stroke=0)
    renderPDF.draw(graphic, c, x, HEIGHT - top - size)


def draw_card(pin, destination):
    # Embed widely distributed Liberation faces where installed. Their PDF-base
    # equivalents provide compatible metrics on systems without these fonts.
    faces = {
        "Helvetica": "LiberationSans-Regular",
        "Helvetica-Bold": "LiberationSans-Bold",
        "Times-Roman": "LiberationSerif-Regular",
        "Courier": "LiberationMono-Regular",
        "Courier-Bold": "LiberationMono-Bold",
    }
    for directory in ("liberation", "liberation2"):
        directory = Path("/usr/share/fonts/truetype") / directory
        if all((directory / (face + ".ttf")).is_file() for face in faces.values()):
            for alias, face in faces.items():
                pdfmetrics.registerFont(TTFont("Card-" + alias, directory / (face + ".ttf")))
            break
    c = canvas.Canvas(str(destination), pagesize=A5, pageCompression=1, invariant=1)
    c.setTitle("Pass the Print | Host card | Captionist #0852")
    c.setAuthor("Strata / The Trenches")
    c.setSubject("Offline signer handoff rehearsal for one exhibition revision")
    c.setFillColor(BONE)
    c.rect(0, 0, WIDTH, HEIGHT, fill=1, stroke=0)

    text(c, LEFT, 32, "STRATA", "Helvetica-Bold", 12, BLUE)
    text(c, RIGHT - 74, 32, "THE TRENCHES", "Helvetica", 9, MUTED)
    rule(c, 41)
    text(c, LEFT - 1, 89, "Pass the Print", "Times-Roman", 44)
    text(c, LEFT, 111, "Captionist #0852", "Helvetica-Bold", 14.5)
    text(c, LEFT, 131, "Host card  /  Cartão para quem recebe a obra", size=11, color=MUTED)

    panel_top, panel_height = 148, 150
    c.setFillColor(BLUE)
    c.rect(LEFT, HEIGHT - panel_top - panel_height, RIGHT - LEFT, panel_height, fill=1, stroke=0)
    white = HexColor("#FFFFFF")
    qr_size = 93
    draw_qr(c, pin, LEFT + 12, 160, qr_size)
    info_x = LEFT + qr_size + 26
    text(c, info_x, 174, "Checkpoint fingerprint", "Helvetica-Bold", 13, white)
    text(c, info_x, 187, "Impressão digital do registro", size=9.5, color=white)
    blocks = [pin[i:i + 8] for i in range(0, len(pin), 8)]
    for row in range(4):
        text(c, info_x, 207 + row * 14, "  ".join(blocks[2 * row:2 * row + 2]), "Courier-Bold", 12, white)
    text(c, LEFT + 12, 273, "SHA-256", "Helvetica-Bold", 7.8, white)
    text(c, LEFT + 12, 286, pin, "Courier", 8.4, white)

    text(c, LEFT, 323, "Ask a trusted host to send this card separately from the artwork.", size=10.7)
    text(c, LEFT, 338, "Peça este cartão a alguém de confiança, por outro canal.", size=10.7)
    rule(c, 351)

    text(c, LEFT, 376, "Host the print", "Times-Roman", 19, BLUE)
    text(c, LEFT, 393, "Open the edition offline and replay the original. Paste this fingerprint", size=10.6)
    text(c, LEFT, 408, "into the reader and identify which revision claim it accepts. Show it,", size=10.6)
    text(c, LEFT, 423, "invite the next host and share this card by a separate trusted channel.", size=10.6)

    text(c, LEFT, 454, "Receba a obra", "Times-Roman", 19, BLUE)
    text(c, LEFT, 471, "Abra a edição offline e reproduza o original. Cole o código acima no", size=10.6)
    text(c, LEFT, 486, "leitor e veja qual assinatura ele aceita para a revisão. Exponha a obra", size=10.6)
    text(c, LEFT, 501, "e convide o próximo espaço. Repasse este cartão por outro canal.", size=10.6)

    rule(c, 521)
    text(c, LEFT, 542, "You can also commission the next edition.", "Helvetica-Bold", 10)
    text(c, LEFT, 556, "Se quiser, encomende a próxima edição.", size=10)
    text(c, LEFT, 573, "Local signing rehearsal  /  Ensaio local de autorização", size=8.6, color=MUTED)
    text(c, LEFT, 584, "Historical authorship is separate.  /  A autoria histórica é outra questão.", size=8.6, color=MUTED)
    c.showPage()
    c.save()


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description="Draw a printable bilingual host card for a trusted checkpoint.")
    parser.add_argument("pin", help="independently supplied SHA-256 fingerprint, 64 lowercase hex digits")
    parser.add_argument("output", type=Path)
    args = parser.parse_args()
    if re.fullmatch(r"[0-9a-f]{64}", args.pin) is None:
        parser.error("The checkpoint fingerprint must have 64 lowercase hexadecimal digits.")
    draw_card(args.pin, args.output)
