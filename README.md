# Fecha Conta

Solver de lançamentos: encontre os valores que fecham a conta.

**Demo:** https://fecha-conta-six.vercel.app/

Cole seus lançamentos, informe o valor procurado e descubra quais combinações chegam ao total — sem planilha travando.

## Como usar

1. **Seus lançamentos** — preencha a tabela (data, histórico, valor) ou cole uma tabela copiada do Excel no campo de importação. Aceita valores em R$ com vírgula decimal e separadores `;`, tab ou `|`.
2. **Valor procurado** — informe o total a encontrar, a tolerância (em R$) e o máximo de combinações.
3. **Resultado da busca** — as combinações que somam o total, dentro da tolerância.

## Como funciona

- Busca em profundidade (DFS) sobre os lançamentos, com precisão de centavos.
- Até 500 lançamentos por busca.
- Os valores são interpretados no formato brasileiro (`R$ 1.234,56`).

## Privacidade

Seus dados ficam neste navegador. Não há login, backend nem envio para servidor.

## Uso

Não há build nem dependências: basta abrir o `index.html` no navegador ou servir a pasta com qualquer servidor estático.

```bash
# exemplo
python3 -m http.server
```

## Licença

MIT — veja `LICENSE`.
