# Como gerar a arte do jogo

São **222 imagens** em 11 grupos. Todas usam o mesmo bloco de estilo: chibi anime, cel shading com uma sombra dura e contorno roxo-escuro `#1d1230`. Assim os personagens, monstros e cenários combinam entre si e com a arte que o jogo já desenha por código.

| Arquivo | Para quê |
|---|---|
| `PROMPTS.md` | Todos os prompts, legíveis, agrupados. Para copiar e colar no ChatGPT. |
| `prompts.jsonl` | Os mesmos itens, um por linha (`id`, `group`, `file`, `size`, `background`, `prompt`). Para gerar em lote. |
| `../../tools/arte/gerar_prompts.py` | De onde tudo sai. Para mudar o estilo ou uma descrição, edite aqui e rode `python3 tools/arte/gerar_prompts.py`. |
| `../../tools/arte/gerar_imagens.py` | Gera tudo pela API da OpenAI e salva em `www/assets/` com o nome certo. |

## Opção A: em lote pela API (recomendado para as 222)

```bash
pip install openai
export OPENAI_API_KEY=sua_chave
python3 tools/arte/gerar_imagens.py --grupo Soldados --qualidade low   # teste barato do estilo
python3 tools/arte/gerar_imagens.py                                    # tudo, em qualidade alta
```

- O script pula o que já existe, então dá para parar e continuar depois.
- Para refazer uma imagem, apague o arquivo dela e rode de novo (ou use `--id unit_mage_3`).
- Fundos transparentes já são pedidos na chamada (`background: transparent`) para personagens, monstros e ícones.
- Se a OpenAI tiver mudado o nome do modelo de imagem, passe `--modelo <nome>`.

## Opção B: no ChatGPT, manualmente

1. Abra uma conversa nova e cole o **prompt de sessão** abaixo.
2. Mande os prompts do `PROMPTS.md` **um por mensagem**, na ordem. Comece pelos Soldados: o primeiro (`unit_warrior_1`) vira a referência visual para o resto.
3. Baixe cada imagem com o nome indicado em `→ arquivo` (ex.: `units/warrior_1.png`).

### Prompt de sessão (cole primeiro)

```
Vamos criar a arte completa de um jogo mobile de fantasia chamado "Crônicas de Mathair" (tower defense com merge, mundo original). Vou te mandar um prompt por mensagem; gere exatamente 1 imagem por mensagem seguindo o prompt à risca.

Regras para TODAS as imagens:
- Mesmo estilo em tudo: chibi anime com cel shading (cores chapadas + UMA sombra dura mais escura, luz vindo de cima à esquerda), brilhos brancos pequenos, contorno grosso roxo-escuro (#1d1230) uniforme.
- Personagens e monstros: corpo inteiro, cabeça grande (~40% da altura), olhos grandes de anime, visão frontal 3/4, centralizado, pés perto da borda de baixo, FUNDO TRANSPARENTE, sem chão, sem sombra projetada.
- Nunca escreva texto, letras, logotipos ou assinaturas na imagem.
- Mantenha consistência: o mesmo soldado em níveis diferentes deve ter o mesmo rosto, cabelo e silhueta; só o equipamento e as cores de detalhe evoluem.
- Não copie personagens, monstros ou logotipos de franquias existentes; tudo é original.

Responda só "Pronto" e espere o primeiro prompt.
```

## Os grupos

| Grupo | Qtde | O que é |
|---|---|---|
| Soldados | 28 | Guerreiro, Mago, Arqueiro e Ladino nos 7 níveis de evolução (bronze → prata → ouro → esmeralda → rubi → ametista → lendário com auréola). |
| Heróis da Guilda | 32 | 4 classes × 8 raças, com coroa e capa douradas de herói. |
| Comandante | 48 | 6 classes de comandante × 8 raças, com estandarte de guerra (formato retrato). |
| Monstros | 27 | Os 22 monstros. Os 5 voadores vêm em 2 quadros (asas para cima/para baixo) para animar. |
| Cenários | 10 | Campo de batalha das 5 regiões (5 pistas verticais) + 5 banners para o mapa. |
| Telas | 4 | Arte da tela de título, fundo dos menus, muralha com 5 portões, casa do tabuleiro. |
| Ícones de interface | 20 | Moeda, coração, emblema, estrela, cadeado, botões, ícone do app, emblema do logo (sem letras). |
| Perícias | 16 | Um ícone para cada perícia do Comandante. |
| Talentos | 13 | Um ícone para cada talento. |
| Poderes | 14 | Poderes de Comando (6) e habilidades dos heróis (8). |
| Efeitos | 10 | Flecha, orbes, explosões, golpe, cura, fumaça, invocação, subir de nível. |

## Dicas

- **Consistência:** gere primeiro o nível 1 de cada classe. Se o ChatGPT desviar do estilo, anexe uma imagem já aprovada e diga "mesmo estilo e mesmo personagem desta referência".
- **Fundo transparente no ChatGPT:** se vier com fundo, peça "remova o fundo, deixe transparente" ou use um removedor de fundo.
- **O logo** vem sem letras de propósito: geradores costumam errar texto. O título "Crônicas de Mathair" é aplicado por cima no jogo.
- Quando as imagens estiverem em `www/assets/`, me avise que eu troco os sprites desenhados por código pelas imagens novas, mantendo os desenhados como reserva.
