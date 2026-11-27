#!/usr/bin/env python3
"""
Gera a lista completa de prompts de arte do jogo Crônicas de Mathair.

Saídas (em docs/arte/):
  - prompts.jsonl  -> 1 item por linha: id, file, size, background, prompt
  - PROMPTS.md     -> o mesmo conteúdo, legível, para copiar e colar no ChatGPT

Rodar:  python3 tools/arte/gerar_prompts.py
Os prompts ficam em inglês porque os geradores de imagem seguem melhor
instruções em inglês; as explicações estão em português.
"""
import json, os

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
OUT = os.path.join(ROOT, 'docs', 'arte')

# ------------------------------------------------------------------
# BLOCO DE ESTILO (vai no começo de todo prompt)
# ------------------------------------------------------------------
STYLE = (
    "Original fantasy mobile game art for 'Chronicles of Mathair'. "
    "Chibi anime style with cel shading: flat base colors with ONE hard-edged darker shadow tone "
    "(shadow falls to the lower-right, light from upper-left), small crisp white highlights, "
    "thick clean dark-purple outline (#1d1230) of even weight around every shape, "
    "no gradients on characters, no painterly texture, no blur. "
    "Bright saturated palette with soft pastel accents, cute but heroic. "
)
CHAR = (
    "Single character, full body, chibi proportions (head about 40% of total height, short body), "
    "large expressive anime eyes with two white reflections, front-facing 3/4 view, standing idle pose, "
    "centered, whole figure visible with small margin, feet near the bottom edge, "
    "transparent background, no ground, no cast shadow, no text, no watermark, no border."
)
ICON = (
    "Game UI icon, centered single object, bold silhouette readable at 64px, "
    "thick dark-purple outline (#1d1230), cel-shaded with one hard shadow tone and a white highlight, "
    "transparent background, no text, no border, no frame."
)
NEG = " Avoid: realistic rendering, 3D render look, photo, text, letters, logos, signatures, extra limbs, cropped feet, busy background."

items = []
def add(id_, file, size, prompt, bg='transparent', group=''):
    items.append({'id': id_, 'group': group, 'file': file, 'size': size, 'background': bg, 'prompt': prompt + NEG})

# ------------------------------------------------------------------
# 1. SOLDADOS (unidades do tabuleiro): 4 classes x 7 níveis
# ------------------------------------------------------------------
CLASSES = {
    'warrior': ('Warrior (tank soldier)',
        "young soldier with spiky red hair, light steel plate armor with rounded pauldrons, brown leather belt, "
        "short sword raised in the right hand and a red heater shield with a diamond emblem in the left hand, brown boots, determined smile"),
    'mage': ('Mage (area magic soldier)',
        "young mage with silver-blue hair and violet eyes, long purple robe with a vertical trim stripe, "
        "big floppy pointed wizard hat with a small yellow star, wooden staff topped by a glowing round orb, cheerful expression"),
    'archer': ('Archer (fast ranged soldier)',
        "young archer with golden blonde hair and green eyes, green hooded tunic with a red feather on the hood, "
        "diagonal leather strap, longbow held vertically in the left hand, quiver of arrows on the back, focused smile"),
    'rogue': ('Rogue (back-line assassin soldier)',
        "young rogue with dark purple hair and crimson eyes, dark grey leather outfit and hood, "
        "red scarf mask covering mouth and nose, a short dagger in each hand held in reverse grip, sly confident eyes"),
}
TIERS = [
    (1, 'Recruit', 'bronze', 'simple worn gear, no cape, plain weapon'),
    (2, 'Soldier', 'silver', 'cleaner gear with silver trims, warrior gets a simple round helmet'),
    (3, 'Veteran', 'gold', 'gold trims and a short gold-colored cape, better weapon'),
    (4, 'Elite', 'emerald green', 'emerald trims and cape, a plume or feather crest, weapon with faint green glow, subtle green aura around feet'),
    (5, 'Champion', 'ruby red', 'ornate ruby-trimmed armor or robe, flowing ruby cape, weapon glowing brightly, soft pink-red aura'),
    (6, 'Master', 'amethyst purple', 'majestic amethyst and gold ornaments, long cape, enchanted weapon with floating sparkles, purple aura'),
    (7, 'Legendary', 'prismatic cyan', 'legendary celestial gear with white-gold and cyan details, golden halo ring floating above the head, '
        'radiant weapon, floating light particles, cyan aura'),
]
for k, (cname, desc) in CLASSES.items():
    for lvl, tname, col, extra in TIERS:
        add(f'unit_{k}_{lvl}', f'units/{k}_{lvl}.png', '1024x1024',
            STYLE + CHAR + f" Subject: {cname}, evolution level {lvl} of 7 ('{tname}'). {desc}. "
            f"Tier details: {col} color accents; {extra}. Keep the same face, hair and silhouette as the other levels of this class so they read as the same unit evolving.",
            group='Soldados')

