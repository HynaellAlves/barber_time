# Plano — Primeiro schema Prisma (User, Credencial, Barbearia, BarbeariaUsuario) e primeira migration

Data de criação: 2026-12-12

## Modelo de dados confirmado

- **`User`**: tabela única para qualquer tipo de usuário com login (Admin e Barbeiro por agora), diferenciados por um campo `role` (enum `ADMIN` | `BARBEIRO`). Sem FK direta para barbearia.
- **`Credencial`**: relação um-para-um com `User`, guarda `email` (único) e `senha` (hash). Nenhuma senha fica na tabela `User`.
- **`Barbearia`**: organização, sem login próprio.
- **`BarbeariaUsuario`**: tabela de relacionamento entre `Barbearia` e `User`, com restrição de unicidade em (`barbeariaId`, `userId`).

## Passos de execução

### 1. Editar `api/prisma/schema.prisma`

Adicionar:

```prisma
enum Role {
  ADMIN
  BARBEIRO
}

model User {
  id         String    @id @default(cuid())
  nome       String
  role       Role
  createdAt  DateTime  @default(now())
  updatedAt  DateTime  @updatedAt

  credencial       Credencial?
  barbeariaVinculos BarbeariaUsuario[]
}

model Credencial {
  id        String   @id @default(cuid())
  email     String   @unique
  senha     String
  userId    String   @unique
  createdAt DateTime @default(now())
  updatedAt DateTime @updatedAt

  user User @relation(fields: [userId], references: [id])
}

model Barbearia {
  id        String   @id @default(cuid())
  nome      String
  createdAt DateTime @default(now())
  updatedAt DateTime @updatedAt

  usuarios BarbeariaUsuario[]
}

model BarbeariaUsuario {
  id          String   @id @default(cuid())
  barbeariaId String
  userId      String
  createdAt   DateTime @default(now())
  updatedAt   DateTime @updatedAt

  barbearia Barbearia @relation(fields: [barbeariaId], references: [id])
  user      User      @relation(fields: [userId], references: [id])

  @@unique([barbeariaId, userId])
}
```

### 2. Rodar a primeira migration

- Dentro de `api/`, rodar `npx prisma migrate dev --name init`.
- Isso cria a pasta de migration SQL (`api/prisma/migrations/`) e aplica no banco PostgreSQL do Render (conexão já validada anteriormente).
- O Prisma Client é regenerado automaticamente em seguida (`api/generated/prisma`).

### 3. Validação

- Conferir que a migration foi aplicada sem erros.
- Rodar `npx prisma studio` ou uma consulta simples para confirmar que as 4 tabelas existem no banco (detalhado na Etapa 5).

## Critério de conclusão

- `schema.prisma` contém os 4 models (`User`, `Credencial`, `Barbearia`, `BarbeariaUsuario`) e o enum `Role`, exatamente como modelado.
- Migration criada e aplicada com sucesso no banco do Render.
- Prisma Client gerado sem erros.
- Nenhuma senha em texto puro ou fora da tabela `Credencial`.
