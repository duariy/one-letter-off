# One Letter Off

See what happens to a real gene when just one letter of its DNA is wrong.

**[Try One Letter Off](https://duariy.github.io/one-letter-off/)**

<img src="demo.gif" width="800" alt="Clicking typos on the HBB map, then opening GJB2 where one missing letter cuts the protein from 226 blocks to 12, then answering a quiz question.">

*The recording is trimmed and partly sped up.*

DNA is read three letters at a time and each three-letter word stands for one building block of a protein. If one letter is off then sometimes nothing changes. Sometimes one block gets swapped and sometimes the whole protein gets cut short. This site puts every possible typo on one map so you can see all of them at once.

## What you can do

- **Look at the typo map.** Every square is one possible typo and the colour tells you what it does. HBB is the gene behind sickle cell disease and it has 1,314 of them. 323 change nothing in the protein while 957 swap one block and 34 cut it short.
- **Watch it being read.** The original and the typo version are read side by side and each protein grows like a string of beads.
- **Add or delete a letter.** Everything after it shifts and the protein usually ends early.
- **Check if it's been seen in people.** The site looks up the typo in ClinVar and explains the record in plain words.
- **Quiz yourself.** Guess what a random typo does before you see the answer.
- **Try other genes.** It starts with six but you can load most human genes by name.

Look for the pale stripes on the map. Those are the third letters of each word and changing them does nothing about two thirds of the time.

## How it works

`gene.js` reads the DNA and makes the change then reads it again to see what's different. It also names each change the way scientists do so it can be matched to ClinVar.

The six starter genes are saved with the site so the map loads right away and still works if a database is down. Other genes and the details of each record are looked up live.

## Built with

- JavaScript with HTML and CSS
- Python to collect the starter data
- [Ensembl API](https://rest.ensembl.org) for the gene sequences
- [ClinVar API](https://www.ncbi.nlm.nih.gov/clinvar/docs/maintenance_use/) for the records

## Run it

Open `index.html` in a browser. There's nothing to install.

```
node gene.test.js             # runs the tests on all 12,348 typos in the starter genes
python3 build/build_genes.py  # collects the starter data again and takes a few minutes
```

## Good to know

This is for learning and is not medical advice. The map only shows what a typo does to the protein. A typo that changes nothing there can still matter because it can affect how the gene is cut and joined. If there's no ClinVar record it only means nobody has reported that typo there.

Start and stop signals are left out because they follow their own rules. Mitochondrial genes and genes over 12,000 letters won't load.

## Future improvements

- Show where a changed block sits in the folded protein
- Let you make more than one typo at a time
- Compare the same gene in different animals
- Refresh the saved ClinVar list automatically

## More projects

This is one of the projects on [my portfolio](https://duariy.github.io/).