# ------------------------------------------------------------------
# 2. HERÓIS DA GUILDA: 4 classes x 8 raças (com coroa dourada de herói)
# ------------------------------------------------------------------
RACES = {
    'human': ('Human', 'warm peach skin, brown hair'),
    'elf': ('Elf', 'fair skin, long pointed ears, platinum blond hair, graceful'),
    'dwarf': ('Dwarf', 'stocky short build, tan skin, big braided copper-red beard covering the lower face'),
    'halfling': ('Halfling', 'very small and youthful, curly light-brown hair, rosy cheeks, bare-ish feet with small sandals'),
    'halforc': ('Half-Orc', 'soft green skin, two small lower tusks, black hair, muscular'),
    'dragonborn': ('Dragonborn', 'golden scaly skin, short reptilian snout, small backward horns, red crest instead of hair'),
    'tiefling': ('Tiefling', 'rose-red skin, curved dark horns, golden eyes, thin pointed tail, dark violet hair'),
    'gnome': ('Gnome', 'tiny build, big round nose, bright pink hair, curious sparkling eyes'),
}
for k, (cname, desc) in CLASSES.items():
    for r, (rname, rdesc) in RACES.items():
        add(f'hero_{k}_{r}', f'heroes/{k}_{r}.png', '1024x1024',
            STYLE + CHAR + f" Subject: named HERO of the guild, a {rname} {cname.split(' (')[0]}. Race traits: {rdesc}. "
            f"Class outfit: {desc} (adapt hair to the race). Hero markers: small golden crown, flowing golden cape, "
            f"ruby-level ornate gear with glowing weapon, soft golden aura behind. Confident heroic expression.",
            group='Heróis da Guilda')

# ------------------------------------------------------------------
# 3. COMANDANTE: 6 classes x 8 raças (com estandarte)
# ------------------------------------------------------------------
CMD = {
    'guerreiro': ('Warrior Commander (Battle Master)', 'heavy silver plate armor with red cloth, red banner, longsword and shield, red flowing cape'),
    'paladino': ('Paladin Commander (Oath of Devotion)', 'shining cream-white and gold plate armor, blue tabard and blue banner, holy sword with soft golden glow, blue cape'),
    'clerigo': ('Cleric Commander (Life Domain)', 'white and gold priest robes, golden circlet with a star gem, golden flanged mace with holy glow, small round sun shield, yellow banner'),
    'bardo': ('Bard Commander (College of Lore)', 'magenta and gold performer coat, golden circlet, wooden lute held in both hands, musical notes floating, yellow banner'),
    'mago': ('Wizard Commander (School of Evocation)', 'royal blue robes with cyan runes, tall dark-blue pointed hat with a gold band and crown, staff with a cyan glowing orb, cyan banner'),
    'ladino': ('Rogue Commander (Assassin)', 'black and violet leather armor, violet scarf mask, twin violet-glowing daggers, white hair, violet banner'),
}
for k, (cname, desc) in CMD.items():
    for r, (rname, rdesc) in RACES.items():
        add(f'cmd_{k}_{r}', f'commanders/{k}_{r}.png', '1024x1536',
            STYLE + CHAR + f" Subject: the ARMY COMMANDER, main character of the game, a {rname} {cname}. Race traits: {rdesc}. "
            f"Outfit: {desc}. Commander markers: holds or stands beside a tall wooden flagpole with a swallow-tail war banner "
            f"(banner color as described, gold star emblem on it), small gold crown or circlet, noble commanding pose, slightly taller and more detailed than regular soldiers.",
            group='Comandante')

