"""Build the static content bank from official paper PDFs and editorial labels."""
import argparse
import collections
import json
import re
import subprocess
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument('source', type=Path, help='Extracted dsai-gate snapshot or compatible source directory')
parser.add_argument('--review', type=Path, default=ROOT / 'review' / 'import.json')
args = parser.parse_args()
source = args.source
config = json.loads((ROOT / 'content/config.json').read_text())
repository = f"https://github.com/DS-AI-GATE/dsai-gate/blob/{config['snapshot']}"
paper_sources = {2026: (
    'https://gate2026.iitg.ac.in/doc/download/2026/QPs/DA.pdf',
    'https://gate2026.iitg.ac.in/doc/download/2026/Keys/DA_Keys.pdf',
)}
classification_notes = {
    (2024, 18): 'Model matching includes PCA, naive Bayes and logistic regression. Grouped under classification.',
    (2024, 24): 'The probability factorization is used to test conditional independence in a Bayesian network.',
    (2025, 55): 'Grouped under classification because the key task is to derive the decision boundary.',
    (2026, 65): 'Grouped under optimization because the requested output is a constrained maximum. Projection and spectral methods provide a solution.',
}
guides = ['','Probability-Statistics','Linear-Algebra','Calculus-and-Optimization',
          'Programming-and-Algorithms','Database-Management','Machine-Learning','Artificial-Intelligence']
prereqs = {'bayes':'counting','moments':'counting','dist':'moments','inference':'dist',
           'systems':'spaces','matrix':'spaces','spectral':'matrix','taylor':'limits','opt':'limits',
           'sort':'python','graph':'structures','structures':'python','normal':'relational',
           'index':'structures','warehouse':'relational','regression':'systems','classify':'bayes',
           'validation':'classify','network':'regression','pca':'spectral','cluster':'matrix',
           'search':'graph','inference-ai':'bayes','logic':'analytical'}
subjects, topics, originals, pyqs, reports = {}, {}, [], [], {}
for row in (ROOT / 'content/lessons.txt').read_text().splitlines():
    subject, name, topic, title, scope, summary, formula, example, trap, prompt, options, key, solution = row.split('|')
    if name:
        guide = guides[len(subjects)]
        subjects[subject] = dict(id=subject, title=name, source=f'{repository}/{guide}-Readme.md' if guide else config['aptitude'])
    options = options.strip().split(';') if options.strip() else []
    assert topic not in topics
    topics[topic] = dict(id=topic, subject=subject, title=title, scope=scope, summary=summary,
                         formula=formula, example=example, trap=trap, prerequisite=prereqs.get(topic))
    answer = key.split(';') if options else [float(key), float(key)]
    assert not options or len(set(options)) == len(options) and set(answer) <= set('ABCD'[:len(options)])
    kind = ('MSQ' if len(answer) > 1 else 'MCQ') if options else 'NAT'
    originals.append(dict(id=f'original-{topic}', origin='original', topic=topic, type=kind,
                          marks=2 if kind == 'MSQ' else 1, prompt=prompt, options=options,
                          answer=answer, explanation=solution, difficulty='Intermediate' if kind == 'MSQ' else 'Foundation',
                          section='GA' if subject == 'ga' else 'DA', review='editorial', eligible=True))
mapping = {}
for row in (ROOT / 'content/classification.txt').read_text().splitlines():
    if row.isdigit():
        year = int(row)
        mapping[year] = []
    elif row.strip():
        mapping[year].extend(row.split())

def pdf_text(path):
    return subprocess.check_output(['pdftotext', '-layout', str(path), '-'], text=True)

def answer_value(kind, value):
    if kind == 'NAT':
        match = re.fullmatch(r'(-?\d+(?:\.\d+)?)\s+to\s+(-?\d+(?:\.\d+)?)', value)
        if match:
            return [float(match[1]), float(match[2])]
    elif re.fullmatch(r'[A-D](?:\s*;\s*[A-D])*', value):
        return re.split(r'\s*;\s*', value)
    return None

