"""Offline scenarios. No live order, Store Zero dependency or equipment connection."""
import csv, json, sys
from datetime import datetime
from decimal import Decimal as D, ROUND_HALF_UP
from pathlib import Path
ROOT = Path(__file__).resolve().parents[1]
def read(path):
    return json.loads((ROOT/path).read_text())
def table(path, key):
    with (ROOT/path).open(encoding='utf-8-sig') as f:
        rows = list(csv.DictReader(f))
    result = {r[key]:r for r in rows}
    if len(rows)!=len(result): raise ValueError("duplicate registry key")
    return result

YARD = read('08-store-profile/yard.json')
STOCK = table('09-inventory/stock.csv','sku')
RATES = table('11-price-book/services.csv','id')
def count(x, lower=1):
    if type(x)!=int or x<lower: raise ValueError("invalid quantity or cents")
    return x
def cost(seconds, rate):
    return int((D(seconds)*rate/3600).quantize(D('1'), rounding=ROUND_HALF_UP))

def basket(sku, quantity, yard=YARD, stock=STOCK):
    """Single SKU, single small-order tier. No allocation."""
    r=stock[sku]
    count(quantity)
    if datetime.fromisoformat(yard['clock'])>=datetime.fromisoformat(yard['countsExpire']):
        return 'STALE_COUNT'
    available=int(r['on_hand'])-int(r['reserved'])-int(r['unavailable'])
    if available<quantity: return 'INSUFFICIENT_STOCK'
    if (r['source']=='P' and quantity>2) or (r['source']=='H' and quantity>99):
        return 'CHECK_TIER'
    return count(int(r['USD_cents']),0)*quantity

def transport_cuts(per_item, eligible, tolerance, yard=YARD):
    # Separate sale aid. No precision part or machine charge may use this rule.
    if eligible is not True or tolerance<yard['roughVarianceInches']: return 'SHOP_REVIEW'
    free=count(yard['includedTransportCutsPerItem'],0)
    return sum(max(0,count(n,0)-free) for n in per_item)*count(yard['extraTransportCutCents'],0)

def shop(minutes, yard=YARD):
    step=count(yard['roundShopMinutes'])
    bill=max(count(yard['minimumShopMinutes'],0),((count(minutes)+step-1)//step)*step)
    return cost(60*bill,count(yard['shopHourlyCents']))

def evaluate(job, publication, rates=RATES, yard=YARD):
    """Bounded scenario using local review fixtures, never customer-supplied approvals."""
    if (job['definition']!=publication['definition'] or job['scope']!=publication['scope']
        or publication['edition']!=yard['edition'] or publication['node']!=yard['node']
        or not datetime.fromisoformat(publication['from'])<=datetime.fromisoformat(yard['clock'])<datetime.fromisoformat(publication['until'])):
        raise ValueError('wrong or expired review context')
    seen=set()
    result=[]
    for line in job['lines']:
        k=line['id']
        if k in seen: raise ValueError("consolidate overlapping work before evaluation")
        seen.add(k)
        need=line['need']
        if need not in ('REQUIRED','OPTIONAL'): raise ValueError('only explicit requests may be evaluated')
        q=count(line['quantity'])
        row={'id':k,'need':need,'cents':None,'request':line}
        result.append(row)
        r=rates.get(k)
        approved=publication['review'].get(k)
        if not r or r['status']!='simulated':
            row['status']='UNCLASSIFIED' if not r else {'D':'DEFINITION_REVIEW','R':'SELLER_REVIEW','A':'NO_PUBLISHED_RULE'}[r['screen']]
        elif k in publication['disabled']: row['status']='NOT_OFFERED'
        elif not approved or approved['request']!=line:
            row['status']='DEFINITION_REVIEW' if r['screen']=='D' or (k=='E01' and line.get('method')=='laser') else 'SELLER_REVIEW'
        elif approved['gate']!={'D':'definition checked','R':'seller checked','A':'conditions checked'}[r['screen']]:
            row['status']='REVIEW_REQUIRED'
        elif approved['capacity'] is None: row['status']='CAPACITY_REVIEW'
        elif q>count(approved['capacity'],0): row['status']='UNAVAILABLE'
        elif r['unit']!=line['unit'] or q!=count(approved['billable']): row['status']='CHECK_UNITS'
        else:
            secs=count(int(r['setup_seconds']),0)+count(int(r['seconds_per_unit']),0)*q
            role='counter' if k in ('A01','E07') else 'shop'
            policy=r['treatment']
            if policy not in ('included','separate'): raise ValueError('missing policy')
            amount=max(count(int(r['minimum_cents']),0),count(int(r['cents']),0)*q)
            row.update(status='AVAILABLE',policy=policy,cents=0 if policy=='included' else amount,
                       basis=yard['edition']+'/'+k,seconds=secs,laborCents=cost(secs,yard['loadedHourlyCents'][role]))
    return dict(node=yard['node'],edition=yard['edition'],definition=job['definition'],scope=job['scope'],
                requiredCovered=all(x['status']=='AVAILABLE' or x['need']=='OPTIONAL' for x in result),
                knownExtrasCents=sum(x['cents'] for x in result if x['cents'] is not None),
                lines=result,authority='SCENARIO ONLY • services subtotal excludes wood and manufacturing')

def freight(data):
    factors=data['kgCO2']
    rows=[]
    for x in data['legs']:
        mode=x['mode']
        if mode not in factors: raise ValueError('unknown transport mode')
        miles=x['miles']
        weight=x.get('lb') if mode in ('sharedTruck','rail','water') else 2000
        if None in (miles,weight):
            rows.append([x['leg'],None])
            continue
        if not all(type(t) in (int,float) and D(str(t)).is_finite() and t>=0 for t in (miles,weight,factors[mode])) or weight==0:
            raise ValueError('invalid route')
        rows.append([x['leg'],D(str(miles))*D(str(weight))/2000*D(str(factors[mode]))])
    subtotal=sum((x for _,x in rows if x is not None),D(0))
    return dict(legs=rows,knownKgCO2=subtotal,totalKgCO2=subtotal if rows and all(x is not None for _,x in rows) else None)

if __name__=='__main__':
    f=read('13-verification/brace.json')
    print(json.dumps({'serviceStudy':evaluate(f['request'],f['publication']),
        'sampleMaterialOnlyCents':basket('POP-44',8),'transportOnlyCents':transport_cuts([3,2],True,.25),
        'timedShopOnlyCents':shop(15),'separateFreightExample':freight(read('09-inventory/route.json'))},indent=2,default=str))
