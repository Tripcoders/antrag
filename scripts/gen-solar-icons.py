#!/usr/bin/env python3
"""Generate src/components/icons/solar.tsx from @iconify-json/solar.

Two styles are emitted:

· Linear  — Solar outline icons at a bold 2.5px stroke (the design-system
  default). Solar "-linear" icons ship with stroke-width 1.5, so the
  generator rewrites every stroke-width before emitting the component.
· Bold duotone — Solar filled duotone icons (solid glyph + 50% backdrop),
  used where the UI "speaks" to the user: the live feed, statuses.

BODY_OVERRIDES pins hand-tuned bodies so a regeneration never loses them.
"""
import json
import re
import os

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC = os.path.join(ROOT, "node_modules/@iconify-json/solar/icons.json")
OUT = os.path.join(ROOT, "src/components/icons/solar.tsx")

# componentName -> iconify name (all "-linear" variants = true outline icons)
ICONS = {
    # navigation
    "IcLayers": "layers-minimalistic-linear",
    "IcUsersGroup": "users-group-two-rounded-linear",
    "IcDangerTriangle": "danger-triangle-linear",
    "IcDangerCircle": "danger-circle-linear",
    "IcCloseCircle": "close-circle-linear",
    "IcAltArrowRight": "alt-arrow-right-linear",
    "IcAltArrowDown": "alt-arrow-down-linear",
    "IcChevronRight": "alt-arrow-right-linear",
    "IcCheck": "check-linear",
    # strategy view
    "IcFolderOpen": "folder-open-linear",
    "IcRocket": "rocket-2-linear",
    "IcCrown": "crown-minimalistic-linear",
    "IcBranching": "branching-paths-down-linear",
    "IcMagnet": "magnet-linear",
    "IcBuildings": "buildings-2-linear",
    "IcRoute": "route-linear",
    "IcShieldCheck": "shield-check-linear",
    # agents view
    "IcRadar": "radar-2-linear",
    "IcPauseCircle": "pause-circle-linear",
    "IcCheckCircle": "check-circle-linear",
    "IcPaperclip": "paperclip-linear",
    "IcSort": "sort-linear",
    "IcSortTopDown": "sort-from-top-to-bottom-linear",
    "IcEuro": "euro-linear",
    "IcGraphUp": "graph-new-up-linear",
    "IcSortAlpha": "sort-by-alphabet-linear",
    "IcWidget": "widget-4-linear",
    "IcList": "list-linear",
    # sidebar / drawer
    "IcQuestion": "chat-round-question-mark-linear",
    "IcClipboardList": "clipboard-list-linear",
    "IcCloudUpload": "cloud-upload-linear",
    "IcFilePen": "file-pen-linear",
    "IcDocumentText": "document-text-linear",
    "IcFileCheck": "file-check-linear",
    "IcQuote": "chat-round-quote-linear",
    "IcSend": "plain-2-linear",
    "IcRestart": "restart-linear",
    "IcClock": "clock-circle-linear",
    "IcCalendar": "calendar-minimalistic-linear",
}

# componentName -> iconify name ("line-duotone" = thick outline drawing with
# a softened 50%-opacity dual-tone accent — the feed's visual voice)
DUOTONE_ICONS = {
    # live feed — what the agent is doing, at a glance
    "IcVerifiedCheckDuotone": "verified-check-line-duotone",      # finished — badge with check
    "IcPauseCircleDuotone": "pause-circle-line-duotone",          # blocked / paused
    "IcFileCheckDuotone": "file-check-line-duotone",              # document verified
    "IcRocketDuotone": "rocket-2-line-duotone",                   # autopilot / self-resolved
    "IcBookDuotone": "book-2-line-duotone",                       # 1 · reading the guidelines
    "IcMagnetWaveDuotone": "magnet-wave-line-duotone",            # 2 · matching your project
    "IcPenNewSquareDuotone": "pen-new-square-line-duotone",       # 3 · drafting
    "IcNotebookDuotone": "notebook-line-duotone",                 # 4 · writing
    "IcCalculatorDuotone": "calculator-minimalistic-line-duotone",# 5 · building the Kostenplan
    "IcShieldCheckDuotone": "shield-check-line-duotone",          # 6 · compliance check
    "IcMagicStickDuotone": "magic-stick-3-line-duotone",          # 7 · final polish
}

