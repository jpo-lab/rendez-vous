"""Bakes the sculpture of the Arc de Triomphe from public-domain photographs (references/arc-de-triomphe.md).
Writes data/tex/arc_col.jpg (one sheet of stone relief) and src/arc-relief.js (depth of the four great groups).
Outlines and depths below were read by eye on the photographs: [Inference], not a survey.
Needs Pillow and numpy, and the photographs in data/raw/references/arc/. Usage: python3 tools/arc-relief.py"""
import base64, json, os
import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageOps
R = os.path.dirname(os.path.dirname(os.path.abspath(__file__))) + "/"
SRC = R + "data/raw/references/arc/"
load = lambda n: ImageOps.exif_transpose(Image.open(SRC + n + ".jpg")).convert("RGB")
W, H = 2048, 2432
sheet = Image.new("RGB", (W, H), (190, 182, 166)); areas = {}

def stone(im, flat=0.5, contrast=0.8):
    """Light and shade only, in one stone colour: evens out sun, white balance and soot between photographs."""
    L = np.asarray(im.convert("L"), float) / 255
    soft = np.asarray(im.convert("L").filter(ImageFilter.GaussianBlur(max(im.size) / 7)), float) / 255
    L = L / np.maximum(soft, 0.12) ** flat; L = L / np.mean(L[L > 0.3 * np.median(L[L > 0.2])]) # shadowed openings do not count
    L = np.clip(L ** contrast, 0.12, 1.5) * 0.71
    c = np.stack([L * k for k in (1.0, 0.955, 0.865)], -1)
    return Image.fromarray((np.clip(c, 0, 1) * 255).astype("uint8"))

def put(name, im, x, y, w, h, **k):
    sheet.paste(stone(im.resize((w, h), Image.LANCZOS), **k), (x, y))
    areas[name] = [round((x + 2) / W, 5), round((x + w - 2) / W, 5), round(1 - (y + h - 2) / H, 5), round(1 - (y + 2) / H, 5)]

