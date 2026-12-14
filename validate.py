"""Cross-check the JS traces using native Python SQLite and exact rational arithmetic."""
from fractions import Fraction as F
from itertools import permutations
from pathlib import Path
import json
import math
import sqlite3
import subprocess

def same(actual,expected):
    assert math.isclose(actual,float(expected),abs_tol=1e-9,rel_tol=1e-12),(actual,expected)

def verify(case,trace):
    db=sqlite3.connect(':memory:')
    db.executescript(trace['seed'])
    db.execute('PRAGMA query_only=ON')
    target=[F(8),F(25),F(20)][case]
    loss={}
    # Reconstruct the intended aggregates from the case design, independently of JS.
    for r in trace['results']:
        mask=r['mask']
        result,check,report=r['steps'][2:]
        rows=[list(row) for row in db.execute(result['query'])]
        assert rows==result['rows']
        pair=[v[1] for v in rows] if case==0 else rows[0]
        original=[
            [100000,108000 if mask&4 else 132000],
            [5,20] if mask&2 else [10,25],
            [100000,80000] if mask&1 else [40000,28000]
        ][case]
        assert original==pair==result['pair']
        if mask&8:
            audit=check['audit']
            data=[list(row) for row in db.execute(audit['query'])]
            assert data==audit['rows']
            pair=[v[1] for v in data] if case==0 else data[0]
            assert pair==[[100000,108000],[5,20],[100000,80000]][case]
        assert check['changed']==(pair!=original)
        assert check['pair']==pair
        a,b=pair
        value=[F(100*(b-a),a),F(100*a,b),F(100*(a-b),a if mask&16 else b)][case]
        same(r['target'],target)
        same(r['value'],value)
        same(report['value'],value)
        loss[mask]=abs(value-target)
        same(r['error'],loss[mask])
        assert r['ok']==(loss[mask]==0)
    assert set(loss)==set(range(32))
    minimal=[m for m,x in loss.items() if not x and all(loss[s] for s in loss if s!=m and (s&m)==s)]
    assert minimal==trace['repairs']
    # Independently average over 5! permutations instead of using coalition weights.
    phi=[F(0) for _ in range(5)]
    for order in permutations(range(5)):
        m=0
        for i in order:
            n=m|(1<<i)
            phi[i]+=(loss[m]-loss[n])/120
            m=n
    assert sum(phi)==loss[0]-loss[31]
    for i,v in enumerate(phi):
        same(trace['impact'][i],v)
    db.close()
    print('case',case+1,'| 32 runs and 120 permutations passed | exact credit',*[str(x) for x in phi])

if __name__=='__main__':
    traces=json.loads(subprocess.check_output(['node','test.cjs','--json'],cwd=Path(__file__).resolve().parent))
    assert len(traces)==3
    for case,trace in enumerate(traces):
        verify(case,trace)
