# Am I a Dalit?

Search Nepal's gazetted list of surnames used by Dalit communities (Nepal Rajpatra, Part 5, Vol. 76, No. 36, 2083/06/08 B.S.) in English or Nepali, and read a sourced explainer of what the list means.

## Run / deploy

```bash
npm install
npm run dev        # local
npm run build      # -> dist/
npx vercel --prod  # deploy (Vercel auto-detects Vite; vercel.json included)
```

It is a fully static site: search runs in the browser and nothing typed is sent to a server (the query lives in the URL hash).

## Data

- `data/raw/pages_*.json`: hand transcriptions of the 11 scanned PDF pages (the PDF has no text layer). Each entry has the Devanagari text, serial number, PDF page, gazette page, a primary romanisation and common variant spellings. Readings that were hard to make out are listed under `uncertain`.
- `data/ndc_suspension_2083-08-09.json`: the 40 surnames the National Dalit Commission recommended suspending on 2083/08/09.
- `scripts/build_data.py`: merges the above into `src/data/surnames.json`. It checks that serials run 1…n in every group and that every suspension item matches an entry. Re-run it after editing the raw data: `python3 -I scripts/build_data.py`.
- `public/pages/*.webp`: page scans for the in-site viewer.

Explainer copy and sources are in `src/research.js` (last reviewed 2 Dec 2026). Update `STATUS` there if the government acts on the NDC's suspension recommendation.
