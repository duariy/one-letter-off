"""Gets the six starter genes from Ensembl and their ClinVar records, and writes data/genes.js.
Run: python3 build/build_genes.py"""
import datetime, json, re, time, urllib.parse, urllib.request
from pathlib import Path

GENES = [  # symbol, Ensembl transcript, matching RefSeq transcript, what it makes, a well-known change to start with, a note about it
    ('HBB', 'ENST00000335295', 'NM_000518', 'Makes part of haemoglobin, which carries oxygen in your blood.', '20A>T', 'The sickle cell change. Older books call it E6V because they don’t count the first block.'),
    ('INS', 'ENST00000381330', 'NM_000207', 'Makes insulin, which lets sugar move from blood into cells.', '94G>A', 'A swap linked to diabetes that starts in the first months of life.'),
    ('SOD1', 'ENST00000270142', 'NM_000454', 'Makes an enzyme that clears a harmful form of oxygen.', '14C>T', 'One of the best-known changes linked to inherited ALS, often called A4V.'),
    ('GJB2', 'ENST00000382848', 'NM_004004', 'Makes tiny channels between cells that the inner ear relies on.', '35del', 'One missing G. It’s a common cause of inherited hearing loss.'),
    ('TP53', 'ENST00000269305', 'NM_000546', 'Makes p53, which helps stop damaged cells from dividing.', '637C>T', 'Also written R213*. The star means stop.'),
    ('RHO', 'ENST00000296271', 'NM_000539', 'Makes rhodopsin, which lets your eyes pick up dim light.', '68C>A', 'A swap linked to an inherited form of vision loss.')]
NCBI = 'https://eutils.ncbi.nlm.nih.gov/entrez/eutils/'
NAME = re.compile(r'(NM_\d+)\.\d+\(\w+\):c\.((\d+)([ACGT])>([ACGT])|(\d+)(?:del|dup)|(\d+)_(\d+)ins[ACGT])(?= |$)')

def get(url):
    for wait in (2, 5, 0):
        try: return json.load(urllib.request.urlopen(urllib.request.Request(url, headers={'User-Agent': 'one-letter-off-build'}), timeout=40))
        except Exception as e: err = e; time.sleep(wait)
    raise err

def group(call):  # ClinVar's labels, sorted into six groups
    c = call.lower()
    if 'conflicting' in c: return 'mixed'
    if c.startswith('pathogenic'): return 'linked'
    if c.startswith('likely pathogenic'): return 'likely'
    if 'uncertain' in c: return 'unsure'
    if c.startswith(('benign', 'likely benign')): return 'fine'
    return 'other'

out = {}
for sym, enst, nm, makes, famous, note in GENES:
    seq = get(f'https://rest.ensembl.org/sequence/id/{enst}?type=cds;content-type=application/json')['seq']
    assert seq[:3] == 'ATG' and seq[-3:] in ('TAA', 'TAG', 'TGA') and len(seq) % 3 == 0, sym
    ids = get(NCBI + 'esearch.fcgi?' + urllib.parse.urlencode(dict(db='clinvar', term=f'{sym}[gene]', retmode='json', retmax=9000)))['esearchresult']['idlist']
    seen, wrong = {}, 0
    for k in range(0, len(ids), 450):
        time.sleep(.4)  # NCBI allows three requests a second
        res = get(NCBI + 'esummary.fcgi?db=clinvar&retmode=json&id=' + ','.join(ids[k:k + 450]))['result']
        for i in res['uids']:
            m = NAME.match(res[i].get('title', ''))
            if not m or m[1] != nm: continue
            pos = int(m[3] or m[6] or m[7])
            if pos > len(seq): continue
            if m[4] and seq[pos - 1] != m[4]: wrong += 1; continue
            seen[m[2]] = [int(i), group((res[i].get('germline_classification') or {}).get('description', ''))]
    print(sym, len(seq), 'letters,', len(ids), 'records,', len(seen), 'one-letter changes kept,', wrong, 'did not match; famous:', famous, seen.get(famous), flush=True)
    assert famous in seen
    out[sym] = dict(symbol=sym, transcript=enst, refseq=nm, makes=makes, famous=famous, note=note, seq=seq, seen=seen)
root = Path(__file__).resolve().parent.parent
(root / 'data/genes.js').write_text('// Made by build/build_genes.py\nvar CHECKED = ' + json.dumps(datetime.date.today().isoformat()) + ';\nvar GENES = {\n'
    + ',\n'.join(json.dumps(k) + ': ' + json.dumps(v, ensure_ascii=False, separators=(',', ':')) for k, v in out.items()) + '\n};\n')