# Hand-tuned bodies that must survive regeneration (batch 8: the retry
# icon is a pure counter-clockwise arrow — no circle).
BODY_OVERRIDES = {
    "restart-linear": '<g fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="2.5"><path d="M3 4.5V10h5.5"/><path d="M3.53 14.7a9 9 0 1 0 2.05-9.16L3 10"/></g>',
}

STROKE = "2.5"

def to_pascal(name: str) -> str:
    return "".join(p.capitalize() for p in re.split(r"[-_]", name))

def body_for(icons: dict, aliases: dict, icon_name: str) -> str:
    if icon_name in BODY_OVERRIDES:
        return BODY_OVERRIDES[icon_name]
    if icon_name in icons:
        return icons[icon_name]["body"]
    if icon_name in aliases:
        a = aliases[icon_name]
        return a.get("body", icons[a["parent"]]["body"])
    raise SystemExit(f"ICON MISSING: {icon_name}")

def main() -> None:
    data = json.load(open(SRC))
    icons = data["icons"]
    aliases = data.get("aliases", {})

    const_blocks = []
    map_entries = []
    export_blocks = []
    seen: dict[str, str] = {}  # iconify name -> const name

    def emit(comp: str, icon_name: str, duotone: bool) -> None:
        body = body_for(icons, aliases, icon_name)
        body = body.replace('stroke-width="1.5"', f'stroke-width="{STROKE}"')
        if icon_name in seen:
            const_name = seen[icon_name]
        else:
            const_name = "BODY_" + to_pascal(icon_name)
            seen[icon_name] = const_name
            const_blocks.append(f"const {const_name} = {json.dumps(body)};")
            map_entries.append(f'  "{icon_name}": {const_name},')
        if duotone:
            export_blocks.append(f"""export function {comp}({{
  size = 20,
  className,
  style,
}}: Omit<SolarIconProps, "strokeWidth">) {{
  return (
    <svg
      viewBox="0 0 24 24"
      width={{size}}
      height={{size}}
      fill="none"
      aria-hidden="true"
      className={{className}}
      style={{style}}
      dangerouslySetInnerHTML={{{{ __html: {const_name} }}}}
    />
  );
}}
""")
        else:
            export_blocks.append(f"""export function {comp}({{
  size = 20,
  strokeWidth = {STROKE},
  className,
  style,
}}: SolarIconProps) {{
  return (
    <svg
      viewBox="0 0 24 24"
      width={{size}}
      height={{size}}
      fill="none"
      aria-hidden="true"
      className={{className}}
      style={{style}}
      dangerouslySetInnerHTML={{{{ __html: {const_name}.replaceAll('stroke-width=\\"{STROKE}\\"', `stroke-width="${{strokeWidth}}"`) }}}}
    />
  );
}}
""")

    for comp, icon_name in ICONS.items():
        emit(comp, icon_name, duotone=False)
    for comp, icon_name in DUOTONE_ICONS.items():
        emit(comp, icon_name, duotone=True)

    file_body = f"""/** AUTO-GENERATED by scripts/gen-solar-icons.py — do not edit by hand. */
/* Solar icons (https://siatri.com/solar): bold 2.5px outlines + line-duotone. */
import type {{ CSSProperties }} from "react";

export interface SolarIconProps {{
  size?: number;
  /** Bold outline thickness — the design system default is {STROKE}px. */
  strokeWidth?: number;
  className?: string;
  style?: CSSProperties;
}}

""" + "\n\n".join(const_blocks) + "\n\nexport const SOLAR_BODIES: Record<string, string> = {\n" + "\n".join(map_entries) + "\n};\n\n" + "\n".join(export_blocks)

    os.makedirs(os.path.dirname(OUT), exist_ok=True)
    with open(OUT, "w") as f:
        f.write(file_body)
    print(f"wrote {OUT} with {len(ICONS)} linear + {len(DUOTONE_ICONS)} line-duotone icons")

if __name__ == "__main__":
    main()
