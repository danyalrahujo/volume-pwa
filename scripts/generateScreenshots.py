#!/usr/bin/env python3
"""Generate portfolio screenshots with demo data (no real employees/pay).

Renders polished UI mockups matching VOLUME branding (navy #173b75).
Usage: python3 scripts/generateScreenshots.py
"""
from PIL import Image, ImageDraw, ImageFont
import os

OUT = os.path.join(os.path.dirname(__file__), "..", "docs", "screenshots")
os.makedirs(OUT, exist_ok=True)
NAVY = (23, 59, 117); NAVY2 = (16, 42, 86); BLUE = (37, 99, 196)
BG = (238, 242, 248); CARD = (255, 255, 255); INK = (24, 34, 52)
MUT = (100, 114, 134); LINE = (219, 227, 238); GREEN = (22, 163, 96)
AMBER = (217, 145, 20); PINK = (205, 74, 116); TEAL = (13, 148, 136)
F = "/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf"
FB = "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf"

def font(size, bold=False):
    return ImageFont.truetype(FB if bold else F, size)

def rr(d, box, r, fill, outline=None, width=1):
    d.rounded_rectangle(box, radius=r, fill=fill, outline=outline, width=width)

def text(d, xy, s, size=20, color=INK, bold=False, anchor="la"):
    d.text(xy, s, font=font(size, bold), fill=color, anchor=anchor)

def header(d, w, active):
    d.rectangle([0, 0, w, 92], fill=NAVY)
    rr(d, [36, 22, 84, 70], 12, (255, 255, 255))
    text(d, (60, 46), "V", 30, NAVY, True, "mm")
    text(d, (100, 26), "VOLUME", 28, (255, 255, 255), True)
    text(d, (100, 58), "Orario · Shift scheduling", 15, (180, 200, 232))
    tabs = ["Turni", "Dipendenti", "Ore", "Richieste", "Stipendi", "Ruoli"]
    x = 430
    for t in tabs:
        tw = d.textlength(t, font=font(17, t == active)) + 30
        if t == active:
            rr(d, [x, 26, x + tw, 66], 20, (255, 255, 255))
            text(d, (x + tw / 2, 46), t, 17, NAVY, True, "mm")
        else:
            text(d, (x + tw / 2, 46), t, 17, (205, 220, 245), False, "mm")
        x += tw + 8
    text(d, (w - 36, 92 - 14), "Demo data", 13, (160, 182, 218), False, "ra")

def chip(d, x, y, label, bg, fg=(255, 255, 255)):
    w = d.textlength(label, font=font(15, True)) + 26
    rr(d, [x, y, x + w, y + 32], 16, bg)
    text(d, (x + w / 2, y + 16), label, 15, fg, True, "mm")
    return w

def save(img, name):
    p = os.path.join(OUT, name)
    img.save(p, optimize=True)
    print(name, img.size, os.path.getsize(p))

# ---------- 1. Timetable ----------
W, H = 1400, 860
img = Image.new("RGB", (W, H), BG); d = ImageDraw.Draw(img)
header(d, W, "Turni")
rr(d, [36, 116, W - 36, 232], 18, CARD, LINE)
text(d, (64, 134), "IL TUO PROSSIMO TURNO", 15, BLUE, True)
text(d, (64, 158), "Sabato 3 Gennaio · 17:00–02:00 · Sala", 30, INK, True)
text(d, (64, 198), "Termina il giorno dopo · promemoria automatico attivo", 17, MUT)
for i, (v, l) in enumerate([("13/15", "Turni questo mese"), ("117 h", "Ore questo mese"), ("€ 910", "Guadagni stimati")]):
    x = 880 + i * 160
    text(d, (x, 140), v, 30, NAVY, True)
    text(d, (x, 182), l, 14, MUT)
text(d, (36, 258), "Settimana 29 Dicembre – 4 Gennaio", 24, INK, True)
chip(d, W - 300, 252, "Pubblica orario", NAVY)
chip(d, W - 150, 252, "WhatsApp", GREEN)
days = ["Lun 29", "Mar 30", "Mer 31", "Gio 1", "Ven 2", "Sab 3", "Dom 4"]
rows = [
    ("Bar", TEAL, [("Sofia", "10–16"), ("Marco", "16–23"), ("Sofia", "10–16"), ("Luca", "16–02"), ("Marco", "17–02"), ("Sofia", "17–02"), ("Anna", "11–17")]),
    ("Sala", BLUE, [("Giulia", "12–17"), ("Anna", "17–23"), ("Giulia", "17–02"), ("Paolo", "12–17"), ("Giulia", "17–02"), ("Marco", "17–02"), ("Luca", "12–17")]),
    ("Piattini", PINK, [("Paolo", "12–16"), ("Luca", "18–23"), ("Anna", "18–02"), ("Sofia", "12–16"), ("Paolo", "18–02"), ("Luca", "18–02"), ("Giulia", "12–16")]),
]
x0, y0, cw, rh = 170, 306, 168, 118
for i, day in enumerate(days):
    text(d, (x0 + i * cw + cw / 2, y0), day, 16, MUT, True, "mm")