# ------------------------------------------------------------------
# 4. MONSTROS (22) — voadores têm 2 quadros de asa
# ------------------------------------------------------------------
MON = [
    ('goblin', 'Goblin', 'small green-skinned goblin, huge horizontal pointed ears, angry yellow eyes, tiny fangs, ragged brown tunic, red bandana, rusty dagger', 'normal'),
    ('kobold', 'Kobold', 'small orange-red reptilian kobold, short snout, two little ivory horns, yellow eyes, tail, leather vest, holding a spear', 'normal'),
    ('wolf', 'Wolf', 'grey wolf seen from the front, big head with pointy ears, white muzzle, yellow angry eyes, bared fangs, bushy tail', 'normal'),
    ('hobgoblin', 'Hobgoblin Warlord (BOSS)', 'large orange-red hobgoblin warlord, iron horned helmet, dark iron armor with round pauldrons, crimson cape, big notched sword, fierce yellow eyes', 'boss'),
    ('zombie', 'Zombie', 'shambling grey-green zombie, torn blue shirt, arms stretched forward, messy dark hair, blank pale eyes, stitches on the forehead', 'normal'),
    ('spider', 'Giant Spider', 'giant dark purple spider seen from the front, round fuzzy body, eight bent legs, cluster of six glowing red eyes, small fangs, pink star mark on its back', 'normal'),
    ('harpy', 'Harpy', 'harpy woman with purple feathered wings instead of arms, wild dark purple hair, yellow bird legs with talons, mischievous fanged grin, flying', 'flyer'),
    ('greenhag', 'Green Hag (BOSS)', 'swamp witch with green skin, long crooked nose, wild black hair, tattered dark green shawl, staff topped with a skull with glowing green eyes, hunched', 'boss'),
    ('skeleton', 'Skeleton', 'animated skeleton warrior, big round skull with glowing blue pinpoint eyes, visible ribcage, rusty short sword', 'normal'),
    ('bat', 'Giant Bat', 'giant purple bat, huge membrane wings, big pointy ears, red eyes, two tiny fangs, flying', 'flyer'),
    ('ghoul', 'Ghoul', 'hunched grey-lavender ghoul, pale white eyes, long tongue, sharp claws, ragged dark clothes, pale spiky hair', 'normal'),
    ('skelknight', 'Skeleton Knight', 'skeleton knight in heavy dark steel armor, helmet with red plume, glowing red eyes in the skull, dark kite shield, sword', 'normal'),
    ('lich', 'Lich (BOSS)', 'undead lich archmage, skull face with glowing green eyes, golden spiked crown, hooded dark purple robe with gold trim, staff with green crystal, green ghostly aura', 'boss'),
    ('orc', 'Orc', 'muscular green-grey orc, lower tusks, black topknot hair, spiked leather armor, battle axe, angry red eyes', 'normal'),
    ('orcshaman', 'Orc Shaman', 'orc shaman with colorful feather headdress, bone necklace, yellow war paint, purple robe, totem staff with a small skull and green glow', 'normal'),
    ('griffon', 'Griffon', 'griffon with white eagle head, yellow beak, tan lion body, large feathered wings spread, orange fierce eyes, flying', 'flyer'),
    ('ogre', 'Ogre', 'huge fat tan-skinned ogre, small head, single tooth, belly, loincloth, big wooden club', 'big'),
    ('hillgiant', 'Hill Giant (BOSS)', 'massive hill giant, tan skin, big brown beard and messy hair, fur loincloth, holding a big grey boulder, blue angry eyes', 'boss'),
    ('cultist', 'Dragon Cultist', 'hooded cultist in a crimson robe, face hidden in shadow with two glowing orange eyes, golden star symbol on the chest, ceremonial golden dagger', 'normal'),
    ('troll', 'Troll', 'tall lanky blue-green troll, long nose, mossy green hair, very long arms with claws, hunched, yellow eyes, fanged grin', 'big'),
    ('wyrmling', 'Red Dragon Wyrmling', 'small cute red baby dragon, big head with little ivory horns, yellow belly, small bat wings, tail, angry yellow eyes, tiny flame in the mouth, flying', 'flyer'),
    ('reddragon', 'Ancient Red Dragon (FINAL BOSS)', 'huge ancient red dragon seen from the front, large curved ivory horns, open mouth with glowing fire inside, giant wings spread wide, yellow plated belly, claws, smoke wisps', 'flyer_boss'),
]
for k, name, desc, kind in MON:
    base = STYLE + ("Single monster, full body, chibi proportions (big head, small body), cute-menacing, front-facing 3/4 view, "
                    "walking toward the viewer, centered, transparent background, no ground, no text, no watermark. ")
    extra = {'normal': 'Regular enemy, small and readable.',
             'big': 'Large heavy enemy, wide silhouette.',
             'boss': 'BOSS: more detail, imposing pose, slightly larger and more ornate than regular enemies.',
             'flyer': 'Flying enemy, hovering in the air.',
             'flyer_boss': 'FINAL BOSS: epic and imposing, the most detailed monster of the game, wings spread.'}[kind]
    size = '1536x1024' if k == 'reddragon' else '1024x1024'
    if kind.startswith('flyer'):
        for f, wing in ((0, 'wings raised fully UP'), (1, 'wings swept fully DOWN')):
            add(f'mon_{k}_{f}', f'monsters/{k}_{f}.png', size,
                base + f"Subject: {name}. {desc}. {extra} Animation frame {f+1} of 2: {wing}; everything else identical between frames.",
                group='Monstros')
    else:
        add(f'mon_{k}', f'monsters/{k}.png', size, base + f"Subject: {name}. {desc}. {extra}", group='Monstros')

