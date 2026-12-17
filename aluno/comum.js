// Código compartilhado entre a Área do aluno e o Painel da professora.
(function () {
  const CFG = window.ESCOLINHA_CONFIG || {};

  const INSTRUMENTOS = [
    { id: "teoria",  nome: "Teoria musical", cor: "var(--grape)" },
    { id: "piano",   nome: "Piano",          cor: "var(--coral)" },
    { id: "teclado", nome: "Teclado",        cor: "var(--tang)" },
    { id: "orgao",   nome: "Órgão",          cor: "var(--teal)" },
    { id: "violao",  nome: "Violão",         cor: "var(--sky)" },
    { id: "flauta",  nome: "Flauta doce",    cor: "var(--yellow)" },
  ];
  const INSTR = Object.fromEntries(INSTRUMENTOS.map((i) => [i.id, i]));

  function esc(s) {
    return String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  }

  function $(sel, el) { return (el || document).querySelector(sel); }

  let toastTimer;
  function toast(msg, erro) {
    let t = $(".toast");
    if (!t) { t = document.createElement("div"); t.className = "toast"; t.setAttribute("role", "status"); document.body.appendChild(t); }
    t.textContent = msg;
    t.classList.toggle("toast--erro", !!erro);
    t.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => { t.hidden = true; }, erro ? 6000 : 3200);
  }

  // Traduz as mensagens de erro mais comuns do Supabase.
  function traduzErro(e) {
    const m = String((e && (e.message || e.error_description)) || e || "");
    if (/Invalid login credentials/i.test(m)) return "E-mail ou senha não conferem. Confira e tente de novo.";
    if (/already registered|already been registered|User already/i.test(m)) return "Esse e-mail já tem senha criada. Use Entrar. Se esqueceu a senha, fale com a professora.";
    if (/não cadastrado|Database error saving new user/i.test(m)) return "Esse e-mail ainda não foi cadastrado pela professora Lilian. Fale com ela para liberar seu acesso.";
    if (/Password should be at least|at least 6/i.test(m)) return "A senha precisa ter pelo menos 6 caracteres.";
    if (/Email not confirmed/i.test(m)) return "Falta desligar a confirmação de e-mail no Supabase (veja o passo a passo).";
    if (/Failed to fetch|NetworkError|Load failed/i.test(m)) return "Sem conexão com a internet. Tente de novo em instantes.";
    if (/rate limit/i.test(m)) return "Muitas tentativas seguidas. Espere alguns minutos e tente de novo.";
    return m || "Algo deu errado. Tente de novo.";
  }

  function configurado() { return !!(CFG.supabaseUrl && CFG.supabaseAnonKey && window.supabase); }

  const sb = configurado()
    ? window.supabase.createClient(CFG.supabaseUrl, CFG.supabaseAnonKey, { auth: { persistSession: true, storageKey: "escolinha-auth" } })
    : null;

  // Extrai o código de um vídeo do YouTube a partir de qualquer formato de link.
  function youtubeId(url) {
    if (!url) return null;
    const m = String(url).match(/(?:youtube(?:-nocookie)?\.com\/(?:watch\?(?:.*&)?v=|embed\/|shorts\/|live\/|v\/)|youtu\.be\/)([A-Za-z0-9_-]{11})/);
    return m ? m[1] : null;
  }

  function videoHtml(url, titulo) {
    const id = youtubeId(url);
    if (!id) {
      return url ? `<a class="btn btn--ghost btn--small" href="${esc(url)}" target="_blank" rel="noopener">▶ Assistir o vídeo</a>` : "";
    }
    return `<div class="video"><button type="button" data-yt="${id}" aria-label="Assistir o vídeo: ${esc(titulo)}" style="background-image:url('https://i.ytimg.com/vi/${id}/hqdefault.jpg')"><span><svg width="26" height="26" viewBox="0 0 24 24" fill="#fff" aria-hidden="true"><path d="M8 5v14l11-7z"/></svg></span></button></div>`;
  }

  // Troca a miniatura pelo vídeo só quando o aluno toca (a página fica mais leve).
  document.addEventListener("click", (ev) => {
    const b = ev.target.closest("button[data-yt]");
    if (!b) return;
    const f = document.createElement("iframe");
    f.src = `https://www.youtube-nocookie.com/embed/${b.dataset.yt}?autoplay=1&rel=0`;
    f.title = b.getAttribute("aria-label") || "Vídeo";
    f.allow = "accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; fullscreen";
    f.allowFullscreen = true;
    b.replaceWith(f);
  });

  async function abrirArquivo(path) {
    // Abre a aba antes de esperar a resposta, para o celular não bloquear.
    const aba = window.open("", "_blank");
    const { data, error } = await sb.storage.from("materiais").createSignedUrl(path, 60 * 60);
    if (error || !data) { if (aba) aba.close(); toast("Não deu para abrir o arquivo. " + traduzErro(error), true); return; }
    if (aba) aba.location.href = data.signedUrl; else window.location.href = data.signedUrl;
  }

  const LOGO = `<svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><rect x="3" y="4" width="18" height="16" rx="3" fill="#fff7ee"/><path d="M7.5 4v16M12 4v16M16.5 4v16" stroke="#2b2150" stroke-width="1.6"/><rect x="6" y="4" width="3" height="9" rx="1" fill="#ff5a6e"/><rect x="10.5" y="4" width="3" height="9" rx="1" fill="#ff9a3c"/><rect x="15" y="4" width="3" height="9" rx="1" fill="#2fc4a6"/></svg>`;

  function avisoSemConfig(el) {
    el.innerHTML = `<div class="entrada wrap"><div class="cartao"><h1>Quase pronto</h1><p class="sub">A Área do aluno ainda não foi ligada ao Supabase. Preencha o arquivo <b>aluno/config.js</b> seguindo o passo a passo.</p></div></div>`;
  }

  // Tela de entrar / criar senha. Chama aoEntrar(session) quando dá certo.
  function telaEntrar(el, { titulo, subtitulo, permitirPrimeiroAcesso = true }) {
    let modo = "entrar";
    function render(msg, tipo) {
      const primeiro = modo === "primeiro";
      el.innerHTML = `
        <div class="entrada wrap">
          <form class="cartao" novalidate>
            <div style="display:grid;gap:6px">
              <h1>${primeiro ? "Primeiro acesso" : esc(titulo)}</h1>
              <p class="sub">${primeiro ? "Use o e-mail que você passou para a professora e escolha uma senha." : esc(subtitulo)}</p>
            </div>
            ${msg ? `<div class="aviso ${tipo === "ok" ? "aviso--ok" : "aviso--erro"}" role="alert">${esc(msg)}</div>` : ""}
            <div class="campo"><label for="email">E-mail</label><input id="email" name="email" type="email" autocomplete="email" inputmode="email" required></div>
            <div class="campo"><label for="senha">${primeiro ? "Crie uma senha" : "Senha"}</label><input id="senha" name="senha" type="password" autocomplete="${primeiro ? "new-password" : "current-password"}" required minlength="6">${primeiro ? `<span class="dica">Pelo menos 6 letras ou números.</span>` : ""}</div>
            ${primeiro ? `<div class="campo"><label for="senha2">Repita a senha</label><input id="senha2" name="senha2" type="password" autocomplete="new-password" required></div>` : ""}
            <button class="btn btn--primary" type="submit">${primeiro ? "Criar senha e entrar" : "Entrar"}</button>
            <div class="linha-acoes" style="justify-content:space-between">
              ${permitirPrimeiroAcesso ? `<button type="button" class="btn btn--link" data-modo>${primeiro ? "Já tenho senha" : "Primeiro acesso? Crie sua senha"}</button>` : ""}
              ${primeiro ? "" : `<button type="button" class="btn btn--link" data-esqueci>Esqueci a senha</button>`}
            </div>
          </form>
        </div>`;
      const form = $("form", el);
      const em = $("#email", el);
      em.value = sessionStorage.getItem("escolinha-email") || "";
      (em.value ? $("#senha", el) : em).focus();
      const bm = $("[data-modo]", el);
      if (bm) bm.onclick = () => { sessionStorage.setItem("escolinha-email", em.value); modo = primeiro ? "entrar" : "primeiro"; render(); };
      const be = $("[data-esqueci]", el);
      if (be) be.onclick = () => render("Sem problema! Mande uma mensagem para a professora Lilian que ela cria uma senha nova para você.", "ok");
      form.onsubmit = async (ev) => {
        ev.preventDefault();
        const email = em.value.trim().toLowerCase();
        const senha = $("#senha", el).value;
        sessionStorage.setItem("escolinha-email", email);
        if (!/^\S+@\S+\.\S+$/.test(email)) return render("Digite um e-mail válido.");
        if (senha.length < 6) return render("A senha precisa ter pelo menos 6 caracteres.");
        if (primeiro && senha !== $("#senha2", el).value) return render("As duas senhas estão diferentes.");
        const btn = $("button[type=submit]", el);
        btn.disabled = true; btn.textContent = "Um instante…";
        const r = primeiro
          ? await sb.auth.signUp({ email, password: senha })
          : await sb.auth.signInWithPassword({ email, password: senha });
        if (r.error) return render(traduzErro(r.error));
        if (!r.data.session) return render("Falta desligar a confirmação de e-mail no Supabase (veja o passo a passo).");
        // onAuthStateChange cuida do resto
      };
    }
    render();
  }

  function barra(el, links) {
    el.innerHTML = `
      <div class="wrap">
        <a class="brand" href="../"><span class="mk">${LOGO}</span><span><span class="nm">Lilian Schulz</span><span class="rl">área do aluno</span></span></a>
        <nav>${links}</nav>
      </div>`;
  }

  window.Escolinha = { CFG, sb, INSTRUMENTOS, INSTR, esc, $, toast, traduzErro, configurado, youtubeId, videoHtml, abrirArquivo, avisoSemConfig, telaEntrar, barra };
})();