for year, labels in sorted(mapping.items()):
    paper = source / 'PYQ' / f'DA.PYQ.{year}.pdf'
    key = source / 'PYQ' / f'DA.PYQ.Keys.{year}.pdf'
    text = pdf_text(paper)
    assert {2024:'IISc Bengaluru',2025:'GATE 2025',2026:'IIT Guwahati'}.get(year, str(year)) in text
    detected = collections.defaultdict(list)
    for page, body in enumerate(text.split('\f'), 1):
        for m in re.finditer(r'^\s*Q\.\s*(\d+)\b(?![ \t]*[–-])', body, re.M):
            detected[int(m[1])].append(page)
    paper_url, key_url = paper_sources.get(year, (f'{repository}/PYQ/{paper.name}', f'{repository}/PYQ/{key.name}'))
    rows = []
    for m in re.finditer(r'^\s*(\d+)\s+(\d+)\s+(MCQ|MSQ|NAT)\s+(GA|DA)[ \t]+(.+?)[ \t]+([12])\s*$', pdf_text(key), re.M):
        number, session, kind, section, answer, marks = m.groups()
        number, marks = int(number), int(marks)
        topic = labels[number-1] if number <= len(labels) else None
        assert topic is None or (topics[topic]['subject'] == 'ga') == (section == 'GA')
        assert not (topic is None and section == 'GA'), 'Classify General Aptitude before allocating forecast marks'
        parsed = answer_value(kind, answer)
        pages = detected[number]
        rows.append(dict(id=f'da-{year}-{number:02}', origin='pyq', year=year, number=number,
                         session=int(session), type=kind, marks=marks, section=section, topic=topic,
                         answer=parsed, keyNote=answer.strip() if parsed is None else None,
                         page=pages[0] if len(pages)==1 else None,
                         source=paper_url + (f'#page={pages[0]}' if len(pages)==1 and year in paper_sources else ''),
                         keySource=key_url, classificationNote=classification_notes.get((year, number)),
                         review='source-linked', eligible=parsed is not None))
    ids = collections.Counter(record['number'] for record in rows)
    reports[year] = dict(detected=sum(bool(p) for p in detected.values()), imported=len(rows),
                         marks=sum(r['marks'] for r in rows), missing=sorted(set(range(1,66))-set(ids)),
                         ambiguousHeadings=[n for n in range(1,66) if len(detected[n]) != 1],
                         duplicateIds=[n for n in ids if ids[n]>1], parsedAnswers=sum(r['eligible'] for r in rows),
                         reviewOnly=[r['number'] for r in rows if not r['eligible']],
                         unclassified=[r['number'] for r in rows if not r['topic']],
                         textReview='Paper layout text used only for locating question pages. Equations and diagrams are read in the linked source PDF.')
    assert set(ids) == set(range(1,66)) and all(n == 1 for n in ids.values())
    assert sum(r['marks'] for r in rows) == 100
    assert sum(r['marks'] for r in rows if r['section']=='GA') == 15
    assert sum(r['section']=='GA' for r in rows) == 10
    pyqs.extend(rows)

years = sorted(mapping)
weights = [1 + i / max(1, len(years)-1) * .5 for i in range(len(years))]
def forecast(rows):
    counts = [sum(r['year']==year for r in rows) for year in years]
    marks = [sum(r['marks'] for r in rows if r['year']==year) for year in years]
    point = sum(c*w for c,w in zip(counts,weights)) / sum(weights)
    return dict(counts=counts, marks=marks, estimate=round(point, 2),
                low=max(0,min(counts)-1), high=max(counts)+1,
                recent=next((year for year,c in reversed(list(zip(years,counts))) if c), None))

subject_forecast = {s:forecast([r for r in pyqs if r['topic'] and topics[r['topic']]['subject']==s]) for s in subjects}
for mark, total in ((1,30),(2,35)):
    exact = {}
    for s in subjects:
        counts = [sum(r['marks']==mark and r['year']==y and r['topic'] and topics[r['topic']]['subject']==s for r in pyqs if r['topic']) for y in years]
        exact[s] = sum(c*w for c,w in zip(counts,weights)) / sum(weights)
    scale = total / sum(exact.values())
    exact = {s:v*scale for s,v in exact.items()}
    allotted = {s:int(v) for s,v in exact.items()}
    for s in sorted(exact,key=lambda s:exact[s]-allotted[s],reverse=True)[:total-sum(allotted.values())]:
        allotted[s] += 1
    for s,n in allotted.items():
        subject_forecast[s][f'sample{mark}'] = n
assert subject_forecast['ga']['sample1'] == subject_forecast['ga']['sample2'] == 5
assert sum(f['sample1']+f['sample2'] for f in subject_forecast.values()) == 65
assert sum(f['sample1']+2*f['sample2'] for f in subject_forecast.values()) == 100

args.review.parent.mkdir(parents=True, exist_ok=True)
coverage = {s:sum(t['subject']==s for t in topics.values()) for s in subjects}
args.review.write_text(json.dumps(dict(papers=reports, lessonFormulaPracticeCounts=coverage,
     classification='First-pass editorial classification; review cross-topic placements.',
     syllabus='Official scope represented by grouped units; some individual items need deeper dedicated examples.'), indent=2)+'\n')
bank = dict(version=1, config=config, years=years, weights=weights, subjects=list(subjects.values()),
            topics=list(topics.values()), pyqs=pyqs, originals=originals, reports=reports,
            subjectForecast=subject_forecast,
            topicForecast={t:forecast([r for r in pyqs if r['topic']==t]) for t in topics})
(ROOT / 'src/bank.json').write_text(json.dumps(bank, ensure_ascii=False, separators=(',',':'))+'\n')
print(json.dumps(reports, indent=2))