for r, (dept, color, cells) in enumerate(rows):
    y = y0 + 34 + r * (rh + 14)
    chip(d, 36, y + 34, dept, color)
    for i, (name, hrs) in enumerate(cells):
        x = x0 + i * cw + 6
        rr(d, [x, y, x + cw - 12, y + rh], 14, CARD, LINE)
        d.rectangle([x, y, x + 6, y + rh], fill=color)
        text(d, (x + 20, y + 18), name, 20, INK, True)
        text(d, (x + 20, y + 52), hrs, 18, MUT)
        if hrs.endswith("02"):
            text(d, (x + 20, y + 84), "notturno", 14, AMBER, True)
text(d, (36, H - 34), "Realtime timetable · departments · overnight shifts · publish to all roles", 16, MUT)
save(img, "timetable.png")

# ---------- 2. Payroll ----------
img = Image.new("RGB", (W, H), BG); d = ImageDraw.Draw(img)
header(d, W, "Stipendi")
text(d, (36, 122), "Stipendi · Dicembre 2026", 30, INK, True)
text(d, (36, 162), "Mezzo turno (≤6h) €50 · Turno intero (>6h) €70 · tariffe personalizzate o €/ora", 17, MUT)
chip(d, W - 330, 118, "Scarica PDF", NAVY); chip(d, W - 180, 118, "Invia email", BLUE)
rr(d, [36, 206, W - 36, 700], 18, CARD, LINE)
cols = [(64, "Dipendente"), (420, "Turni"), (560, "Ore"), (700, "Calcolo"), (980, "Totale"), (1160, "Stato")]
for x, c in cols: text(d, (x, 232), c, 16, MUT, True)
d.line([64, 266, W - 64, 266], fill=LINE, width=2)
data = [("Sofia R.", "14", "112 h", "10×70 + 4×50", "€ 900", "Pagato", GREEN),
        ("Marco T.", "12", "96 h", "12×70", "€ 840", "Pagato", GREEN),
        ("Giulia M.", "15", "121 h", "13×70 + 2×50", "€ 1.010", "Da pagare", AMBER),
        ("Luca B.", "10", "74 h", "8×70 + 2×50", "€ 660", "Da pagare", AMBER),
        ("Anna P.", "11", "66 h", "66h × €11/ora", "€ 726", "Pagato", GREEN),
        ("Paolo D.", "9", "58 h", "7×70 + 2×50", "€ 590", "Da pagare", AMBER)]
y = 292
for name, sh, hrs, calc, tot, st, col in data:
    text(d, (64, y), name, 20, INK, True)
    text(d, (420, y), sh, 19); text(d, (560, y), hrs, 19)
    text(d, (700, y), calc, 18, MUT); text(d, (980, y), tot, 20, NAVY, True)
    chip(d, 1160, y - 4, st, col)
    y += 64
    d.line([64, y - 18, W - 64, y - 18], fill=LINE)
text(d, (64, 660), "Totale periodo", 20, MUT, True)
text(d, (980, 654), "€ 4.726", 28, NAVY, True)
rr(d, [36, 724, W - 36, 812], 16, (232, 240, 252), LINE)
text(d, (64, 742), "Fattura PDF A4 con dettaglio turno per turno · invio automatico via email · vista privata “I miei guadagni” per ogni dipendente", 17, NAVY)
text(d, (64, 774), "Demo data — amounts are examples.", 15, MUT)
save(img, "payroll.png")

# ---------- 3. Roles ----------
img = Image.new("RGB", (W, H), BG); d = ImageDraw.Draw(img)
header(d, W, "Ruoli")
text(d, (36, 122), "Ruoli e Permessi", 30, INK, True)
text(d, (36, 162), "Accesso basato sui ruoli, applicato in UI e Firestore Security Rules", 17, MUT)
roles = [("Admin", "1 utente", NAVY, ["Accesso completo", "Gestisce ruoli e privilegi", "Calendario, richieste, stipendi"]),
         ("Manager", "privilegi su misura", BLUE, ["Calendario", "Richieste", "Dipendenti", "Stipendi (lettura/gestione)"]),
         ("Accountant", "contabilità", TEAL, ["Ore lavorate", "Stipendi e pagamenti", "Fatture PDF ed email"]),
         ("Employee", "privacy totale", PINK, ["Proprio orario", "I miei guadagni", "Richieste personali", "Notifiche push"])]