# ------------------------------------------------------------------
# 5. CENÁRIOS DAS 5 REGIÕES (campo de batalha, retrato)
# ------------------------------------------------------------------
REG = [
    ('forest', 'Whispering Forest', 'lush green grass with lighter patches, round cartoon trees and pine trees, little flowers, sunny'),
    ('swamp', 'Misty Swamp', 'murky olive-green ground, shallow dark water puddles, reeds and cattails, twisted dead trees, light green fog'),
    ('crypt', 'Forgotten Crypt', 'cold lavender-grey stone ground, tombstones, dead pine trees, purple mist, moonlight, a few blue will-o-wisps'),
    ('mountain', 'Iron Hills', 'sandy beige rocky ground, grey boulders, small pine trees, pebbles, bright cold daylight'),
    ('lair', 'Scarlet Lair', 'dark reddish volcanic ground, glowing orange lava cracks, black basalt rocks, embers floating, orange sky glow'),
]
BG = ("Top-down slightly tilted view of a battlefield for a vertical mobile tower defense game, portrait orientation. "
      "FIVE straight parallel vertical dirt paths run from the top edge to the bottom edge, evenly spaced across the full width, "
      "each path the same width; decoration (trees, rocks, props) only BETWEEN the paths and on the side margins, never covering a path. "
      "The top 15% fades into dark mist (where enemies come from). The bottom edge is plain ground (a castle wall is drawn on top in-game). "
      "No characters, no creatures, no text, no UI. ")
for k, name, desc in REG:
    add(f'bg_{k}', f'backgrounds/battle_{k}.png', '1024x1536', STYLE + BG + f"Region: {name}: {desc}.", bg='opaque', group='Cenários')
    add(f'banner_{k}', f'backgrounds/banner_{k}.png', '1536x1024',
        STYLE + f"Wide scenic illustration banner of the region '{name}' for a world map card: {desc}, cozy fantasy landscape, "
        "depth with foreground, midground and background, no characters, no text.", bg='opaque', group='Cenários')

add('bg_title', 'backgrounds/title.png', '1024x1536',
    STYLE + "Title screen key art, portrait. A cheerful chibi army of four heroes (red-haired sword warrior with shield, purple-hat mage, "
    "blonde green-hooded archer, red-masked rogue) standing on a castle wall at sunset, a commander holding a big war banner in the middle, "
    "a fantasy kingdom and distant dragon silhouette in the sky, magical sparkles. Leave the top 30% as open sky for the game logo. No text.",
    bg='opaque', group='Telas')
add('bg_menu', 'backgrounds/menu.png', '1024x1536',
    STYLE + "Calm menu background, portrait: interior of a cozy fantasy guild hall at night, wooden beams, banners, warm candlelight, "
    "map on the wall, soft purple and gold tones, slightly blurred feel through simple shapes, no characters, no text.", bg='opaque', group='Telas')
add('wall', 'ui/wall.png', '1536x1024',
    STYLE + "Horizontal castle wall segment seen from the front for a tower defense game: light grey stone bricks, crenellations on top, "
    "five evenly spaced arched wooden gates with iron bands, tileable left-right, transparent background above the crenellations, no text.",
    group='Telas')
add('tile', 'ui/board_tile.png', '1024x1024',
    STYLE + "Single square board tile for placing units: rounded square of purple stone with a lighter top face and darker bottom edge, "
    "faint engraved rune star in the center, thick dark outline, transparent background, no text.", group='Telas')

