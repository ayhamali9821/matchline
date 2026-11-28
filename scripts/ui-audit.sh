#!/usr/bin/env bash
# InternMatch UI audit: counts the code signals that make the UI look generic.
# Usage: bash scripts/ui-audit.sh [path ...]
# Default path: src/app (src/imports holds pasted Figma Make prompts, not app code). Run from the project root. Lower is better for every line.
set -u
paths=("$@"); [ ${#paths[@]} -eq 0 ] && paths=(src/app)
inc=(--include=*.tsx --include=*.ts --include=*.jsx)
count() { grep -rhoE "$1" "${inc[@]}" "${paths[@]}" 2>/dev/null | wc -l | tr -d ' '; }

echo "InternMatch UI audit — ${paths[*]}"
echo "raw Tailwind palette colors (bg-blue-500…)  : $(count '\b(bg|text|border|ring|from|via|to|fill|stroke)-(slate|gray|zinc|neutral|stone|red|orange|amber|yellow|lime|green|emerald|teal|cyan|sky|blue|indigo|violet|purple|fuchsia|pink|rose)-[0-9]{2,3}\b')"
echo "hex colors in components                    : $(count '#[0-9A-Fa-f]{6}\b|#[0-9A-Fa-f]{3}\b')"
echo "inline style={{…}}                          : $(count 'style=\{\{')"
echo "blue/indigo→purple gradients                : $(count 'from-(blue|indigo|sky)-[0-9]+( via-[a-z]+-[0-9]+)? to-(purple|violet|fuchsia|indigo)-[0-9]+')"
echo "arbitrary px/rem values (text-[…], p-[…])   : $(count '\b(text|p|px|py|m|mx|my|gap|w|h|rounded)-\[[0-9.]+(px|rem)\]')"
echo "distinct radius utilities                   : $(grep -rhoE '\brounded(-[a-z0-9]+)?\b' "${inc[@]}" "${paths[@]}" 2>/dev/null | sort -u | wc -l | tr -d ' ')"
echo "files over 800 lines                        : $(find "${paths[@]}" -name '*.tsx' -exec wc -l {} + 2>/dev/null | awk '$2!="total" && $1>800' | wc -l | tr -d ' ')"
fonts_css=src/styles/fonts.css
if [ -f "$fonts_css" ] && [ ! -s "$fonts_css" ]; then echo "fonts.css                                   : EMPTY (system-ui only)"; fi
