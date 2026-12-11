"""
Construit le plan du vide-grenier (src/data/plan-vide-grenier.json) à partir du
fichier Excel de l'école, où chaque case bordée est un mètre d'étalage.

    python3 -I scripts/vide-grenier/plan-depuis-excel.py "reservations places.xlsx"

- une case entourée de bordures (fines ou épaisses) = un mètre vendable ;
- les bordures épaisses isolées = murs, redessinés sur la carte ;
- les mètres côte à côte forment une « rangée » : on ne réserve que des mètres
  qui se suivent dans une même rangée.
Les zones et leurs noms sont définis ci-dessous (lignes de la feuille).
À relancer si le plan change, puis vérifier le résultat sur /gestion-vide-grenier.
"""
import json, re, sys, zipfile
from pathlib import Path

ZONES = [  # (code, nom, première ligne, dernière ligne, intérieur)
    ('A', 'Cour avant', 1, 10, False),
    ('H', 'Hall de l’école', 11, 24, True),
    ('C', 'Cour de l’école', 25, 35, False),
    ('P', 'Allée du portail', 36, 999, False),
]

z = zipfile.ZipFile(sys.argv[1])
lire = lambda n: z.read(n).decode('utf-8')
styles = lire('xl/styles.xml')
bordures = re.findall(r'<border[ >](.*?)</border>', styles, re.S)
xfs = re.findall(r'<xf [^>]*?(?:/>|>.*?</xf>)', re.search(r'<cellXfs[^>]*>(.*?)</cellXfs>', styles, re.S).group(1), re.S)
bord_xf = [dict(re.findall(r'<(left|right|top|bottom) style="(\w+)"', bordures[int(re.search(r'borderId="(\d+)"', x).group(1))])) for x in xfs]

def col(c):
    n = 0
    for ch in c: n = n * 26 + ord(ch) - 64
    return n

cases = {}
for c, r, a in re.findall(r'<c r="([A-Z]+)(\d+)"([^>]*?)(?:/>|>)', lire('xl/worksheets/sheet1.xml')):
    m = re.search(r's="(\d+)"', a)
    if m: cases[(int(r), col(c))] = bord_xf[int(m.group(1))]

# Un mètre : bordé sur 4 côtés (ou 3, quand le bas est la bordure de la case du dessous)
def est_metre(b):
    return len(b) == 4 or (len(b) == 3 and 'bottom' not in b)
metres = {k for k, b in cases.items() if est_metre(b)}

# Rangées : suites horizontales, puis verticales pour les mètres restants
rangees, pris = [], set()
for (r, c) in sorted(metres):
    if (r, c) in pris or (r, c - 1) in metres: continue
    suite = [(r, c)]
    while (r, suite[-1][1] + 1) in metres: suite.append((r, suite[-1][1] + 1))
    if len(suite) > 1:
        rangees.append(suite); pris.update(suite)
for (c, r) in sorted((c, r) for r, c in metres):
    if (r, c) in pris or (r - 1, c) in metres and (r - 1, c) not in pris: continue
    suite = [(r, c)]
    while (suite[-1][0] + 1, c) in metres and (suite[-1][0] + 1, c) not in pris: suite.append((suite[-1][0] + 1, c))
    rangees.append(suite); pris.update(suite)

def zone(r):
    return next(zn for zn in ZONES if zn[2] <= r <= zn[3])

plan = {'source': Path(sys.argv[1]).name, 'largeur': max(c for _, c in cases), 'hauteur': max(r for r, _ in cases), 'zones': [], 'rangees': [], 'murs': []}
for code, nom, *_ , interieur in ZONES:
    plan['zones'].append({'code': code, 'nom': nom, 'interieur': interieur})
compte = {}
for suite in sorted(rangees, key=lambda s: (zone(s[0][0])[0] != 'A', ZONES.index(zone(s[0][0])), s[0])):
    code = zone(suite[0][0])[0]
    compte[code] = compte.get(code, 0) + 1
    rid = f'{code}{compte[code]}'
    plan['rangees'].append({
        'id': rid, 'zone': code,
        'metres': [{'id': f'{rid}-{i + 1}', 'x': c - 1, 'y': r - 1} for i, (r, c) in enumerate(suite)],
    })

# Murs : bordures épaisses, fusionnées en segments
segs = set()
for (r, c), b in cases.items():
    for cote, s in b.items():
        if s != 'medium': continue
        x, y = c - 1, r - 1
        segs.add({'top': (x, y, x + 1, y), 'bottom': (x, y + 1, x + 1, y + 1), 'left': (x, y, x, y + 1), 'right': (x + 1, y, x + 1, y + 1)}[cote])
def fusion(segs, horiz):
    # horizontaux triés par ligne puis colonne, verticaux par colonne puis ligne
    lignes = sorted((s for s in segs if (s[1] == s[3]) == horiz), key=lambda s: (s[1], s[0]) if horiz else (s[0], s[1]))
    out = []
    for s in lignes:
        if out and horiz and out[-1][1] == s[1] and out[-1][2] == s[0]: out[-1][2] = s[2]
        elif out and not horiz and out[-1][0] == s[0] and out[-1][3] == s[1]: out[-1][3] = s[3]
        else: out.append(list(s))
    return out
plan['murs'] = fusion(segs, True) + fusion(segs, False)

total = sum(len(r['metres']) for r in plan['rangees'])
sortie = Path(__file__).resolve().parents[2] / 'src/data/plan-vide-grenier.json'
sortie.write_text(json.dumps(plan, ensure_ascii=False, indent=1) + '\n', encoding='utf-8')
print(f'{total} mètres, {len(plan["rangees"])} rangées, {len(plan["murs"])} murs -> {sortie}')
for zn in ZONES:
    rs = [r for r in plan['rangees'] if r['zone'] == zn[0]]
    print(f'  {zn[1]} : {sum(len(r["metres"]) for r in rs)} m en {len(rs)} rangées ({", ".join(r["id"] + "=" + str(len(r["metres"])) for r in rs)})')