# ---- the four groups: outline and rounded forms, in per cent of the photograph. forms: x0, y0, x1, y1, radius, depth (m)
G = {
 "depart": dict(photo="d3", mx=.1024, my=.18, u=54.7, feet=85.5, y=7.7,
  line=[17,23.5,19,24,24,26.5,27,25.5,33,27,36,28.5,38,25,42,22.5,49,19.5,54,18.3,58,18.5,60,20,62,20.5,65,17.3,66,18.5,64.5,22,69,23,76,24.5,82,27,88,30.5,87,31.5,93,34.3,94,36,87,38.8,88,43,94,46.8,92,47.5,89,47,88.5,52,90,54.5,89,56,84,57,86,60,90,63,95,65.5,91,73,93,75.5,90,75.5,87.5,76,89,82.5,86,84.5,84.5,85.5,24,85.5,28,83,24,79.5,20.5,77,20.5,74.5,16,71,11,69,8.5,65.5,10,65.5,14,68,19,66,19.5,61,18,57,17.5,54.5,20.5,54,19,50,20.5,49,24,51.5,24,50,25,45,18,41,15,38.5,14.5,35,19,36,20,32,19.5,29,17,26.5],
  forms=[[52,32,58,41,5,1.1],[50,30,50,30,3,1.25],[60,43,76,50,3,.95],[23,35,46,36,1.5,1.2],[60,31,64.5,20,1.3,1.1],[75,30,80,31,7,.55],[50,56,50,69,5.5,1.2],[50,53,50,53,3,1.35],[31,47,40,57,1.8,1.2],[47,70,44,84,2.2,1.15],[40,74,33,84,2,.95],[61,60,61,71,4,1.25],[64,57,64,57,2.5,1.2],[58,73,54,84,2,1.3],[67,73,76,84,2,1.2],[27,58,25,68,4,.9],[36,63,36,69,4,1],[23,73,28,84,2,.7],[80,60,80,80,5,.9],[80,56,80,56,3,1.1]]),
 "triomphe": dict(photo="t1", mx=.0845, my=.153, u=50.2, feet=80, y=7.9,
  line=[18.5,17.5,20,15,24,15,19.5,13.5,20,11.3,25,12.3,25.5,8.8,33,8,42,7.6,44.5,4.8,51,5.5,54,8.2,60,7.5,67,7.3,74,9.5,77,12,80.5,14,82.5,18,80,20.5,80,25,83,24.5,84,27,88,28,87,31,88.5,33,87,40,89,42,89,54,93,54.5,96,57,94,61,90,62,92,66.5,90,70,93.5,73,93,80.5,88,81,85,80,15,80,14,84,8.5,83,8,82,13,81.5,10,79.5,13,75,10,74,10,65,13,61,18,59.5,15,58.5,8.5,47,11,46.5,15,47,15.5,43,13,41,13,36,11.5,34,16,32,18,29.5,12,29,13,27,19,24.5,21,20],
  forms=[[49,43,48,64,6,1.3],[49,37,49,37,2.6,1.35],[49,66,49,74,1.7,1.2],[56,58,59,74,1.7,1.25],[27,62,24,78,6,1.2],[35,56,35,56,3,1.2],[27,64,40,74,1.9,1.25],[28,47,26,56,4,.8],[25,42,25,42,2.6,.85],[73,46,73,56,4,1.1],[74,39,74,39,2.6,1.1],[69,45,53,32,1.2,1.1],[70,60,72,76,5,1.15],[86,62,87,76,4,.8],[92,57,92,57,2.4,.8],[55,20,52,27,4,1.1],[57,14.5,57,14.5,2.6,1.2],[42,29,20,36,4,.8],[48,19,30,14,1.2,1.1],[45,78,65,78,3,1.2]]),
 "resistance": dict(photo="r1", mx=.0992, my=.165, u=51.2, feet=79.5, y=7.8,
  line=[46,13,47,9.5,50,8.8,52,10,55,13.5,55,15.5,53,17.5,58,18.3,60,16,64,14,70,17,75,23,75,28.5,77,31,79,34.5,83,38,81.5,40.5,85,41,82,43.5,84,48,88,52,87,53.5,85.5,54,85,57.5,89.5,59,91,64,90,70,87,78,83,81.5,80,80,80,79.5,20.5,79.5,20,82,14,79,11,75,12,72,9,69.5,11.5,68,10,65,14,63,12,62.5,12,59,14.5,56.5,14,52,17,48.5,15,47.5,16,44,10.5,46,15,41.5,19,36.5,20,35,25,34,23.5,32,25.5,31,26.5,24,30,18.5,36,15.5,41,14.8,43,18,47,17.5,45,15],
  forms=[[53,48,53,58,4.5,1.35],[53,42,53,42,2.7,1.4],[55,60,60,78,2,1.35],[46,62,27,78,2.1,1.2],[50,19,50,28,4.5,.9],[50,14,50,14,2.5,1.1],[43,22,33,31,1.5,.95],[58,21,53,32,1.5,1.05],[36,38,42,50,6,1],[27,41,29,45,3,1],[71,57,71,57,6.5,.8],[65,42,62,46,4,1],[73,41,85,53,1.4,1],[30,66,28,76,5,1.1],[40,59,40,59,2.4,1.2],[65,64,66,70,4,1.1],[65,58,65,58,2.4,1.1],[74,67,73,76,2.5,1.2],[33,22,33,26,6,.5],[68,22,70,27,6,.5],[22,47,33,52,1.6,.9]]),
 "paix": dict(photo="p1", mx=.0941, my=.172, u=49.8, feet=81, y=7.8,
  line=[45,13.5,53,13.5,54,19.5,53,24,58,23.5,60,25,60,22,66,21,71,20,75,22.5,75,26,77,30,81,28,80,31,82,33,81,38,81,41,85,41,83,44,87,46.5,87,50,88.5,55,85,58.5,90.5,58.5,92,62,90,66,91,70,87,70.5,89.5,74.5,85,76,87,77,85,78,83.5,82.5,80,81,18.5,81,17,84,13,83.5,11,78,11,74,14,70,9,71,10,66,8.5,62,14,62,11,58.5,9,55,10,51,14,45,16,41.5,23,41.5,17,39.5,18,37,20,35.5,20.5,29.5,24,26,25,23,30,20.5,37,22.5,39,25.5,45,24.5],
  forms=[[50,28,50,38,5.5,.95],[50,20,50,20,2.7,1.1],[53,50,52,58,4.2,1.3],[53.5,44,53.5,44,2.5,1.35],[49,62,38,79,2,1.25],[55,64,55,80,1.9,1.25],[35,46,34,52,4,1],[35,41,35,41,2.4,1],[33,66,33,78,5.5,1.2],[33,59,33,59,2.5,1.2],[67,68,66,77,4.5,1.15],[77,64,77,64,2.4,1.15],[75,42,75,46,3.2,1],[66,46,62,52,5,.8],[66,55,82,52,1.7,.9],[30,30,30,34,6,.45],[70,25,70,28,4,.4]]),
}
NC, NR = 64, 96
out = {}
for i, (name, g) in enumerate(G.items()):
    im = load(g["photo"]); w, h = im.size; P = np.array(g["line"], float).reshape(-1, 2); asp = w / h
    u0, u1, v0, v1 = P[:, 0].min() - .8, P[:, 0].max() + .8, P[:, 1].min() - .5, P[:, 1].max() + .5
    crop = im.crop((int(u0 * w / 100), int(v0 * h / 100), int(u1 * w / 100), int(v1 * h / 100)))
    put(name, crop, i * 512, 0, 512, 896, flat=.35, contrast=.85)
    big = Image.new("L", (NC * 8, NR * 8)); ImageDraw.Draw(big).polygon([((x - u0) / (u1 - u0) * NC * 8, (y - v0) / (v1 - v0) * NR * 8) for x, y in P], fill=255)
    M = np.asarray(big.resize((NC, NR), Image.BOX), float) / 255 > .4
    X, Y = np.meshgrid(u0 + (np.arange(NC) + .5) / NC * (u1 - u0), v0 + (np.arange(NR) + .5) / NR * (v1 - v0))
    mx, my = X * g["mx"], Y * g["my"]; o = ~M; o[0] = o[-1] = True; o[:, 0] = o[:, -1] = True; M = ~o
    D = np.sqrt((mx.ravel()[:, None] - mx[o][None]) ** 2 + (my.ravel()[:, None] - my[o][None]) ** 2).min(1).reshape(NR, NC)
    S = .28 + .42 * np.sqrt(np.clip(D / 1.1, 0, 1)) # the mass of the group swells from its outline
    for x0, y0, x1, y1, r, d in g["forms"]: # radius in per cent of the photograph's height
        ax, ay = x0 * asp, y0; bx, by = x1 * asp, y1; px, py = X * asp, Y; l2 = (bx - ax) ** 2 + (by - ay) ** 2
        t = np.clip(((px - ax) * (bx - ax) + (py - ay) * (by - ay)) / l2, 0, 1) if l2 else 0
        q = np.hypot(px - ax - t * (bx - ax), py - ay - t * (by - ay)) / (r * 1.15)
        S = np.maximum(S, (d + .15) * np.sqrt(np.clip(1 - q * q, 0, 1)))
    L = np.asarray(crop.convert("L").resize((NC, NR), Image.BOX), float); B = np.asarray(crop.convert("L").filter(ImageFilter.GaussianBlur(crop.width / 14)).resize((NC, NR), Image.BOX), float)
    S = np.clip(S + np.clip((L - B) / 60, -1, 1) * .22, .1, 1.7) * M # hollows are dark in these photographs
    out[name] = dict(x=[round((u0 - g["u"]) * g["mx"], 2), round((u1 - g["u"]) * g["mx"], 2)], y=[round(g["y"] + (g["feet"] - v1) * g["my"], 2), round(g["y"] + (g["feet"] - v0) * g["my"], 2)],
                     h=base64.b64encode((np.clip(S / 1.7, 0, 1) * 255).astype("uint8").tobytes()).decode())

