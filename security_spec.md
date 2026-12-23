# Especificação de Segurança — CRM Studio Pilates

## 1. Invariantes de Dados

1. **Isolamento por Proprietário (PII)**: Todos os documentos (`config`, `bookings`, `templates`) residem em `/studios/{ownerId}/...`. Somente o usuário autenticado com e-mail verificado (`request.auth.token.email_verified == true`) e `request.auth.uid == ownerId` pode ler, listar, criar, atualizar ou excluir registros.
2. **Integridade de Identidade**: `ownerId` no payload é obrigatório, deve coincidir com `request.auth.uid` e com o segmento `{ownerId}` da URL, e é imutável em updates.
3. **Regra de Elegibilidade da Condição Especial**: `planType == 'promo_207'` só é permitido quando `isGymMember == false` (não alunos).
4. **Higiene de Chaves (Anti-Shadow Field)**: Toda criação exige `keys().hasAll(...)` e `keys().hasOnly(...)`; toda atualização usa branches nomeados por ação com `affectedKeys().hasOnly(...)`.
5. **Integridade Temporal**: `createdAt == request.time` na criação (imutável depois) e `updatedAt == request.time` na criação e em toda atualização.
6. **Limites de Tamanho e Regex**: Todo ID de documento segue `^[a-zA-Z0-9_\-]+$` (<= 128 chars), toda string possui tamanho mínimo e máximo, datas seguem `^\d{4}-\d{2}-\d{2}$`, horários seguem `^\d{2}:\d{2}$`, e arrays têm teto rígido (`availableDates <= 15`, `timeSlots <= 16`).

## 2. "Dirty Dozen" Payloads (Bloqueados com PERMISSION_DENIED)

1. Leitura de `/studios/{outroUid}/bookings/{id}` por usuário não proprietário (leak de telefone/nome).
2. `list` em `/studios/{ownerId}/bookings` sem `request.auth.uid == ownerId` ou com `resource.data.ownerId != request.auth.uid`.
3. Criação de booking com `ownerId` forjado (`ownerId: "vitima"`).
4. Criação de booking com campo sombra (`isAdmin: true` ou `extra: 1`).
5. Criação de booking com `email_verified: false` tentando burlar autenticação.
6. Criação de booking com `bookingId` contendo > 128 chars ou caracteres inválidos (`a$b`).
7. Atualização de `planType: "promo_207"` para um registro onde `isGymMember == true`.
8. Atualização de booking alterando `createdAt` ou `ownerId`.
9. Atualização de booking com `saleValue: -50` ou `saleValue: "cem"` (value poisoning).
10. Atualização de `updatedAt` com timestamp antigo fabricado pelo cliente em vez de `request.time`.
11. Criação de `StudioConfig` com `availableDates` com 50 itens (overflow de array).
12. Criação de `MessageTemplate` com `body` vazio ou maior que 2000 caracteres.
