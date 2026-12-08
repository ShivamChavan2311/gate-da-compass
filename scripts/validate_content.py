"""Independently recalculate every original numerical answer and check bank integrity."""
import json
import math
import statistics
from pathlib import Path

bank = json.loads((Path(__file__).resolve().parents[1] / 'src/bank.json').read_text())
expected = {
    'quant': (100-80)/80*100,
    'counting': math.comb(6,2),
    'bayes': .6/(.2+.6),
    'moments': statistics.pvariance([2,6]),
    'inference': 10/math.sqrt(25),
    'spaces': 7-3,
    'spectral': math.sqrt(max((-4)**2,3**2)),
    'taylor': 2**2/math.factorial(2),
    'opt': -(-6)/(2*1),
    'python': len([1,2,3]),
    'regression': 8/(3+1),
    'validation': len(range(120)),
    'network': (5+1)*2,
    'cluster': statistics.mean([1,4,7]),
    'pca': 6/sum([6,2]),
}
questions = bank['originals'] + bank['pyqs']
assert len({q['id'] for q in questions}) == len(questions)
assert {q['topic'] for q in bank['originals']} == {t['id'] for t in bank['topics']}
nats = {q['topic']:q['answer'] for q in bank['originals'] if q['type']=='NAT'}
assert expected.keys() == nats.keys()
for topic, answer in expected.items():
    lo, hi = nats[topic]
    assert math.isclose(lo, answer) and math.isclose(hi, answer), topic
for q in questions:
    if q['eligible']:
        if q['type']=='NAT':
            assert len(q['answer']) == 2 and q['answer'][0] <= q['answer'][1], q['id']
        else:
            assert len(set(q['answer'])) == len(q['answer']) and set(q['answer']) <= set('ABCD'), q['id']
            assert q['type']=='MSQ' or len(q['answer']) == 1, q['id']
print(f"Validated {len(questions)} IDs and {len(expected)} original numerical answers.")
