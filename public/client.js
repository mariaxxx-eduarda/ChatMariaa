
const socket = io();

let usuarioAtual = localStorage.getItem('xyz_usuario') || '';
let fotoUsuario = localStorage.getItem('xyz_foto') || null;
let chatAtual = { tipo: 'canal', alvo: 'Geral' };

const cores = ['#e1306c', '#833ab4', '#fd1d1d', '#f56040', '#0095f6', '#2ecc71'];

const corUsuario = localStorage.getItem('xyz_cor') ||
  cores[Math.floor(Math.random() * cores.length)];

localStorage.setItem('xyz_cor', corUsuario);

// Elementos DOM
const loginScreen = document.getElementById('login-screen');
const appContainer = document.getElementById('app-container');
const inputNome = document.getElementById('input-nome');
const inputFoto = document.getElementById('input-foto');
const previewFoto = document.getElementById('preview-foto');
const btnEntrar = document.getElementById('btn-entrar');
const erroLogin = document.getElementById('erro-login');
const perfilNome = document.getElementById('perfil-nome');
const perfilAvatar = document.getElementById('perfil-avatar');
const tituloConversa = document.getElementById('titulo-conversa');
const subtituloConversa = document.getElementById('subtitulo-conversa');
const headerAvatar = document.getElementById('header-avatar');
const mensagensLista = document.getElementById('mensagens');
const formChat = document.getElementById('form-chat');
const mensagemInput = document.getElementById('mensagem');
const listaUsuarios = document.getElementById('lista-usuarios');

// Novos elementos de mídia
const inputImagem = document.getElementById('input-imagem');
const btnGif = document.getElementById('btn-gif');
const painelGif = document.getElementById('painel-gif');
const inputGif = document.getElementById('input-gif');
const btnEnviarGif = document.getElementById('btn-enviar-gif');

const btnFigurinha = document.getElementById('btn-figurinha');
const painelFigurinhas = document.getElementById('painel-figurinhas');

const btnAudio = document.getElementById('btn-audio');
const gravacaoStatus = document.getElementById('gravacao-status');
const btnPararAudio = document.getElementById('btn-parar-audio');
const btnCancelarAudio = document.getElementById('btn-cancelar-audio');

const audioPreviewContainer = document.getElementById('audio-preview-container');
const audioPreview = document.getElementById('audio-preview');
const btnEnviarAudio = document.getElementById('btn-enviar-audio');


// Preenche dados salvos anteriormente
if (usuarioAtual) {
  inputNome.value = usuarioAtual;
}

if (fotoUsuario) {
  previewFoto.innerHTML = `<img src="${fotoUsuario}" alt="Perfil" />`;
}


// Função para converter arquivo em Base64
function arquivoParaBase64(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();

    reader.onload = () => resolve(reader.result);
    reader.onerror = () => reject(new Error('Não foi possível ler o arquivo.'));

    reader.readAsDataURL(file);
  });
}


// Função para redimensionar foto de perfil
function processarImagem(file, callback) {
  const reader = new FileReader();

  reader.onload = (e) => {
    const img = new Image();

    img.onload = () => {
      const canvas = document.createElement('canvas');
      const tamanho = 150;

      canvas.width = tamanho;
      canvas.height = tamanho;

      const ctx = canvas.getContext('2d');

      const minLado = Math.min(img.width, img.height);
      const sx = (img.width - minLado) / 2;
      const sy = (img.height - minLado) / 2;

      ctx.drawImage(
        img,
        sx,
        sy,
        minLado,
        minLado,
        0,
        0,
        tamanho,
        tamanho
      );

      callback(canvas.toDataURL('image/jpeg', 0.8));
    };

    img.onerror = () => alert('Não foi possível abrir essa imagem.');

    img.src = e.target.result;
  };

  reader.readAsDataURL(file);
}


// Escolher foto de perfil
inputFoto.addEventListener('change', (e) => {
  const file = e.target.files[0];

  if (!file) return;

  if (!file.type.startsWith('image/')) {
    alert('Escolha uma imagem válida.');
    return;
  }

  processarImagem(file, (base64) => {
    fotoUsuario = base64;

    localStorage.setItem('xyz_foto', base64);

    previewFoto.innerHTML = `<img src="${base64}" alt="Perfil" />`;
  });
});


// Montar avatar
function montarConteudoAvatar(nome, foto) {
  if (foto) {
    return `<img src="${foto}" alt="Perfil" />`;
  }

  return nome.charAt(0).toUpperCase();
}