# ------------------------------------------------------------------
# 6. ÍCONES DE INTERFACE
# ------------------------------------------------------------------
UI = [
    ('coin', 'shiny gold coin with a small embossed star'),
    ('heart', 'red heart representing castle health'),
    ('emblem', 'golden hexagonal hero emblem badge with a small sword and a star'),
    ('star', 'big yellow five-pointed star (stage rating)'),
    ('star_empty', 'empty dark grey five-pointed star slot'),
    ('lock', 'golden padlock'),
    ('boss', 'small horned skull icon for a boss stage'),
    ('d20', 'twenty-sided die, purple with gold edges'),
    ('forge', 'blacksmith anvil with a hammer and sparks'),
    ('guild', 'heraldic shield with crossed swords'),
    ('bestiary', 'old leather monster book with a claw mark'),
    ('options', 'golden gear cog'),
    ('pause', 'pause symbol made of two rounded bars, white with outline'),
    ('speed', 'double forward arrows, orange'),
    ('summon', 'magic summoning circle glowing violet with a sparkle'),
    ('xp', 'small glowing green crystal shard (experience)'),
    ('castle', 'small castle tower'),
    ('banner', 'swallow-tail war banner on a pole with a gold star'),
]
for k, d in UI:
    add(f'icon_{k}', f'icons/{k}.png', '1024x1024', STYLE + ICON + f" Object: {d}.", group='Ícones de interface')
add('app_icon', 'icons/app_icon.png', '1024x1024',
    STYLE + "Mobile app icon, square full-bleed, no transparency: deep violet radial background, a pink-red heraldic shield with a gold star, "
    "crossed sword and magic staff behind it, sparkles. Bold, readable at small size, no text.", bg='opaque', group='Ícones de interface')
add('logo', 'ui/logo_emblem.png', '1536x1024',
    STYLE + "Game logo emblem WITHOUT any letters: ornate golden banner ribbon and shield crest with a small dragon silhouette and four tiny weapons "
    "(sword, staff, bow, daggers) arranged around, empty space in the center of the ribbon where the title will be added later. Transparent background.",
    group='Ícones de interface')

# ------------------------------------------------------------------
# 7. ÍCONES DE PERÍCIAS, TALENTOS E PODERES
# ------------------------------------------------------------------
SK = {
    'atletismo': 'flexed arm lifting a heavy iron dumbbell-shaped rock (Athletics)',
    'acrobacia': 'feathered boot mid-leap with motion lines (Acrobatics)',
    'furtividade': 'dark hood with glowing eyes in a shadow (Stealth)',
    'prestidigitacao': 'gloved hand with a spinning gold coin (Sleight of Hand)',
    'arcanismo': 'open spellbook with a floating violet rune (Arcana)',
    'historia': 'ancient scroll with a quill (History)',
    'investigacao': 'magnifying glass over a footprint (Investigation)',
    'natureza': 'green leaf with a paw print (Nature)',
    'religiao': 'golden holy sun symbol (Religion)',
    'percepcao': 'wide open eye with sparkle (Perception)',
    'intuicao': 'glowing light bulb-shaped crystal over a head silhouette (Insight)',
    'medicina': 'herb bundle with a red healing cross potion (Medicine)',
    'sobrevivencia': 'campfire with a compass (Survival)',
    'intimidacao': 'roaring horned helmet with angry eyes (Intimidation)',
    'persuasao': 'two hands shaking with a gold coin above (Persuasion)',
    'atuacao': 'lute with musical notes (Performance)',
}
for k, d in SK.items():
    add(f'skill_{k}', f'icons/skills/{k}.png', '1024x1024', STYLE + ICON + f" Round badge icon on a deep violet circle: {d}.", group='Perícias')
FE = {
    'lider': 'raised banner with a glowing gold star (Inspiring Leader)',
    'atirador': 'arrow hitting the center of a target (Sharpshooter)',
    'armasGrandes': 'huge two-handed greatsword (Great Weapon Master)',
    'sentinela': 'tower shield with a watchful eye (Sentinel)',
    'escudos': 'big round shield with a bash spark (Shield Master)',
    'conjurador': 'staff crossed with a sword and violet sparks (War Caster)',
    'elemental': 'swirl of fire, ice and lightning (Elemental Adept)',
    'espreitador': 'dagger emerging from shadow (Skulker)',
    'sortudo': 'four-leaf clover with a d20 (Lucky)',
    'alerta': 'hourglass with an exclamation spark (Alert)',
    'robusto': 'stone castle tower with a heart (Tough)',
    'curandeiro': 'healer kit bag with a green cross (Healer)',
    'habilidoso': 'three crossed tools: quill, lockpick and lute (Skilled)',
}
for k, d in FE.items():
    add(f'feat_{k}', f'icons/feats/{k}.png', '1024x1024', STYLE + ICON + f" Hexagonal gold-rimmed badge icon on a dark blue background: {d}.", group='Talentos')
