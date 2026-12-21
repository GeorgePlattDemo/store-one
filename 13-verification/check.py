import csv, sys, unittest
from copy import deepcopy
from pathlib import Path
from collections import Counter
sys.dont_write_bytecode=True
sys.path.insert(0,str(Path(__file__).resolve().parents[1]/'12-service-evaluation'))
from study import ROOT, YARD, RATES, STOCK, D, read, table, basket, transport_cuts, shop, evaluate, freight

class Checks(unittest.TestCase):
    def setUp(self):
        case=read('13-verification/brace.json')
        self.j,self.p=case['request'],case['publication']
    def run_case(self):
        return evaluate(self.j,self.p)
    def test_registry(self):
        n=table('03-specifications/STB-Service-Crosswalk.csv','ID')
        self.assertEqual(len(n),62)
        self.assertEqual(n.keys(),RATES.keys())
        self.assertEqual(Counter(r['screen'] for r in RATES.values()),dict(A=17,D=24,R=21))
        for k,r in RATES.items():
            self.assertEqual(r['screen'],n[k]['Assessment and proposed rate basis'][0])
            self.assertTrue(r['treatment']=='unpriced' or int(r['cents'])>=0)
        with (ROOT/'10-capabilities/job-menu.csv').open() as f: rows=list(csv.DictReader(f))
        self.assertEqual(len(rows),112)
        self.assertEqual(sum(r['supplied_example']=='checked' for r in rows),4)
        for row in rows: self.assertTrue(set(row['possible_overlap_only'].split())<=n.keys())
    def test_stock(self):
        self.assertEqual(len(STOCK),67)
        for r in STOCK.values():
            self.assertTrue((ROOT/'09-inventory/wood'/(r['worksheet']+'.md')).exists())
            self.assertGreater(int(r['USD_cents']),0)
        self.assertEqual(basket('POP-44',8),2600)
        self.assertEqual(basket('WO-44',8),6360)
        self.assertEqual(basket('MDF-PLY34',2),12800)
        self.assertEqual(basket('POP-44',25),'INSUFFICIENT_STOCK')
        self.assertEqual(basket('POP-44',1,dict(YARD,clock=YARD['countsExpire'])),'STALE_COUNT')
        s=deepcopy(STOCK)
        s['POP-44'].update(reserved='20',unavailable='3',incoming='100')
        self.assertEqual(basket('POP-44',2,stock=s),'INSUFFICIENT_STOCK')
        s['MDF-PLY34']['on_hand']='4'
        self.assertEqual(basket('MDF-PLY34',3,stock=s),'CHECK_TIER')
    def test_allowance(self):
        self.assertEqual(transport_cuts([3,2],True,.25),50)
        self.assertEqual(transport_cuts([3,2],True,.25,dict(YARD,includedTransportCutsPerItem=0)),250)
        self.assertEqual(transport_cuts([3,0],True,.25),50)
        self.assertEqual(transport_cuts([1],True,.0625),'SHOP_REVIEW')
        self.assertEqual(transport_cuts([1],False,.25),'SHOP_REVIEW')
    def test_hourly(self):
        self.assertEqual(shop(15),4250)
        self.assertEqual(shop(60),8500)
        self.assertEqual(shop(31,dict(YARD,roundShopMinutes=15)),6375)
    def test_autonomy(self):
        first=self.run_case()
        self.assertTrue(first['requiredCovered'])
        self.assertEqual(first['knownExtrasCents'],400)
        rates=deepcopy(RATES)
        rates['E01']['treatment']='included'
        y=dict(YARD,edition='B')
        second=evaluate(self.j,dict(self.p,edition='B'),rates,y)
        self.assertEqual(second['knownExtrasCents'],350)
        for key in ['laborCents','seconds','request']:
            self.assertEqual([x[key] for x in first['lines']],[x[key] for x in second['lines']])
        self.assertGreater(second['lines'][1]['laborCents'],0)
    def test_minimum(self):
        self.j['lines'][0].update(quantity=2,targets=['left.a','left.b'])
        self.p['review']['B01'].update(request=deepcopy(self.j['lines'][0]),billable=2)
        self.assertEqual(self.run_case()['lines'][0]['cents'],300)
    def test_revision(self):
        self.j['lines'][0]['grit']=80
        self.j['lines'][1]['method']='laser'
        a=self.run_case()
        self.assertFalse(a['requiredCovered'])
        self.assertEqual([x['status'] for x in a['lines'][:2]],['DEFINITION_REVIEW']*2)
        self.assertEqual(a['knownExtrasCents'],50)
    def test_refusal(self):
        self.p['disabled']=['E07']
        self.assertEqual(self.run_case()['lines'][2]['status'],'NOT_OFFERED')
        self.assertFalse(self.run_case()['requiredCovered'])
        self.j['lines'][2]['need']='OPTIONAL'
        self.assertTrue(self.run_case()['requiredCovered'])
    def test_exhausted(self):
        for c,status in [(None,'CAPACITY_REVIEW'),(0,'UNAVAILABLE')]:
            self.p['review']['E07']['capacity']=c
            self.assertEqual(self.run_case()['lines'][2]['status'],status)
    def test_wrong_identity(self):
        for key in ('node','edition','scope','definition'):
            with self.assertRaises(ValueError): evaluate(self.j,dict(self.p,**{key:'other'}))
        with self.assertRaises(ValueError): evaluate(self.j,dict(self.p,until=YARD['clock']))
    def test_input(self):
        for n in (0,-1,True,1.2):
            with self.assertRaises(ValueError): basket('POP-44',n)
        self.j['lines'].append(self.j['lines'][0])
        with self.assertRaises(ValueError): self.run_case()
        self.j['lines'].pop()
        self.j['lines'][0]['need']='PLANNING_ONLY'
        with self.assertRaises(ValueError): self.run_case()
    def test_freight(self):
        data=read('09-inventory/route.json')
        self.assertEqual(freight(data)['knownKgCO2'],D('6.588'))
        self.assertIsNone(freight(data)['totalKgCO2'])
        data['legs'][0].update(miles=50,lb=200)
        self.assertEqual(freight(data)['totalKgCO2'],D('7.518'))
        data['legs'][0]['miles']=-1
        with self.assertRaises(ValueError): freight(data)

if __name__=='__main__':unittest.main(verbosity=2)