// Entrar no Direct
function entrarNoChat() {
  const nome = inputNome.value.trim();

  if (!nome) {
    erroLogin.style.display = 'block';
    return;
  }

  erroLogin.style.display = 'none';

  usuarioAtual = nome;

  localStorage.setItem('xyz_usuario', nome);

  perfilNome.textContent = nome;

  perfilAvatar.innerHTML = montarConteudoAvatar(nome, fotoUsuario);

  if (!fotoUsuario) {
    perfilAvatar.style.background = corUsuario;
  }

  loginScreen.style.display = 'none';
  appContainer.style.display = 'flex';

  socket.emit('registrar usuario', {
    nome: usuarioAtual,
    cor: corUsuario,
    foto: fotoUsuario
  });

  mensagemInput.focus();
}

btnEntrar.addEventListener('click', entrarNoChat);

inputNome.addEventListener('keydown', (e) => {
  if (e.key === 'Enter') {
    e.preventDefault();
    entrarNoChat();
  }
});


// Criar elemento de mídia
function criarConteudoMensagem(dados) {
  const tipo = dados.tipoConteudo || 'texto';

  const bubble = document.createElement('div');
  bubble.className = 'bubble';

  if (tipo === 'imagem' || tipo === 'gif') {
    const img = document.createElement('img');

    img.src = dados.conteudo;
    img.alt = tipo === 'gif' ? 'GIF enviado' : 'Imagem enviada';
    img.className = 'midia-enviada';
    img.style.maxWidth = '250px';
    img.style.maxHeight = '250px';
    img.style.borderRadius = '12px';

    bubble.appendChild(img);

  } else if (tipo === 'audio') {
    const audio = document.createElement('audio');

    audio.controls = true;
    audio.src = dados.conteudo;
    audio.style.maxWidth = '250px';

    bubble.appendChild(audio);

  } else if (tipo === 'figurinha') {
    const figurinha = document.createElement('span');

    figurinha.textContent = dados.conteudo;
    figurinha.style.fontSize = '45px';

    bubble.appendChild(figurinha);

  } else {
    bubble.textContent = dados.mensagem || '';
  }

  return bubble;
}


// Renderizar mensagem
function renderizarMensagem(dados) {
  const ehMinha =
    dados.de.toLowerCase() === usuarioAtual.toLowerCase();

  const li = document.createElement('li');

  li.className = `msg-wrapper ${ehMinha ? 'minha' : 'outra'}`;

  if (!ehMinha) {
    const avatar = document.createElement('div');

    avatar.className = 'mini-avatar';
    avatar.style.background = dados.cor || '#833ab4';

    if (dados.foto) {
      const img = document.createElement('img');
      img.src = dados.foto;
      img.alt = 'Foto de perfil';
      avatar.appendChild(img);
    } else {
      avatar.textContent = dados.de.charAt(0).toUpperCase();
    }

    li.appendChild(avatar);
  }

  const conteudo = document.createElement('div');
  conteudo.className = 'msg-content';

  const remetente = document.createElement('span');
  remetente.className = 'msg-sender';
  remetente.textContent = dados.de;

  const hora = document.createElement('span');
  hora.className = 'msg-time';
  hora.textContent = dados.hora || '';

  conteudo.appendChild(remetente);
  conteudo.appendChild(criarConteudoMensagem(dados));
  conteudo.appendChild(hora);

  li.appendChild(conteudo);

  mensagensLista.appendChild(li);

  mensagensLista.scrollTop = mensagensLista.scrollHeight;
}


// Carregar histórico
socket.on('carregar historico', ({ tipo, alvo, mensagens }) => {
  if (chatAtual.tipo !== tipo || chatAtual.alvo !== alvo) return;

  mensagensLista.innerHTML = '';

  mensagens.forEach((msg) => {
    renderizarMensagem(msg);
  });
});


// Atualizar lista de usuários
socket.on('lista usuarios', (usuarios) => {
  const colegas = usuarios.filter(
    (u) => u.nome.toLowerCase() !== usuarioAtual.toLowerCase()
  );

  if (colegas.length === 0) {
    listaUsuarios.innerHTML =
      '<li class="empty-users">Aguardando colegas entrarem...</li>';

    return;
  }

  listaUsuarios.innerHTML = '';

  colegas.forEach((colega) => {
    const ativo =
      chatAtual.tipo === 'privado' &&
      chatAtual.alvo === colega.nome
        ? 'active'
        : '';

    const li = document.createElement('li');

    li.className = `channel-item ${ativo}`;
    li.setAttribute('data-tipo', 'privado');
    li.setAttribute('data-alvo', colega.nome);

    const avatarHtml = montarConteudoAvatar(colega.nome, colega.foto);

    li.innerHTML = `
      <div class="story-ring">
        <div class="story-avatar" style="background:${colega.cor}; color:#fff;">
          ${avatarHtml}
        </div>
      </div>
      <div class="channel-info">
        <h4></h4>
        <span>Conversa privada</span>
      </div>
      <div class="unread-dot"></div>
    `;

    li.querySelector('h4').textContent = colega.nome;

    li.addEventListener('click', () => {
      selecionarConversa('privado', colega.nome, avatarHtml, li);
    });

    listaUsuarios.appendChild(li);
  });
});


