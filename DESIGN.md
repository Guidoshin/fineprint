# Design notes

## The problem

A trial record is written for regulators. The person deciding whether to join reads the same page. An AI summary is
easier to read, but it asks for blind trust at the worst moment, and it asks people to tell a website about their health.

So the design has two jobs: make every AI sentence checkable, and make every disclosure a choice.

## Decisions

**1. Two sides with a seam.** Plain words sit on one side in large type. The record sits on the other in small type, word
for word. Pressing a statement draws a line to its source. On a phone the sides take turns, and the quote opens under the
statement.

**2. The page checks the AI.** The model must send an exact quote with each statement. The page looks for it in the
record. If it isn't there, the visitor reads "This line isn't in the record, so don't rely on it", and the model is told
to fix it.

**3. Sorted by what you can do next.** Not "eligible" or "not eligible", which no website can say. The groups are: looks
like a match, check with the study team, could rule you out, missing from the record. The last one matters. In the
example study, the official list of exclusions stops in the middle of a sentence.

**4. Useful before you connect.** Search works with no account. "Connect your AI" appears once there is a study open,
when the reason to connect is on the screen, with one sentence on what the site can't see.

**5. Consent you can edit.** Before a message is prepared for a study team, each personal detail is its own line. Strike
one and it goes under a bar of ink. Any question that mentions it goes too. That second part came out of reviewing the first build: striking
"Medication" still left the medicine's name in a question.

**6. Open where you are.** A study can be recruiting in one country while its site in yours is still closed. The search
asks for a site that recruits in the place you typed. For type 2 diabetes in Italy on 22 December 2026, that was 34 studies
where the simpler search listed 40.

**7. Nothing private in the address bar.** A condition in a URL ends up in histories and logs. The page keeps it in
memory instead.

**8. A map for people who can travel, or can't.** The registry can't be browsed by place. The map counts the studies with
an open site in each country and city, and choosing one opens exactly those studies. The globe draws no borders and no
shaded countries: a circle's area is the count, so a large country doesn't look busier than it is. The bars beside it
hold the same numbers. The pink line ties a country's name to its circle, as it ties a statement to its source.

**9. One city, two names.** Study teams type their own city, so the registry holds both Rome and Roma. A search for breast
cancer in Rome found 27 studies on 23 December 2026. Asking for both names finds 65. The same goes for Milan, Turin,
Munich and others.

**10. Papers on request.** A study's published papers come from PubMed when the visitor presses a button that says what it
sends. Reviews appear only for a medicine, with its name in the paper's title. Looser searches brought papers that had
nothing to do with the study.

## Brand

**Personality:** a careful friend who has read the whole leaflet. Exact, calm and on your side.

**Logo:** the F is a page. A solid stem for the plain words, lines of fine print, and one stroke of the marker. The
stroke is the brand's one gesture: it lights the source line, and it sweeps in the logo while your AI reads.

![The landing page](docs/home.png)

## Look

A medicine leaflet: one ink, thin paper, tiny condensed type, and a highlighter. Pink appears where plain words and the
record are tied together, and nowhere else. AI Connect's window takes the same ink through its `--aic-*` tokens.

![AI Connect's window in the site's colours](docs/connect-window.png)

## Languages and themes

The page ships in the five languages AI Connect ships, and in Italian. Its Italian form understands Italian names of
conditions, countries and cities, and searches the English registry with the right words. AI Connect's window has no
Italian yet, so the site passes its own. In Hebrew and Arabic the whole layout mirrors, including the line
across the seam. The record stays in English and left to right, because it is the source. Dark mode is a second ink, not
an inverted page.

![The same study in Arabic and dark mode](docs/reading-dark-ar.png)

## References

- [Unlearn](https://www.unlearn.ai/): a hero split in two by a seam. Here the seam separates the claim from its source.
- [Prada Index](https://www.pradaindex.com/en/): a large plain title over a list of labelled facts, used for results.

## What I would test next

1. Do people press a statement to check it, or trust it because they could?
2. Does "looks like a match" read as "you qualify"? If so, the words change.
3. Do people strike anything out, and is the bar of ink clear without the help text?
