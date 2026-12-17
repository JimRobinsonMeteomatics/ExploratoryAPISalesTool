#!/usr/bin/env python3
"""Merge freshly pulled series into data/snapshot.json and the copy embedded in module.js.
Usage: refresh_snapshot.py <updates.json>   where updates.json = {"<icp>/<loc>/<mode>": {record fields to set}}"""
import json, re, sys
MOD = 'meteomatics-icp-sandbox.module/module.js'
upd = json.load(open(sys.argv[1]))
snap = json.load(open('data/snapshot.json'))
for path, rec in upd.items():
    icp, loc, mode = path.split('/')
    cur = snap.setdefault(icp, {}).setdefault(loc, {}).setdefault(mode, {})
    for k, v in rec.items():
        if isinstance(v, dict) and isinstance(cur.get(k), dict): cur[k].update(v)
        else: cur[k] = v
    for k in ('hi', 'lo', 'cmp'):
        for name, arr in cur.get(k, {}).items(): assert len(arr) == 48, (path, k, name, len(arr))
    for name, arr in cur.get('ens', {}).items(): assert len(arr) == 48, (path, 'ens', name)
json.dump(snap, open('data/snapshot.json', 'w'), indent=1)
s = open(MOD).read()
i = s.index('/*SNAPSHOT_START*/') + len('/*SNAPSHOT_START*/'); j = s.index('/*SNAPSHOT_END*/')
open(MOD, 'w').write(s[:i] + json.dumps(snap, separators=(',', ':')) + s[j:])
print('updated', ', '.join(upd))
