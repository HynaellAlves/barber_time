# Spec: Visão de barbearia (agenda do barbeiro)

## Objetivo

Criar a primeira versão da área do sistema voltada ao barbeiro: uma tela de agenda com navegação por dia e por semana, acessível a quem tiver a permissão correspondente. Nesta etapa a agenda é apenas estrutural — mostra a navegação entre dias/semanas e o espaço onde os agendamentos aparecerão, mas não inclui ainda a marcação de horário de cliente.

## Necessidade

O sistema hoje só tem a visão administrativa (`/admin`). O profile `BARBER` já existe no catálogo de seed, mas não tem nenhuma permissão nem tela associada — não há como um barbeiro acessar o sistema para algo além do que o admin já vê. Esta spec cria a base de acesso e a tela inicial dessa área, abrindo caminho para o agendamento real em specs futuras.

## Necessidade de acesso baseado em permissão

O controle de acesso a esta nova área deve seguir exatamente o padrão já usado no projeto: checagem por chave de permissão (ex: guard comparando contra uma permissão cadastrada), nunca checagem direta do valor de `role`/profile. Isso mantém consistência com o restante do sistema, onde todo acesso é mediado por permissões e não por papel fixo.

## Pontos afetados

- **Backend**: nova permissão de acesso à agenda (chave a ser definida no plano), cadastrada no catálogo de seed; possível novo módulo/rota para suportar a tela (dependendo do levantamento técnico da próxima etapa — ex: endpoint para ler os dados do barbeiro logado e sua barbearia vinculada).
- **Frontend**: nova área de rotas (fora de `/admin`, já que é destinada ao barbeiro, não ao administrador), com uma tela de agenda com navegação por dia/semana, protegida pela nova permissão.
- **Perfis/permissões**: o profile `BARBER` passa a ter a nova permissão atribuída, para que o fluxo funcione de ponta a ponta.

## Fora de escopo (fica para specs futuras)

- Marcação de horário de cliente (agendamento em si).
- Cadastro de serviços e preços da barbearia.
- Horário de funcionamento/expediente do barbeiro.
- Qualquer tela de gestão de equipe pelo próprio barbeiro.