PW = {
    'cmd_guerreiro': 'shouting war horn with orange shockwave (Commanding Shout)',
    'cmd_paladino': 'glowing hands with golden holy light (Lay on Hands)',
    'cmd_clerigo': 'radiant holy symbol bursting with light rays (Channel Divinity)',
    'cmd_bardo': 'pink musical notes swirling around a lute (Bardic Inspiration)',
    'cmd_mago': 'three violet magic missiles flying (Magic Missile)',
    'cmd_ladino': 'red crosshair mark over a target (Mark Target)',
    'hero_champion': 'spinning sword with orange whirlwind (Whirlwind Strike)',
    'hero_paladin': 'pillar of golden light (Divine Heal)',
    'hero_evoker': 'big fireball explosion (Fireball)',
    'hero_cryo': 'cone of ice shards (Cone of Cold)',
    'hero_hunter': 'rain of arrows falling from the sky (Arrow Rain)',
    'hero_sniper': 'piercing arrow leaving a bright beam (Piercing Shot)',
    'hero_assassin': 'red X slash mark (Deadly Strike)',
    'hero_shadow': 'swirling purple shadow blades (Shadow Dance)',
}
for k, d in PW.items():
    add(f'power_{k}', f'icons/powers/{k}.png', '1024x1024', STYLE + ICON + f" Round glowing ability button icon on a gold-rimmed circle: {d}.", group='Poderes')

# ------------------------------------------------------------------
# 8. EFEITOS VISUAIS
# ------------------------------------------------------------------
FX = [
    ('arrow', 'single wooden arrow with white fletching pointing up'),
    ('orb_arcane', 'glowing violet magic orb projectile with a small trail'),
    ('orb_frost', 'glowing icy cyan magic orb projectile with frost sparkles'),
    ('explosion', 'cartoon magic explosion burst, violet and white, round'),
    ('fireball', 'cartoon fire explosion, orange and yellow, round'),
    ('slash', 'curved white sword slash arc with a gold edge'),
    ('heal', 'green plus signs and sparkles rising'),
    ('poof', 'white cartoon smoke puff cloud with outline'),
    ('summon', 'vertical violet light pillar with sparkles'),
    ('levelup', 'golden burst of stars and rays'),
]
for k, d in FX:
    add(f'fx_{k}', f'fx/{k}.png', '1024x1024', STYLE + ICON + f" Visual effect sprite: {d}.", group='Efeitos')

# ------------------------------------------------------------------
os.makedirs(OUT, exist_ok=True)
with open(os.path.join(OUT, 'prompts.jsonl'), 'w', encoding='utf-8') as f:
    for it in items:
        f.write(json.dumps(it, ensure_ascii=False) + '\n')

# Markdown legível
groups = []
for it in items:
    if it['group'] not in groups:
        groups.append(it['group'])
md = []
md.append('# Crônicas de Mathair: prompts de arte\n')
md.append(f'Total: **{len(items)} imagens**. Gerado por `tools/arte/gerar_prompts.py` (edite lá e rode de novo).\n')
md.append('Os prompts estão em inglês porque os geradores seguem melhor instruções em inglês. Cada prompt já inclui o bloco de estilo, então funciona sozinho.\n')
md.append('## Bloco de estilo (comum a tudo)\n')
md.append('```\n' + STYLE + '\n```\n')
md.append('Personagens também recebem:\n\n```\n' + CHAR + '\n```\n')
md.append('Ícones também recebem:\n\n```\n' + ICON + '\n```\n')
md.append('## Resumo\n')
md.append('| Grupo | Qtde | Tamanho |\n|---|---|---|')
for g in groups:
    gi = [i for i in items if i['group'] == g]
    sizes = sorted(set(i['size'] for i in gi))
    md.append(f'| {g} | {len(gi)} | {", ".join(sizes)} |')
md.append('')
for g in groups:
    md.append(f'## {g}\n')
    for it in items:
        if it['group'] != g:
            continue
        p = it['prompt']
        md.append(f'### `{it["id"]}` → `{it["file"]}` ({it["size"]}, fundo {"transparente" if it["background"] == "transparent" else "opaco"})\n')
        md.append('```\n' + p + '\n```\n')
with open(os.path.join(OUT, 'PROMPTS.md'), 'w', encoding='utf-8') as f:
    f.write('\n'.join(md))
print(len(items), 'prompts ->', OUT)
for g in groups:
    print(' ', g, sum(1 for i in items if i['group'] == g))