// Trocar entre chat geral e privado
function selecionarConversa(tipo, alvo, avatarHtml, elementoLi) {
  document.querySelectorAll('.channel-item').forEach((el) => {
    el.classList.remove('active');
  });

  elementoLi.classList.add('active');
  elementoLi.classList.remove('has-unread');

  chatAtual = { tipo, alvo };

  mensagensLista.innerHTML = '';

  if (tipo === 'canal') {
    tituloConversa.textContent = '#Geral';

    subtituloConversa.innerHTML =
      '<span class="status-dot"></span>Todos da equipe';

    headerAvatar.innerHTML = '#';

    socket.emit('abrir canal');

  } else {
    tituloConversa.textContent = alvo;

    subtituloConversa.innerHTML =
      '<span class="status-dot"></span>Conversa privada';

    headerAvatar.innerHTML = avatarHtml;

    socket.emit('abrir privado', alvo);
  }
}


// Abrir chat geral
document.querySelector('#lista-salas .channel-item')
  .addEventListener('click', function () {
    selecionarConversa('canal', 'Geral', '#', this);
  });


// Enviar texto
formChat.addEventListener('submit', (e) => {
  e.preventDefault();

  const texto = mensagemInput.value.trim();

  if (!texto || !usuarioAtual) return;

  if (chatAtual.tipo === 'canal') {
    socket.emit('mensagem canal', {
      mensagem: texto
    });

  } else {
    socket.emit('mensagem privada', {
      para: chatAtual.alvo,
      mensagem: texto
    });
  }

  mensagemInput.value = '';
});


// Receber mensagem geral
socket.on('nova mensagem canal', (dados) => {
  if (chatAtual.tipo === 'canal') {
    renderizarMensagem(dados);
  }
});


// Receber mensagem privada
socket.on('nova mensagem privada', (dados) => {
  const outroUsuario =
    dados.de.toLowerCase() === usuarioAtual.toLowerCase()
      ? dados.para
      : dados.de;

  if (
    chatAtual.tipo === 'privado' &&
    chatAtual.alvo.toLowerCase() === outroUsuario.toLowerCase()
  ) {
    renderizarMensagem(dados);

  } else {
    const itemLista = [...document.querySelectorAll(
      '.channel-item[data-tipo="privado"]'
    )].find((item) =>
      item.dataset.alvo.toLowerCase() === outroUsuario.toLowerCase()
    );

    if (itemLista) {
      itemLista.classList.add('has-unread');
    }
  }
});


// =====================================
// NOVAS FUNÇÕES: IMAGENS E GIFS
// =====================================


// Enviar mídia para o servidor
function enviarMidia(tipo, conteudo, nomeArquivo = '') {
  if (!usuarioAtual) {
    alert('Entre no chat antes de enviar mídias.');
    return;
  }

  const dados = {
    tipo,
    conteudo,
    nomeArquivo
  };

  if (chatAtual.tipo === 'canal') {
    socket.emit('midia canal', dados);

  } else {
    socket.emit('midia privada', {
      ...dados,
      para: chatAtual.alvo
    });
  }
}


// Enviar imagem
if (inputImagem) {
  inputImagem.addEventListener('change', async (e) => {
    const file = e.target.files[0];

    if (!file) return;

    if (!file.type.startsWith('image/')) {
      alert('Escolha um arquivo de imagem válido.');
      inputImagem.value = '';
      return;
    }

    if (file.size > 2.8 * 1024 * 1024) {
      alert('A imagem deve ter no máximo 2,8 MB.');
      inputImagem.value = '';
      return;
    }

    try {
      const base64 = await arquivoParaBase64(file);

      enviarMidia('imagem', base64, file.name);

    } catch (erro) {
      alert('Erro ao carregar a imagem.');
    }

    inputImagem.value = '';
  });
}


