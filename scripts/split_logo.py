#!/usr/bin/env python3
"""Split the official antragplus lockup SVG into mark + wordmark SVGs.

The official file (upload/antragplus.svg, viewBox 0 0 121 25) contains 14 paths:
  · paths 1-4   = the icon mark   (cyan #25CAE5 + blue #235EE7)
  · paths 5-10  = "antrag" (#293568)
  · paths 11-14 = "plus"   (#235EE7)
True geometry bounds (read from the path data):
  · mark      x 2.98096 → 23.1708,  y 2.27246 → 22.7272
  · wordmark  x 29.4648 → 118.019,  y 4.64746 → 20.1687
"""
import re

SRC = "/home/z/my-project/upload/antragplus.svg"
svg = open(SRC).read()
paths = re.findall(r'<path d="([^"]+)" fill="([^"]+)"/>', svg)
assert len(paths) == 14, f"expected 14 paths, got {len(paths)}"

mark, word = paths[:4], paths[4:]

def write(out, group, vb, log):
    body = "\n".join(f'<path d="{d}" fill="{f}"/>' for d, f in group)
    open(out, "w").write(
        f'<svg viewBox="{vb}" fill="none" xmlns="http://www.w3.org/2000/svg">\n{body}\n</svg>\n'
    )
    print(f"{out}: viewBox {vb}  ({log})")

# Square canvas for the mark (used at h-9 w-9), centred with a whisper of air
write("/home/z/my-project/public/brand/logo-mark.svg", mark,
      "2.45 1.87 21.26 21.26", "square, centred")
# Wordmark only, for the preloader lockup
write("/home/z/my-project/public/brand/logo-wordmark.svg", word,
      "29.06 4.25 89.36 16.32", "antrag + plus")
