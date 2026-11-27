#!/usr/bin/env python3
"""
Gera as imagens de docs/arte/prompts.jsonl pela API de imagens da OpenAI.

Uso:
  pip install openai
  export OPENAI_API_KEY=...            # sua chave (nunca coloque no código)
  python3 tools/arte/gerar_imagens.py                    # gera tudo que ainda não existe
  python3 tools/arte/gerar_imagens.py --grupo Monstros   # só um grupo
  python3 tools/arte/gerar_imagens.py --id unit_mage_3   # só um item
  python3 tools/arte/gerar_imagens.py --qualidade low    # rascunho barato para testar o estilo

As imagens vão para www/assets/<file>. Itens já gerados são pulados
(apague o arquivo para gerar de novo). Confira o nome do modelo de
imagem atual na documentação da OpenAI e ajuste --modelo se precisar.
"""
import argparse, base64, json, os, sys, time

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
ap = argparse.ArgumentParser()
ap.add_argument('--modelo', default='gpt-image-1')
ap.add_argument('--qualidade', default='high', choices=['low', 'medium', 'high'])
ap.add_argument('--grupo')
ap.add_argument('--id')
ap.add_argument('--saida', default=os.path.join(ROOT, 'www', 'assets'))
a = ap.parse_args()

from openai import OpenAI
client = OpenAI()

items = [json.loads(l) for l in open(os.path.join(ROOT, 'docs', 'arte', 'prompts.jsonl'), encoding='utf-8')]
if a.grupo:
    items = [i for i in items if i['group'] == a.grupo]
if a.id:
    items = [i for i in items if i['id'] == a.id]

for n, it in enumerate(items, 1):
    dest = os.path.join(a.saida, it['file'])
    if os.path.exists(dest):
        continue
    os.makedirs(os.path.dirname(dest), exist_ok=True)
    print(f'[{n}/{len(items)}] {it["id"]}', flush=True)
    for tentativa in range(3):
        try:
            r = client.images.generate(model=a.modelo, prompt=it['prompt'], size=it['size'],
                                       quality=a.qualidade, background=it['background'], output_format='png', n=1)
            with open(dest, 'wb') as f:
                f.write(base64.b64decode(r.data[0].b64_json))
            break
        except Exception as e:
            print('  erro:', e, file=sys.stderr)
            time.sleep(5 * (tentativa + 1))
print('pronto')
