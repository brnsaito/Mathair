# Crônicas de Mathair — Merge Defense

Tower defense com **merge** num mundo de fantasia inspirado em D&D (SRD 5.1), com visual chibi estilo anime e cel shading. Feito para Android (Capacitor), mas também roda em qualquer navegador.

## Como jogar
- **O Comandante** é o personagem principal: uma ficha de D&D 5e adaptada. Ao começar você escolhe a **classe** (Guerreiro, Paladino, Clérigo, Bardo, Mago ou Ladino), **raça**, **antecedente**, **perícias** e rola os **atributos** (4d6). Ele fica na muralha durante as batalhas e ganha XP em todas elas, do nível 1 ao 20:
  - **Bônus de proficiência** (+2 a +6): todos os soldados ganham +2% de dano por ponto.
  - **16 perícias** adaptadas para fortalecer o exército (ex.: Atletismo → vida e dano dos guerreiros; Arcanismo → dano dos magos; Intimidação → inimigos mais lentos; Persuasão → mais ouro). O efeito cresce com o bônus da perícia (modificador do atributo + proficiência, ou o dobro com **especialização**).
  - **Tabela de progressão** de cada classe com características nos moldes do SRD (Ataque Extra, Aura de Coragem, Ataque Furtivo, Intervenção Divina...).
  - **Talentos** nos níveis 4, 8, 12, 16 e 19 (ou +2 em um atributo): Líder Inspirador, Atirador de Elite, Sentinela, Sortudo, Habilidoso e outros.
  - **Poder de Comando** ativo (toque no Comandante quando aparecer o "!"), que evolui nos níveis 5, 11 e 17.
- **Invocar** chama uma unidade aleatória: **Guerreiro**, **Mago**, **Arqueiro** ou **Ladino**.
- **3 iguais (mesma classe e nível) = 1 do nível seguinte.** Arraste uma sobre a outra ou toque e use "Evoluir". São 7 níveis: Recruta → Soldado → Veterano → Elite → Campeão → Mestre → Lendário.
- **Guerreiro** bloqueia a pista da sua coluna e segura os inimigos no portão (tanque). **Arqueiro** dispara rápido (+60% contra voadores). **Mago** lança orbes mágicos em área, que ignoram armadura e congelam a partir do nível 4. **Ladino** ataca a **linha de fundo**, os inimigos mais distantes (ótimo contra curandeiros).
- **Fichas de Herói:** cada unidade que chega ao **nível 5** dá um **Emblema**. Na Guilda você cria a ficha: classe, subclasse (2 por classe, cada uma com sua habilidade), raça (8 do SRD) e atributos rolados em **4d6 descartando o menor**. Heróis sobem de nível entre as fases e têm uma habilidade ativa.
- **Forja:** melhorias permanentes por classe, pagas com o ouro das vitórias.
- 30 fases em 5 regiões, com chefe no fim de cada uma: Senhor Hobgoblin, Bruxa Verde, Lich, Gigante da Colina e Dragão Vermelho Ancião.

## Rodar no navegador
```
npm run serve     # abre em http://localhost:8080
```

## Gerar o APK
Todo push roda o workflow **Build APK Android**. O APK fica em *Actions → execução → Artifacts → mathair-apk*. Para gerar na sua máquina (precisa de Android SDK + JDK 21):
```
npm install
npm run apk       # android/app/build/outputs/apk/debug/app-debug.apk
```

## Estrutura
- `www/js/data.js`: classes, raças, monstros, regiões, tabela de dificuldade
- `www/js/commander.js`: regras do Comandante (classes, perícias, talentos, progressão)
- `www/js/ui_cmd.js`: criação e ficha do Comandante
- `www/js/engine.js`: motor de batalha (lógica pura, roda no Node)
- `www/js/art.js`: sprites desenhados por código (chibi + cel shading)
- `www/js/render.js`: renderização da batalha
- `www/js/ui.js`: telas (hub, mapa, guilda, criação de ficha, forja, bestiário)
- `tools/sim.js`, `tools/capacity.js`, `tools/table.js`: bot de simulação usado para balancear as fases

Conteúdo de regras do System Reference Document 5.1 © Wizards of the Coast, sob licença CC-BY 4.0. Personagens, mundo e arte são originais.
