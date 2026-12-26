const installButton = document.querySelector('#installButton');
const toast = document.querySelector('#toast');
let installPrompt;
let installedAppDetected = false;
let toastTimer;
const isIOS = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
const isStandalone = window.matchMedia('(display-mode: standalone)').matches || window.navigator.standalone === true;
document.documentElement.classList.toggle('standalone-mode', isStandalone);

if (!isStandalone && 'getInstalledRelatedApps' in navigator) {
  navigator.getInstalledRelatedApps().then(apps => {
    installedAppDetected = apps.some(app => app.platform === 'webapp');
    if (installedAppDetected) {
      installPrompt = null;
      installButton.hidden = true;
    }
  }).catch(() => {});
}

function showToast(message) {
  toast.textContent = message;
  toast.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.remove('show'), 4800);
}

document.querySelector('#year').textContent = new Date().getFullYear();

window.addEventListener('beforeinstallprompt', event => {
  event.preventDefault();
  installPrompt = event;
  installButton.textContent = 'Instalar a app';
  installButton.hidden = false;
});

installButton.addEventListener('click', async () => {
  if (isStandalone || installedAppDetected) {
    installButton.hidden = true;
  } else if (installPrompt) {
    const promptEvent = installPrompt;
    installPrompt = null;
    await promptEvent.prompt();
    const choice = await promptEvent.userChoice;
    if (choice.outcome === 'accepted') installButton.hidden = true;
  } else if (isIOS) {
    showToast('No Safari, toca em Partilhar e escolhe «Adicionar ao ecrã principal».');
  } else {
    showToast('Abre o menu do navegador e escolhe «Instalar app» ou «Adicionar ao ecrã principal».');
  }
});

if (isStandalone) {
  installButton.hidden = true;
} else if (isIOS) {
  installButton.textContent = 'Adicionar ao ecrã';
}

window.addEventListener('appinstalled', () => {
  installButton.hidden = true;
});

// No iPhone, o leitor ocupa a própria app, sem as molduras do Google Sites.
if (isIOS && isStandalone) {
  const podcast = document.querySelector('.quick-podcast');
  const view = document.querySelector('#podcast-view');
  const back = view.querySelector('button');
  const main = document.querySelector('.app-frame');
  const base = new URL('../podcast-prazeres-interrompidos/', location.href);
  let frame;
  podcast.removeAttribute('target');
  podcast.setAttribute('aria-controls', view.id);
  podcast.addEventListener('click', event => {
    if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    if (frame) return;
    if (navigator.onLine === false) {
      showToast('Para abrir os episódios, liga o iPhone à internet.');
      return;
    }
    frame = document.createElement('iframe');
    frame.name = 'pi-podcast-app';
    frame.className = 'podcast-app-frame';
    frame.title = 'Episódios do Prazeres Interrompidos';
    frame.allow = 'autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture; web-share';
    frame.allowFullscreen = true;
    frame.src = base.href;
    main.inert = true;
    view.hidden = false;
    document.documentElement.classList.add('podcast-open');
    view.append(frame);
    back.focus({preventScroll:true});
  });
  back.addEventListener('click', () => {
    frame?.remove();
    frame = null;
    view.hidden = true;
    view.classList.remove('podcast-full');
    document.documentElement.classList.remove('podcast-open');
    main.inert = false;
    podcast.focus({preventScroll:true});
  });
  window.addEventListener('message', event => {
    if (!frame || event.origin !== base.origin || event.source !== frame.contentWindow) return;
    if (event.data?.type === 'pi:video-fullscreen') {
      view.classList.toggle('podcast-full', event.data.active === true);
    }
  });
}

if ('serviceWorker' in navigator && location.protocol.startsWith('http')) {
  window.addEventListener('load', async () => {
    const hadController = Boolean(navigator.serviceWorker.controller);
    let reloadedAfterUpdate = false;
    navigator.serviceWorker.addEventListener('controllerchange', () => {
      if (hadController && !reloadedAfterUpdate) {
        reloadedAfterUpdate = true;
        window.location.reload();
      }
    });
    try {
      const registration = await navigator.serviceWorker.register('./sw.js?v=14', { updateViaCache: 'none' });
      registration.addEventListener('updatefound', () => {
        const worker = registration.installing;
        if (!worker) return;
        worker.addEventListener('statechange', () => {
          if (worker.state === 'installed' && navigator.serviceWorker.controller) {
            showToast('A app foi atualizada.');
          }
        });
      });
      await registration.update();
    } catch (error) {
      console.warn('Não foi possível preparar o modo offline da app.', error);
    }
  });
}
