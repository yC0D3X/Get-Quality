# Get Quality — Gerador de OS

App de ordem de serviço com PDF, banco de itens em tempo real (Firebase
Firestore) e login via Google com liberação de acesso por admin.

## Estrutura (modular)

```
index.html          Esqueleto: portão de login (#gate) + app + imports
css/styles.css      Todo o visual
js/firebase.js      Conexão (db, auth)
js/store.js         Estado compartilhado, utilidades e barramento de eventos
js/auth.js          Login (portão), controle de acesso e trava
js/os.js            Ordem de serviço (ambientes, itens, render)
js/banco.js         Banco de itens (Firestore, modal, criar/excluir)
js/acessos.js       Painel admin (liberar acesso e tornar/remover admin)
js/pdf.js           Geração de PDF + WhatsApp
js/main.js          Liga tudo e só conecta o banco após acesso liberado
```

## Importante: rodar via servidor (http), não abrindo o arquivo

Os módulos ES (`<script type="module">`) **não funcionam** abrindo o
`index.html` com duplo clique (`file://`). Use um servidor:

- GitHub Pages (produção) já serve por http — funciona direto.
- Local, para testar: `python3 -m http.server` na pasta e abra
  `http://localhost:8000`.

## Como funciona a trava de acesso

1. Ao abrir o site, o `<body>` **não** tem a classe `app-ready`, então o CSS
   esconde todo o app e mostra só o portão de login (`#gate`).
2. Depois do login, `js/auth.js` lê `usuarios/{uid}` no Firestore:
   - `admin: true`   → acesso total + pode liberar/promover outros.
   - `aprovado: true`→ acesso ao app e ao banco de itens.
   - nenhum dos dois → fica no portão, "aguardando liberação".
3. O app (e a conexão com o banco de itens) só é montado quando o acesso é
   confirmado — `js/main.js` só chama `conectarBanco()` aí.

**O JavaScript é só a interface.** Quem quer burlar abre o DevTools e força
`ADMIN=true` — por isso a segurança real está nas regras do Firestore abaixo.
Mesmo com a UI aberta na força, sem permissão o Firestore recusa ler/gravar.

## Donos iniciais

Em `js/store.js`, `OWNERS` lista os e-mails que já entram como admin no 1º
login. Hoje: `mchagas.dev@gmail.com`. Depois disso, promova outras pessoas
pelo painel 👥 Acessos — fica gravado em `usuarios/{uid}.admin` no Firestore.

## Regras do Firestore (cole no Console → Firestore → Regras)

Troque o e-mail do dono se precisar. É isto que impede a burla.

```
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {

    function logado() { return request.auth != null; }

    function ehDono() {
      return logado() && request.auth.token.email == 'mchagas.dev@gmail.com';
    }

    function meuDoc() {
      return get(/databases/$(database)/documents/usuarios/$(request.auth.uid)).data;
    }

    function ehAdmin() {
      return logado() && ( ehDono() ||
        ( exists(/databases/$(database)/documents/usuarios/$(request.auth.uid))
          && meuDoc().admin == true ) );
    }

    function temAcesso() {
      return logado() && ( ehAdmin() ||
        ( exists(/databases/$(database)/documents/usuarios/$(request.auth.uid))
          && meuDoc().aprovado == true ) );
    }

    match /usuarios/{uid} {
      // cada um lê o próprio; admin lê todos
      allow read: if ehAdmin() || request.auth.uid == uid;

      // criar o próprio doc ao logar: dono pode nascer admin;
      // qualquer outro SÓ pode se criar pendente (não pode se auto-liberar)
      allow create: if logado() && request.auth.uid == uid && (
        ehDono() ||
        ( request.resource.data.admin == false &&
          request.resource.data.aprovado == false )
      );

      // admin altera qualquer um; o dono pode se promover
      allow update: if ehAdmin() || (request.auth.uid == uid && ehDono());

      allow delete: if ehAdmin();
    }

    match /itens/{id} {
      // quem tem acesso lê; só quem tem acesso edita o banco
      allow read:  if temAcesso();
      allow write: if temAcesso();
    }
  }
}
```

> Observação: o 1º login do dono precisa escrever `admin:true` no próprio
> doc. A regra de `create`/`update` acima permite isso **só** para o e-mail
> do dono — ninguém mais consegue se auto-liberar.
