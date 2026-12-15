"""Run from any directory after adding supplied reading HTML files."""
from pathlib import Path
import json
root = Path(__file__).resolve().parent / 'Knowledge_Studio_V4'
config = json.loads((root/'assets/reading-map.json').read_text(encoding='utf-8'))
for course, spec in config.items():
    folder = root/course/'readings'
    folder.mkdir(exist_ok=True)
    spec['ready'] = []
    for unit in spec['units']:
        key = spec['map'].get(str(unit), f"{spec['kind']}-{unit:02d}")
        if key not in [f'{kind}-{n:02d}' for kind in ['week','chapter'] for n in range(1,100)]:
            raise ValueError(key)
        path = folder / (key+'.html')
        if path.is_file() and path.stat().st_size:
            spec['ready'].append(key)
    print(course, len(spec['ready']), '/', len(spec['units']))
(root/'assets/reading-registry.js').write_text('window.StudioReadings = '+json.dumps(config,indent=2)+';\n',encoding='utf-8')
