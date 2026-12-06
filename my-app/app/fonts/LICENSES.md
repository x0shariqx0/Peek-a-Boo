# Self-hosted fonts

Loaded with `next/font/local` (CSP `font-src 'self'`; no Google Fonts).

| Files | Family | License |
|---|---|---|
| `albert-sans/albert-sans-latin.woff2` (variable, 100–900) | Albert Sans, by Andreas Rasmussen | SIL Open Font License 1.1 |
| `FiraCode-Regular.woff2`, `FiraCode-Medium.woff2`, `FiraCode-SemiBold.woff2` (lossless WOFF2 of the upstream `.ttf` files kept alongside) | Fira Code, by Nikita Prokopov | SIL Open Font License 1.1 |

Fira Code is copied from the Ubuntu `fonts-firacode` package. Albert Sans is the Google Fonts WOFF2 build (latin subset).

`fira-code/FiraCode-<weight>-core.woff2` and `-rest.woff2` are subsets of the same upstream `.ttf` files (made with fontTools by `.design-pass/tools/split-fonts.sh`; all OpenType layout features kept). The app loads these; the whole-font `.woff2` files above are kept as the unsplit reference. Subsetting is a modification the OFL permits. Fira Code's copyright notice declares no Reserved Font Name, so the subsets keep the family name; the copyright and license entries in each file's name table are kept.
