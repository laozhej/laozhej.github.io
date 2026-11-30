"""Cut Zhuque Fangsong (Sakura Archive's titles, display names and navigation) for the site.

The site serves the face in two layers, like its other self-hosted fonts (docs/THEMES.md, 自托管字体):
  1. public/fonts/site/zhuque-fangsong.woff2 — the characters Ema's pages set in it, preloaded;
  2. src/core/fonts/zhuque/ — the whole face split into unicode-range pieces, so a character
     that a later page adds still shows in Zhuque Fangsong instead of falling to another serif.

Source: ZhuqueFangsong-Regular.ttf from https://github.com/TrionesType/zhuque/releases/tag/v0.212
(ZhuqueFangsong-v0.212.zip, sha256 bb8b661a…c062). SIL OFL 1.1, public/licenses/zhuque-fangsong-OFL.txt.
Needs fontTools with Brotli, for example:

  uvx --from 'fonttools[woff]' python -I scripts/zhuque-fangsong.py pieces ZhuqueFangsong-Regular.ttf
  uvx --from 'fonttools[woff]' python -I scripts/zhuque-fangsong.py subset ZhuqueFangsong-Regular.ttf chars.txt

`subset` keeps every character the current file already has and adds those in chars.txt (a UTF-8 file
of the characters the built pages set in "Site Zhuque"; how to collect them is in docs/THEMES.md).
"""
import hashlib, io, re, sys
from pathlib import Path
from fontTools import subset
from fontTools.ttLib import TTFont

ROOT = Path(__file__).resolve().parent.parent
SOURCE_SHA256 = "558c62730844fe54ba220146ed62f859d4e2880188d92d985f8921c6e3743bc4"  # ZhuqueFangsong-Regular.ttf in that zip
LAYER_ONE = ROOT / "public/fonts/site/zhuque-fangsong.woff2"
PIECES = ROOT / "src/core/fonts/zhuque"
# Google's frequency-ordered slices of Noto Serif SC, then TC and JP, as Fontsource ships them.
SLICES = [ROOT / f"node_modules/@fontsource-variable/noto-serif-{lang}/wght.css" for lang in ("sc", "tc", "jp")]
MIN_PIECE, MAX_LEFTOVER = 40, 240


def cut(font_path, codepoints, out):
    options = subset.Options()
    options.flavor = "woff2"
    options.layout_features = ["*"]
    options.name_IDs = ["*"]
    options.name_languages = ["*"]
    options.notdef_outline = True
    options.drop_tables += ["DSIG"]
    font = TTFont(font_path, recalcTimestamp=False)  # keep the release's date so runs are reproducible
    subsetter = subset.Subsetter(options)
    subsetter.populate(unicodes=sorted(codepoints))
    subsetter.subset(font)
    buffer = io.BytesIO()
    font.flavor = "woff2"
    font.save(buffer)
    out.write_bytes(buffer.getvalue())
    return len(buffer.getvalue())


def ranges(codepoints):
    out, run = [], []
    for cp in sorted(codepoints):
        if run and cp == run[-1] + 1:
            run.append(cp)
            continue
        if run:
            out.append(run)
        run = [cp]
    if run:
        out.append(run)
    return ",".join(f"U+{r[0]:x}" if len(r) == 1 else f"U+{r[0]:x}-{r[-1]:x}" for r in out)


def slices(css):
    found = []
    for match in re.finditer(r"unicode-range:\s*([^;]+);", css.read_text(encoding="utf8")):
        cps = set()
        for part in match.group(1).split(","):
            a, _, b = part.strip()[2:].partition("-")
            cps.update(range(int(a, 16), int(b or a, 16) + 1))
        found.append(cps)
    return found


def plan(charset):
    """SC slices first (most of the face), then TC and JP for the characters SC does not cover,
    then whatever is left in code point order; small neighbours are merged so no piece is tiny."""
    left, groups = set(charset), []
    for index, css in enumerate(SLICES):
        bucket = set()
        for piece in slices(css):
            take = left & piece
            if not take:
                continue
            left -= take
            if index == 0:
                groups.append(take)
                continue
            bucket |= take
            if len(bucket) >= MAX_LEFTOVER:
                groups.append(bucket)
                bucket = set()
        if bucket:
            groups.append(bucket)
    rest = sorted(left)
    for start in range(0, len(rest), MAX_LEFTOVER):
        groups.append(set(rest[start:start + MAX_LEFTOVER]))
    merged = []
    for group in groups:
        if merged and (len(group) < MIN_PIECE or len(merged[-1]) < MIN_PIECE):
            merged[-1] |= group
        else:
            merged.append(set(group))
    return merged


def check_source(font_path):
    digest = hashlib.sha256(Path(font_path).read_bytes()).hexdigest()
    if digest != SOURCE_SHA256:
        sys.exit(f"expected ZhuqueFangsong-Regular.ttf from the v0.212 release, got sha256 {digest}")
    return digest


def main():
    mode, font_path, *rest = sys.argv[1:]
    digest = check_source(font_path)
    charset = set(TTFont(font_path).getBestCmap())
    if mode == "pieces":
        PIECES.mkdir(parents=True, exist_ok=True)
        for old in PIECES.glob("zhuque-fangsong-*.woff2"):
            old.unlink()
        faces, total = [], 0
        for index, group in enumerate(plan(charset)):
            name = f"zhuque-fangsong-{index}.woff2"
            total += cut(font_path, group, PIECES / name)
            faces.append(
                "@font-face {\n"
                '  font-family: "Zhuque Fangsong";\n'
                "  font-style: normal;\n"
                "  font-display: swap;\n"
                "  font-weight: 100 900;\n"
                f'  src: url(./{name}) format("woff2");\n'
                f"  unicode-range: {ranges(group)};\n"
                "}\n"
            )
        header = (
            "/* Zhuque Fangsong v0.212 (TrionesType, SIL OFL 1.1), the whole face split by unicode-range for\n"
            "   characters that public/fonts/site/zhuque-fangsong.woff2 does not have yet. Generated by\n"
            f"   scripts/zhuque-fangsong.py from ZhuqueFangsong-Regular.ttf (sha256 {digest}). Do not edit. */\n"
        )
        (PIECES / "zhuque-fangsong.css").write_text(header + "\n".join(faces), encoding="utf8")
        print(f"{len(faces)} pieces, {len(charset)} characters, {total / 1024:.0f} KB")
    elif mode == "subset":
        wanted = {ord(c) for c in Path(rest[0]).read_text(encoding="utf8") if not c.isspace() or c == " "}
        have = set(TTFont(LAYER_ONE).getBestCmap()) if LAYER_ONE.exists() else set()
        missing = sorted(wanted - charset)
        if missing:
            print("not in Zhuque Fangsong (left to the Noto Serif fallback):", "".join(chr(c) for c in missing))
        keep = (have | wanted) & charset
        size = cut(font_path, keep, LAYER_ONE)
        added = sorted(keep - have)
        print(f"{len(keep)} characters ({len(added)} added: {''.join(chr(c) for c in added)}), {size / 1024:.0f} KB")
    else:
        sys.exit(__doc__)


if __name__ == "__main__":
    main()
