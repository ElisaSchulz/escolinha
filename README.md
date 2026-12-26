# escolinha

Site da Lilian Schulz · Musicista: https://elisaschulz.github.io/escolinha/

## Área do aluno (`aluno/`)

Área só para alunos, com as aulas e o material de teoria musical (PDFs e vídeos).

- **Alunos:** `aluno/` · entram com e-mail e senha e veem as aulas dos instrumentos deles. Teoria musical é dividida em estágios: o aluno começa no estágio 1 e a professora libera o próximo quando ele passa na prova.
- **Professora:** `aluno/professora.html` · cadastra alunos, sobe PDFs, cola links de vídeo do YouTube, libera estágios e troca senhas.
- **Por trás:** Supabase (login, banco e arquivos, plano grátis). As regras de quem vê o quê ficam em `supabase/configurar.sql`, não no navegador. O material nunca vai para este repositório, que é público.
- **Como ligar:** [`supabase/PASSO-A-PASSO.md`](supabase/PASSO-A-PASSO.md).

## Rodízio de Organistas (`rodizio.html`)

Ferramenta para montar o rodízio mensal de organistas das igrejas (culto + Reunião de Jovens e Menores), substituindo o processo manual no Excel.

**Link:** https://elisaschulz.github.io/escolinha/rodizio.html — funciona no celular e no computador, sem instalar nada.

**Como usar (4 passos na tela):**

1. **Escolha a igreja** — as 7 igrejas já vêm cadastradas, cada uma com sua cor. Para mudar organistas, dias de culto ou a cor, toque em "Mudar organistas, dias de culto ou cor". Dá para adicionar igrejas em "+ Nova igreja".
2. **Escolha o mês** com as setas ◀ ▶.
3. **Monte o rodízio** — quem começa já vem escolhido para continuar de onde parou no mês anterior.
4. **Confira e baixe** — toque em qualquer nome para trocar a organista, remova ou inclua datas, preencha Ensaio e Limpeza e toque em "Baixar imagem do rodízio" ou em "Baixar em PDF" (uma folha A4, boa para imprimir).

Tudo fica salvo automaticamente no próprio aparelho.

**Tutorial:** https://elisaschulz.github.io/escolinha/tutorial.html (também pelo botão "Como usar", no topo do app). Há uma versão em PDF em `tutorial/como-usar-rodizio.pdf` para imprimir ou mandar no WhatsApp.

### Versões de uma igreja só

Para quem ajuda só com uma igreja. Não trazem as outras igrejas nem link para o app completo, e cada uma salva os dados à parte. São cópias do `rodizio.html`: melhorias feitas lá precisam ser repetidas nelas.

- **Boa Vista:** https://elisaschulz.github.io/escolinha/boa-vista.html
- **Campos Elíseos:** https://elisaschulz.github.io/escolinha/campos-eliseos.html
