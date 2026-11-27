# Crônicas de Mathair — Merge Defense

Tower defense com **merge** num mundo de fantasia inspirado em D&D (SRD 5.1), com visual chibi estilo anime e cel shading. Feito para Android (Capacitor), mas também roda em qualquer navegador.

## Como jogar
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
- `www/js/engine.js`: motor de batalha (lógica pura, roda no Node)
- `www/js/art.js`: sprites desenhados por código (chibi + cel shading)
- `www/js/render.js`: renderização da batalha
- `www/js/ui.js`: telas (hub, mapa, guilda, criação de ficha, forja, bestiário)
- `tools/sim.js`, `tools/capacity.js`, `tools/table.js`: bot de simulação usado para balancear as fases

Conteúdo de regras do System Reference Document 5.1 © Wizards of the Coast, sob licença CC-BY 4.0. Personagens, mundo e arte são originais.
