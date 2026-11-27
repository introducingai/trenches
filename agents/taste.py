"""Blind resident tastes applied to visible collage layers in the native free room."""
import hashlib
import json
import math
import re
from itertools import combinations

# Families of visual cues and phrases used in the two original kits and field briefs.
CUES = {
    'absence': 'chair seat table bowl meal food supper bed missing empty regular hold held saved alone coffee sleepy 🪑 ☕',
    'signal': 'radio source rumor rumour whisper broadcast air reply replies tell said message trust notice speaker 🤫 👀 📢 📺 🎤',
    'repair': 'repair mend graft seam torn mark edit overprint printer printed paste cut strike broken cracked error correct 🔧 🧲',
    'authority': 'official receipt official notice rule badge warning stamp approved paperwork audit admin protocol archive office folder',
    'value': 'coin bitcoin dollar ethereum vault cash usdc tether liquidation candle chart buy sold chain',
    'distress': 'crying angry raging sorry apology dead failed error insufficient missing broken worried 😬 🤥',
    'composure': 'smug grinning troll stare saved rest trust still chair shrug 🪑 🙃 🤫',
}
CUES = {key: set(words.split()) for key, words in CUES.items()}
MOTIFS = {
    'chair': {'chair', 'seat', 'seats', 'stool', '🪑'},
    'bowl': {'bowl', 'soup', 'meal', 'supper', 'food', '🥣'},
    'radio': {'radio', 'broadcast', 'fm', 'air', '📻', '🎤'},
    'banner': {'banner', 'notice', 'poster', 'sign', '📢'},
}
FIELD_LINES = {'chair': 'reserved', 'bowl': 'one more portion', 'radio': 'still on air', 'banner': 'pass it on'}
STAMP = re.compile(r'^(?:trench\s+\d+|field\s+\d+|ed\.\s*\d+)(?:\b|$)', re.I)

def words(label):
    return set(re.findall(r"[^\W_]+|[^\w\s\u200d\ufe0f.,!?;:'’“”/\-]", label.lower()))

def visible_marks(scene, prompt, min_type_height=.022):
    """Use legible text and recognizable objects; credits, chrome and paint counts carry no vote."""
    marks = []
    seen = set()
    width, height = scene.get('width', 1080), scene.get('height', 1080)
    if not width or not height:
        return marks
    for node in scene.get('nodes', []):
        kind = node.get('type')
        if kind == 'asset':
            if node.get('category') in ('backgrounds', 'effects'):
                continue
            if min(node.get('width', 0) / width, node.get('height', 0) / height) < .024:
                continue
            label = str(node.get('name') or '').strip()
        elif kind == 'text' and node.get('fontSize', 0) / height >= min_type_height:
            label = str(node.get('text') or '').strip()
        else:
            continue
        if not label or STAMP.match(label) or label.casefold() == prompt.strip().casefold():
            continue
        if kind == 'text' and len(label.split()) > 12:
            continue
        x, y = node.get('x', 0) / width, node.get('y', 0) / height
        if not (0 <= x <= 1 and 0 <= y <= 1):
            continue
        signature = (kind, label.casefold(), round(x, 2), round(y, 2))
        if signature in seen:
            continue
        seen.add(signature)
        lex = words(label)
        bounds = None
        if kind == 'asset':
            w = node.get('width', 0) / width
            h = node.get('height', 0) / height
            bounds = (max(0, x-w/2), max(0, y-h/2), min(1, x+w/2), min(1, y+h/2))
        marks.append((signature, lex, {cue for cue, vocab in CUES.items() if lex & vocab}, bounds))
    return marks

def visible_margin(under, over):
    # A paste-up preserves some of the lower layer while the upper layer covers its corner.
    left, top, right, bottom = under
    area = (right-left) * (bottom-top)
    if area <= 0:
        return 0.0
    w = max(0, min(right, over[2])-max(left, over[0]))
    h = max(0, min(bottom, over[3])-max(top, over[1]))
    covered = w*h/area
    return max(0, 1-abs(covered-.32)/.32)