// Abrir e fechar painel GIF
if (btnGif && painelGif) {
  btnGif.addEventListener('click', () => {
    painelGif.style.display =
      painelGif.style.display === 'none' ? 'block' : 'none';

    if (painelFigurinhas) {
      painelFigurinhas.style.display = 'none';
    }
  });
}


// Enviar GIF por endereço
if (btnEnviarGif && inputGif) {
  btnEnviarGif.addEventListener('click', () => {
    const url = inputGif.value.trim();

    if (!url) {
      alert('Cole o endereço de um GIF.');
      return;
    }

    try {
      const endereco = new URL(url);

      if (!['http:', 'https:'].includes(endereco.protocol)) {
        throw new Error('Endereço inválido');
      }

      enviarMidia('gif', endereco.href, 'GIF');

      inputGif.value = '';
      painelGif.style.display = 'none';

    } catch {
      alert('Digite um endereço válido de imagem ou GIF.');
    }
  });
}


// =====================================
// NOVAS FUNÇÕES: FIGURINHAS
// =====================================

if (btnFigurinha && painelFigurinhas) {
  btnFigurinha.addEventListener('click', () => {
    painelFigurinhas.style.display =
      painelFigurinhas.style.display === 'none' ? 'flex' : 'none';

    if (painelGif) {
      painelGif.style.display = 'none';
    }
  });
}


// Clicar em uma figurinha
if (painelFigurinhas) {
  painelFigurinhas.querySelectorAll('.figurinha').forEach((botao) => {
    botao.addEventListener('click', () => {
      const figurinha = botao.dataset.figurinha;

      if (!figurinha) return;

      enviarMidia('figurinha', figurinha);

      painelFigurinhas.style.display = 'none';
    });
  });
}


// =====================================
// NOVAS FUNÇÕES: ÁUDIO
// =====================================

let gravadorAudio = null;
let partesAudio = [];
let audioBase64 = null;
let audioStream = null;
let audioPreviewURL = null;


// Liberar microfone
async function iniciarGravacao() {
  if (!usuarioAtual) {
    alert('Entre no chat antes de gravar um áudio.');
    return;
  }

  if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
    alert('Seu navegador não permite gravar áudio neste ambiente.');
    return;
  }

  if (!window.MediaRecorder) {
    alert('Seu navegador não suporta gravação de áudio.');
    return;
  }

  try {
    audioStream = await navigator.mediaDevices.getUserMedia({
      audio: true
    });

    partesAudio = [];

    gravadorAudio = new MediaRecorder(audioStream);

    gravadorAudio.ondataavailable = (e) => {
      if (e.data.size > 0) {
        partesAudio.push(e.data);
      }
    };

    gravadorAudio.onstop = async () => {
      const blob = new Blob(partesAudio, {
        type: gravadorAudio.mimeType || 'audio/webm'
      });

      if (blob.size > 2.8 * 1024 * 1024) {
        alert('O áudio ficou muito grande. Grave um áudio mais curto.');
        limparAudio();
        return;
      }

      try {
        audioBase64 = await arquivoParaBase64(blob);

        if (audioPreviewURL) {
          URL.revokeObjectURL(audioPreviewURL);
        }

        audioPreviewURL = URL.createObjectURL(blob);

        audioPreview.src = audioPreviewURL;

        audioPreviewContainer.style.display = 'flex';

      } catch {
        alert('Não foi possível preparar o áudio.');
      }

      gravacaoStatus.style.display = 'none';

      liberarMicrofone();
    };

    gravadorAudio.start();

    gravacaoStatus.style.display = 'flex';

    audioPreviewContainer.style.display = 'none';

  } catch (erro) {
    alert('Não foi possível acessar o microfone. Verifique a permissão do navegador.');
  }
}


// Botão iniciar gravação
if (btnAudio) {
  btnAudio.addEventListener('click', iniciarGravacao);
}


// Parar gravação
if (btnPararAudio) {
  btnPararAudio.addEventListener('click', () => {
    if (gravadorAudio && gravadorAudio.state !== 'inactive') {
      gravadorAudio.stop();
    }
  });
}


// Cancelar gravação
if (btnCancelarAudio) {
  btnCancelarAudio.addEventListener('click', () => {
    if (gravadorAudio && gravadorAudio.state !== 'inactive') {
      gravadorAudio.onstop = null;
      gravadorAudio.stop();
    }

    limparAudio();
  });
}


// Enviar áudio gravado
if (btnEnviarAudio) {
  btnEnviarAudio.addEventListener('click', () => {
    if (!audioBase64) {
      alert('Grave um áudio primeiro.');
      return;
    }

    enviarMidia('audio', audioBase64, 'audio');

    limparAudio();
  });
}