for i, (name, sub, color, feats) in enumerate(roles):
    x = 36 + i * 338
    rr(d, [x, 210, x + 318, 640], 18, CARD, LINE)
    d.rectangle([x, 210, x + 318, 222], fill=color)
    text(d, (x + 26, 248), name, 26, INK, True)
    text(d, (x + 26, 288), sub, 16, MUT)
    yy = 340
    for f in feats:
        text(d, (x + 26, yy), "✓", 18, GREEN, True)
        # wrap manually at 26 chars
        words, lines, cur = f.split(), [], ""
        for wd in words:
            if len(cur + " " + wd) > 27: lines.append(cur); cur = wd
            else: cur = (cur + " " + wd).strip()
        lines.append(cur)
        for ln in lines:
            text(d, (x + 54, yy), ln, 17); yy += 26
        yy += 14
rr(d, [36, 672, W - 36, 790], 16, NAVY)
text(d, (64, 694), "Sicurezza lato server: un dipendente non può leggere stipendi altrui, anche chiamando Firestore direttamente.", 18, (255, 255, 255), True)
text(d, (64, 732), "Account senza profilo attivo: nessun accesso ai dati.", 17, (180, 200, 232))
save(img, "roles.png")

# ---------- 4. Mobile ----------
W2, H2 = 900, 860
img = Image.new("RGB", (W2, H2), BG); d = ImageDraw.Draw(img)
text(d, (60, 90), "Installabile come app", 34, INK, True)
text(d, (60, 140), "PWA con icona, notifiche push\ne promemoria turno.", 21, MUT)
for i, t in enumerate(["Promemoria la sera prima (18:00)", "Promemoria 2 ore prima", "Pubblicazione orario a tutti", "IT / EN con un tocco"]):
    y = 250 + i * 58
    text(d, (60, y), "✓", 20, GREEN, True); text(d, (94, y), t, 19)
text(d, (60, H2 - 60), "Demo data", 15, MUT)
# phone
px, py, pw, ph = 500, 60, 340, 740
rr(d, [px, py, px + pw, py + ph], 44, NAVY2)
rr(d, [px + 12, py + 12, px + pw - 12, py + ph - 12], 36, (246, 248, 252))
rr(d, [px + 12, py + 12, px + pw - 12, py + 108], 36, NAVY)
d.rectangle([px + 12, py + 72, px + pw - 12, py + 108], fill=NAVY)
text(d, (px + 36, py + 36), "VOLUME", 24, (255, 255, 255), True)
text(d, (px + pw - 36, py + 42), "IT | EN", 16, (205, 220, 245), True, "ra")
rr(d, [px + 32, py + 132, px + pw - 32, py + 300], 18, CARD, LINE)
text(d, (px + 54, py + 152), "IL TUO PROSSIMO TURNO", 13, BLUE, True)
text(d, (px + 54, py + 182), "Sabato 3 Gennaio", 24, INK, True)
text(d, (px + 54, py + 220), "17:00–02:00 · Sala", 19, MUT)
chip(d, px + 54, py + 254, "Termina domani", AMBER)
rr(d, [px + 32, py + 324, px + pw - 32, py + 486], 18, CARD, LINE)
text(d, (px + 54, py + 344), "I MIEI GUADAGNI", 13, BLUE, True)
text(d, (px + 54, py + 376), "€ 910", 38, NAVY, True)
text(d, (px + 54, py + 432), "13 turni · 117 ore · Dicembre", 16, MUT)
rr(d, [px + 32, py + 510, px + pw - 32, py + 640], 18, (232, 240, 252), LINE)
text(d, (px + 54, py + 530), "Notifica", 15, NAVY, True)
text(d, (px + 54, py + 560), "Domani lavori 17:00–02:00", 17, INK)
text(d, (px + 54, py + 590), "in Sala. Buon turno!", 17, INK)
for i, t in enumerate(["Turni", "Guadagni", "Richieste"]):
    text(d, (px + 70 + i * 105, py + ph - 58), t, 15, NAVY if i == 0 else MUT, i == 0, "mm")
save(img, "mobile.png")
print("done")
