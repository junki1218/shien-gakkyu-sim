import sys, json, asyncio
from playwright.async_api import async_playwright

async def main(jobs):
    out = {}
    async with async_playwright() as p:
        b = await p.chromium.launch(args=['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'])
        for name, query, w, h in jobs:
            pg = await b.new_page(viewport={'width': w, 'height': h})
            logs = []
            pg.on('console', lambda m: logs.append(m.text))
            await pg.goto(f'http://localhost:8765/scene.html?{query}&w={w}&h={h}')
            await pg.wait_for_function('window.__done === true', timeout=60000)
            info = await pg.evaluate('({err: window.__err, labels: window.__labels, anims: window.__anims})')
            await pg.screenshot(path=f'out/{name}.png')
            out[name] = info
            if logs: out[name]['logs'] = logs[:5]
            await pg.close()
        await b.close()
    print(json.dumps(out, ensure_ascii=False))

jobs = json.loads(sys.argv[1])
asyncio.run(main(jobs))
