# Canal Oração — Diretório Central

Página web local que centraliza todos os projetos, ferramentas, links e documentação
do fluxo de produção do Canal Oração.

---

## Como Usar

1. Abra o arquivo `index.html` diretamente no navegador
2. Não é necessário servidor — funciona como arquivo local
3. Todos os dados são salvos automaticamente no `localStorage` do navegador

---

## Estrutura de Pastas

```
Canal Oracao/
├── index.html
├── README.md
├── css/
│   └── style.css
├── js/
│   └── main.js
└── docs/
    ├── chaves_api.md
    ├── fluxo_completo.md
    ├── instrucoes_uso/
    │   (arquivos .md com instruções de uso)
    └── backups_projetos/
        (backups dos projetos em .md)
```

---

## Funcionalidades

- Navegação por abas (seções fixas + etapas criadas pelo usuário)
- Cards por etapa com tipo, status, link, comando copiável
- Bloco de Notas Geral por etapa (com links `[[Nome]]` para blocos secundários)
- Blocos de Notas Secundários com link âncora único
- Persistência automática via localStorage
- Exportar backup dos dados em JSON

---

## Projetos do Fluxo

| Projeto | Tecnologia | Função |
|---------|-----------|--------|
| Editor de Orações Claude | HTML/JS (local) | Roteiro → blocos → áudio → SRT |
| Match Oração Claude | HTML/JS (local) | Match semântico blocos ↔ vídeos Pixabay |
| DescricaoCena Claude | Node.js | Gera descrições de cena via IA |
| Pixabay Downloader | Google Apps Script | Busca e visualiza vídeos no Sheets |

---

## Backup dos Dados

Clique no botão **Exportar** no cabeçalho para baixar um arquivo JSON
com todos os cards, notas e etapas criados.

Para restaurar: importe o JSON via console do navegador:
```js
localStorage.setItem('canal-oracao-dir', JSON.stringify(dadosDoArquivo));
location.reload();
```
