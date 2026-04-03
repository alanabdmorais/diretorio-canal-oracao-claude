# Fluxo Completo — Canal Oração

Data: 2026-04-03
Status: Em desenvolvimento

---

## Visão Geral do Processo

Este documento descreve o fluxo completo de produção de vídeos do Canal Oração,
desde a extração do conhecimento até a publicação.

---

## Etapa 1: Extração de Conhecimento

**Objetivo:** Obter o conteúdo bruto (transcrições, textos, referências) que servirá
de base para as orações.

**Ferramentas:**
- yt-dlp (download de vídeos e legendas)
- Whisper / transcrição automática (opcional)

**Resultado esperado:** Arquivo de texto com o conteúdo extraído.

---

## Etapa 2: Geração da Oração

**Objetivo:** Transformar o conteúdo extraído em uma oração estruturada.

**Ferramentas:**
- Claude (Anthropic) — via API ou interface web
- Editor de Orações Claude (projeto local)

**Resultado esperado:** Texto da oração dividido em blocos, exportado como `blocos.json`.

---

## Etapa 3: Produção do Vídeo

**Objetivo:** Montar o vídeo final com imagens, áudio e legenda sincronizada.

**Ferramentas:**
- Match Oração Claude — sugestão de vídeos Pixabay por bloco
- DescricaoCena Claude — geração de descrições de cena
- ffmpeg (via Termux no Android) — montagem final
- Planilha Matriz Universal — banco de dados de vídeos

**Resultado esperado:** Vídeo final exportado para publicação.

---

## Comunicação entre Projetos

```
Editor de Orações → blocos.json → Match Oração Claude
Match Oração Claude → match_oracao_ffmpeg.csv → ffmpeg/Termux
DescricaoCena → descricoes_geradas.csv → Planilha Matriz (PROCV)
```

---

## Observações

[Adicione suas observações aqui]