// Liberar microfone
function liberarMicrofone() {
  if (audioStream) {
    audioStream.getTracks().forEach((track) => track.stop());
    audioStream = null;
  }
}


// Limpar áudio
function limparAudio() {
  liberarMicrofone();

  partesAudio = [];
  audioBase64 = null;

  if (audioPreviewURL) {
    URL.revokeObjectURL(audioPreviewURL);
    audioPreviewURL = null;
  }

  if (audioPreview) {
    audioPreview.pause();
    audioPreview.removeAttribute('src');
    audioPreview.load();
  }

  if (gravacaoStatus) {
    gravacaoStatus.style.display = 'none';
  }

  if (audioPreviewContainer) {
    audioPreviewContainer.style.display = 'none';
  }
}

document.addEventListener("DOMContentLoaded", () => {

  const mensagens = document.getElementById("mensagens");

  if (!mensagens) return;

  let mensagemSelecionada = null;

  // Criar menu de apagar
  const menu = document.createElement("div");
  menu.className = "menu-apagar";

  menu.innerHTML = `
    <button type="button" class="acao-apagar">
      <svg viewBox="0 0 24 24"
        width="17" height="17"
        fill="none" stroke="currentColor"
        stroke-width="2"
        stroke-linecap="round"
        stroke-linejoin="round">
        <polyline points="3 6 5 6 21 6"></polyline>
        <path d="M19 6l-1 14H6L5 6"></path>
        <path d="M10 11v6"></path>
        <path d="M14 11v6"></path>
        <path d="M9 6V4h6v2"></path>
      </svg>
      Apagar mensagem
    </button>
  `;

  document.body.appendChild(menu);

  // Adicionar lixeira às mensagens
  function adicionarLixeiras() {

    mensagens.querySelectorAll(".msg-wrapper").forEach(msg => {

      if (msg.querySelector(".btn-apagar")) return;

      const conteudo = msg.querySelector(".msg-content");

      if (!conteudo) return;

      const botao = document.createElement("button");

      botao.className = "btn-apagar";
      botao.type = "button";
      botao.title = "Apagar mensagem";
      botao.setAttribute("aria-label", "Apagar mensagem");

      botao.innerHTML = `
        <svg viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          stroke-width="2"
          stroke-linecap="round"
          stroke-linejoin="round">
          <polyline points="3 6 5 6 21 6"></polyline>
          <path d="M19 6l-1 14H6L5 6"></path>
          <path d="M10 11v6"></path>
          <path d="M14 11v6"></path>
          <path d="M9 6V4h6v2"></path>
        </svg>
      `;

      conteudo.appendChild(botao);

    });
  }

  // Apagar mensagem selecionada
  function apagarMensagem() {

    if (!mensagemSelecionada) return;

    mensagemSelecionada.remove();

    mensagemSelecionada = null;
    menu.classList.remove("visivel");
  }

  // Clique na lixeira
  mensagens.addEventListener("click", (e) => {

    const botao = e.target.closest(".btn-apagar");

    if (!botao) return;

    mensagemSelecionada = botao.closest(".msg-wrapper");

    apagarMensagem();

  });

  // Botão direito do mouse
  mensagens.addEventListener("contextmenu", (e) => {

    const mensagem = e.target.closest(".msg-wrapper");

    if (!mensagem) return;

    e.preventDefault();

    mensagemSelecionada = mensagem;

    menu.classList.add("visivel");

    const largura = 175;
    const altura = 48;

    const x = Math.min(e.clientX, window.innerWidth - largura - 10);
    const y = Math.min(e.clientY, window.innerHeight - altura - 10);

    menu.style.left = Math.max(10, x) + "px";
    menu.style.top = Math.max(10, y) + "px";

  });

  // Clique na opção do menu
  menu.querySelector(".acao-apagar").addEventListener("click", () => {
    apagarMensagem();
  });

  // Fechar menu ao clicar fora
  document.addEventListener("click", (e) => {

    if (!menu.contains(e.target)) {
      menu.classList.remove("visivel");
    }

  });

  // Fechar com ESC
  document.addEventListener("keydown", (e) => {

    if (e.key === "Escape") {
      menu.classList.remove("visivel");
      mensagemSelecionada = null;
    }

  });

  // Detectar mensagens novas
  const observer = new MutationObserver(() => {
    adicionarLixeiras();
  });

  observer.observe(mensagens, {
    childList: true,
    subtree: true
  });

  // Adicionar às mensagens que já existem
  adicionarLixeiras();

});