# ---- the flat sheets: battle reliefs, spandrels, frieze, attic, ornaments
for i, (n, p, b) in enumerate([("marceau", "m1", (88, 82, 1838, 1080)), ("aboukir", "a1", (20, 22, 1890, 1050)), ("arcole", "c1", (22, 22, 1890, 1040)), ("alexandrie", "x3", (24, 24, 2440, 1348))]):
    put(n, load(p).crop(b), i * 512, 896, 512, 288)
for i, (n, p) in enumerate([("austerlitz", "z1"), ("jemmappes", "z2")]): put(n, load(p).crop((40, 40, 3800, 1120)), i * 1024, 1184, 1024, 304)
k1, k2 = load("k1"), load("k2")
put("friezeL", k1.crop((412, 1040, 3408, 1192)), 0, 1488, 2048, 104); put("atticL", k1.crop((428, 510, 3394, 828)), 0, 1592, 2048, 220)
put("atticS", k2.crop((568, 690, 2554, 1090)), 0, 1812, 1024, 204); put("friezeS", k2.crop((545, 1398, 2577, 1600)), 0, 2016, 1024, 102)
# corners of the great arch, cut so that the arch in the photograph lands on the arch of the model: 8.18 m wide, 2.84 to 9.19 m above the springing
put("spanL", load("s1").crop((85, 120, 1784, 1440)), 1024, 1812, 512, 398, flat=0); put("spanR", load("s2").crop((200, 116, 1800, 1358)), 1536, 1812, 512, 398, flat=0)
# repeating ornament
put("archi", k2.crop((600, 1600, 1200, 1745)), 0, 2118, 512, 126, flat=1); put("fascia", k2.crop((535, 1105, 1120, 1240)), 512, 2118, 512, 126, flat=1)
put("greek", load("d3").crop((40, 225, 1240, 640)), 1024, 2210, 768, 222, flat=1); put("topc", k2.crop((620, 592, 1220, 642)), 0, 2244, 512, 60, flat=1)
a = np.asarray(k1.crop((475, 345, 737, 445))).copy(); sky = (a[..., 2].astype(int) - a[..., 0]) > 28; a[sky] = np.median(a[~sky], 0); put("acro", Image.fromarray(a), 1792, 2210, 256, 222, flat=1)
sheet.save(R + "data/tex/arc_col.jpg", quality=82, optimize=True)
open(R + "src/arc-relief.js", "w").write("// Made by tools/arc-relief.py: places on the picture sheet, and the depth of the four great groups (0 = outside, 255 = 1.7 m).\nexport const AREAS = " + json.dumps(areas) + f";\nexport const COLS = {NC}, ROWS = {NR}, DEEP = 1.7;\nexport const GROUPS = " + json.dumps(out) + ";\n")
print("sheet", os.path.getsize(R + "data/tex/arc_col.jpg") // 1024, "KB")
