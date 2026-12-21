"""Run the section 12 evaluator against server-selected simulation rules."""
from pathlib import Path
import sys,json
sys.path.insert(0,str(Path(__file__).resolve().parents[1]/'12-service-evaluation'))
import study

d=json.load(sys.stdin)
case=study.read('13-verification/brace.json')
rules=case['publication']
rules.update(node=d['node'],definition=d['definition'],scope=d['scope'],edition=d['edition'])
yard=dict(study.YARD,node=d['node'],edition=d['edition'])
rates=study.RATES
lines=[]
for k in d['ids']:
    ref=rules['review'][k]
    item=ref['request']
    ids=d['parts']
    if k=='B01':item['targets']=[p+'.'+side for p in ids for side in ['a','b']]
    if k in ('E01','B08'):item['targets']=ids
    if k=='E07':item['document']=d['definition']+'-cut-list'
    if k=='A01':item['location']=d['node']+' counter'
    if k in ('B01','E01','B08'):
        item['quantity']=len(item['targets'])
        ref['billable']=item['quantity']
    lines.append(dict(item))
    if k!='A01':
        mode=d['terms'][k]
        if mode=='off':rules['disabled'].append(k)
        if mode=='included':rates[k]['treatment']='included'
    if k in ('B01','E01','B08') and not d['eligible']:
        del rules['review'][k]
req=dict(definition=d['definition'],scope=d['scope'],lines=lines)
print(json.dumps(study.evaluate(req,rules,rates,yard)))