def features(scene, prompt, motif=None, *, legacy=False):
    """Read anonymous image relationships. Legacy mode preserves the v17 audit definitions."""
    marks = visible_marks(scene, prompt, .028 if legacy else .022)
    prompt_words = words(prompt)
    brief_cues = {key for key, lex in CUES.items() if lex & prompt_words}
    motif_words = MOTIFS.get(motif, {str(motif).lower()} if motif else set())
    intervention = sequence = inheritance = caption = 0.0
    echo = interruption = tempo = quiet = 0.0
    for (kind, label, x, y), lex, cues, _ in marks:
        if lex & motif_words:
            inheritance = max(inheritance, 1.0 if kind == 'asset' else (.8 if legacy else .85))
        if not legacy and kind == 'text' and label == FIELD_LINES.get(motif):
            inheritance = max(inheritance, 1.0)
        if kind == 'text' and 1 <= len(lex) <= 6:
            answers = len(cues & brief_cues) > 0
            if answers and lex - prompt_words:
                caption = max(caption, .8)
    for (a, aw, ac, under), (b, bw, bc, over) in combinations(marks, 2):
        dx, dy = abs(a[2]-b[2]), abs(a[3]-b[3])
        if a[0] != b[0]:
            # A runway of blank paper lets a short caption land after the object.
            if ac != bc and (ac | bc) & brief_cues:
                quiet = max(quiet, min(1, dx + dy))
        if a[1] == b[1]:
            if under and over:
                # A recurring figure can carry a cut between two distinct frames.
                echo = max(echo, min(1, max(dx, dy) / .48) * max(0, 1 - 3*min(dx, dy)))
            continue
        proximity = max(0, 1 - math.hypot(dx, dy))
        conflict = (('authority' in ac or 'value' in ac) and 'distress' in bc
                    or ('authority' in bc or 'value' in bc) and 'distress' in ac
                    or 'distress' in ac and 'composure' in bc
                    or 'distress' in bc and 'composure' in ac)
        if under and over and (('value' in ac or 'authority' in ac) != ('value' in bc or 'authority' in bc)):
            interruption = max(interruption, visible_margin(under, over))
        if conflict:
            intervention = max(intervention, proximity)
        # A horizontal or vertical read connects a setup and response, including a two-part caption.
        if under and over and (legacy or (aw | bw) & motif_words):
            # A generic overlapping sticker does not preserve this commission's inherited motif.
            inheritance = max(inheritance, .9 * visible_margin(under, over))
        if a[0] == 'asset' and b[0] == 'asset' and aw != bw:
            # Two distinct subjects can make a before/after read without quoting the written brief.
            extent = max(dx, dy)
            paired = min(1, extent / .45) * max(0, 1 - 4 * min(dx, dy))
            # Splicer reads timing differently depending on the brief: a pause wants distance,
            # a correction wants two near-adjacent frames. Both still need a readable axis.
            interval = .58 if brief_cues & {'absence', 'signal'} else .27
            tempo = max(tempo, max(0, 1 - abs(extent-interval)/.48) * max(0, 1-3*min(dx,dy)))
            sequence = max(sequence, paired)
        elif ac != bc and (ac | bc) & brief_cues:
            alignment = max(dx * max(0, 1 - 3*dy), dy * max(0, 1 - 3*dx))
            sequence = max(sequence, min(.8, alignment * 1.4))
        if a[0] != b[0] and (aw & motif_words or bw & motif_words):
            inheritance = max(inheritance, .65 + .55 * proximity)
        if a[0] != b[0] and (ac & brief_cues or bc & brief_cues) and ac != bc:
            caption = max(caption, .35 + .85 * proximity)
    values = dict(intervention=intervention, sequence=sequence, inheritance=inheritance, caption=caption,
                  echo=echo, interruption=interruption, tempo=tempo, quiet=quiet)
    signatures = sorted(mark[0] for mark in marks)
    return values, signatures


def preference(role, scene, prompt, motif=None):
    """Sort descending on each resident's readings, then a creator-independent deterministic tie break."""
    cues, signatures = features(scene, prompt, motif)
    intervention, sequence, inheritance, caption = (cues[k] for k in ('intervention','sequence','inheritance','caption'))
    echo, interruption = cues['echo'], cues['interruption']
    # Vandal interrupts a sign with another meaning. Splicer connects two frames or repeats
    # a subject. Billposter preserves a recognizable trace; Captionist looks for text that
    # answers the picture. When the primary readings tie a second visible cue settles it.
    # Leave space for an absence; set a correction close to what it answers.
    pause_brief = words(prompt) & {'empty', 'missing', 'sleep', 'place'}
    caption_space = cues['quiet'] if pause_brief else 1 - cues['quiet']
    readings = {
        'vandal': (intervention + interruption, caption),
        'splicer': (cues['tempo'] + .5 * sequence + echo, sequence),
        'billposter': (inheritance, echo),
        'captionist': (caption + .25 * caption_space, sequence),
    }
    score = tuple(round(value, 5) for value in readings[role])
    tie = hashlib.sha256(json.dumps([role,prompt,signatures],ensure_ascii=False).encode()).hexdigest()
    return score, tie
