# One Letter Off

Every possible one-letter typo in a real gene, on one map. Pick one and watch what it does to the protein.

DNA is read three letters at a time, and each three-letter "word" stands for one building block of a protein. So what happens when one letter is wrong? Sometimes nothing at all. Sometimes one block swaps. Sometimes the protein gets cut short. This site shows all of it at once.

**Try it:** https://duariy.github.io/one-letter-off/

## What it does

- **The typo map.** Every letter and every way it could change, coloured by what it does. In HBB, the gene behind sickle cell disease, that's 1,314 possible typos: 323 change nothing in the protein, 957 swap one block and 34 cut it short.
- **Watch it being read.** The original and the typo version are read side by side, three letters at a time, with each protein growing as a string of beads.
- **Add or delete a letter.** Every word after it shifts, and usually the protein ends early.
- **Seen in people?** Looks the change up in ClinVar and explains the record in plain words, with a link to it.
- **Quiz me.** Guess what a random typo does before you see the answer.
- **Six genes to start with,** or load most other human genes by name.

Look for the pale stripes on the map. They're the third letter of each word, where a change does nothing about two thirds of the time.

## How it works

`gene.js` reads the DNA with the standard genetic code, makes the change and reads it again. It also writes each change the way scientists do, like `20A>T` or `35del`, so it can be matched to ClinVar. A live record only counts if both the DNA change and the protein change match.

The six starter genes and the list of which typos are on record are saved in `data/genes.js`, so the map works right away and still works if a database is down. The details of a record and any other gene are looked up live.

## Built with

JavaScript, HTML, CSS and canvas with no framework, and Python to collect the starter data. It uses the [Ensembl API](https://rest.ensembl.org) for gene sequences and [NCBI's ClinVar API](https://www.ncbi.nlm.nih.gov/clinvar/docs/maintenance_use/) for records. Neither needs a key.

## Run it

Open `index.html` in a browser.

```
node gene.test.js             # tests, including all 12,348 typos in the starter genes
python3 build/build_genes.py  # collect the starter data again (takes a few minutes)
```

## Good to know

This is for learning and not medical advice. The map only shows what a typo does to the protein. A typo that changes nothing there can still matter, for example by changing how the gene is cut and joined. No ClinVar record only means nobody has reported that change there.

It leaves out the start and stop signals, mitochondrial genes (they use a slightly different code) and genes over 12,000 letters.

## Future improvements

- Show where a changed block sits in the folded protein
- Let you make more than one typo at a time
- Compare the same gene in different animals
- Refresh the saved ClinVar list automatically
