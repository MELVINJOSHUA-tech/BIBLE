# The Bible (KJV reader)

Complete 66-book King James Version reader: 1,189 chapters, 31,102 verses.

## Run it
Browsers block `fetch` from `file://`, so serve the folder:

    cd bible-website
    python3 -m http.server 8000
    # open http://localhost:8000

## Structure
- `index.html`, `css/` (style.css, reader.css)
- `js/` app.js (routing/views), reader.js, audio.js (SpeechSynthesis), highlights.js (selection toolbar),
  userdata.js + storage.js (persistence adapter), search.js, data.js (loader)
- `data/books.json` (manifest) and `data/kjv/<book>.json` (one file per book: `{"chapters": [[verse, ...], ...]}`)
- `tools/validate.py` checks every book/chapter/verse count: `python3 tools/validate.py`

## Adding a translation
Create `data/<id>/<slug>.json` for all 66 books in the same format, list it in `data/books.json`, and run the validator.
The NKJV is copyrighted and needs a licence from the publisher before it can be bundled.

## Not included yet
Genesis Study content and Reading Plans (marked "soon" in the sidebar). No commentary has been written, so nothing is invented.
Highlights apply to whole verses, not partial text.
