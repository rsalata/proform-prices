(() => {
  const frames = {prices:document.getElementById('priceFrame'),guide:document.getElementById('guideFrame')};
  const urls = {prices:'prices.html',guide:'guide.html'};
  window.go = function(tab) {
    if (!['home','prices','guide'].includes(tab)) tab = 'home';
    for (const name of ['home','prices','guide']) document.getElementById(name).hidden = name !== tab;
    document.querySelectorAll('[data-tab]').forEach(b => {
      b.classList.toggle('active', b.dataset.tab === tab);
      if (b.dataset.tab === tab) b.setAttribute('aria-current','page'); else b.removeAttribute('aria-current');
    });
    if (frames[tab] && !frames[tab].getAttribute('src')) frames[tab].src = urls[tab];
    history.replaceState(null,'','#'+tab);
  };
  window.openGuide = function(id) {
    go('guide');
    const jump = () => { frames.guide.contentWindow.location.hash = id; frames.guide.contentWindow.dispatchEvent(new Event('hashchange')); };
    if (frames.guide.contentDocument?.getElementById(id)) jump();
    else frames.guide.addEventListener('load', jump, {once:true});
  };
  window.addEventListener('hashchange', () => go(location.hash.slice(1)));
  go(location.hash.slice(1) || 'home');
  const status = document.getElementById('offlineStatus');
  const message = document.getElementById('updateStatus');
  const check = document.getElementById('checkUpdate');
  const apply = document.getElementById('applyUpdate');
  const say = text => { message.textContent = text; message.hidden = !text; };
  const release = window.PROFORM_RELEASE;
  document.getElementById('pricingDate').textContent = 'Price data: ' + release.pricingDate;
  let registration, reloading = false;
  function offerUpdate() { apply.hidden = false; say('An updated guide and price bundle is ready. Update now reloads the app and clears any current lookup entries.'); }
  function readyStatus() { status.textContent = navigator.onLine ? 'Ready offline' : 'Offline · saved guide & prices'; }
  if ('serviceWorker' in navigator) {
    navigator.serviceWorker.addEventListener('controllerchange', () => {
      if (reloading) location.reload(); else readyStatus();
    });
    navigator.serviceWorker.register('./service-worker.js', {updateViaCache:'none'}).then(async reg => {
      registration = reg;
      if (reg.waiting) offerUpdate();
      reg.addEventListener('updatefound', () => {
        const worker = reg.installing;
        worker.addEventListener('statechange', () => {
          if (worker.state === 'installed' && navigator.serviceWorker.controller) offerUpdate();
          if (worker.state === 'redundant') say('Update could not be saved. Your previous offline copy remains available. Try again when connected.');
        });
      });
      await navigator.serviceWorker.ready;
      readyStatus();
    }).catch(() => { status.textContent = 'Offline setup unavailable'; say('Reconnect and reload to save this app for offline use.'); });
  } else { status.textContent = 'Offline access unsupported in this browser'; check.disabled = true; }
  check.onclick = async () => {
    if (!navigator.onLine) { say('Connect to the internet to check for updates. Your saved version is still available.'); return; }
    if (!registration) { say('Offline setup is still in progress. Try again shortly.'); return; }
    check.disabled = true; say('Checking for updates…');
    try {
      await registration.update();
      if (registration.waiting) offerUpdate();
      else if (registration.installing) say('Downloading the updated guide and prices…');
      else say('You have the latest published version.');
    } catch { say('Could not reach the update server. Your saved version is still available.'); }
    finally { check.disabled = false; }
  };
  apply.onclick = () => { if (registration?.waiting) { reloading = true; registration.waiting.postMessage({type:'SKIP_WAITING'}); } };
  window.addEventListener('online', () => { if (registration?.active) readyStatus(); });
  window.addEventListener('offline', () => { if (registration?.active) readyStatus(); });
  let prompt;
  const install = document.getElementById('install');
  window.addEventListener('beforeinstallprompt', event => { event.preventDefault(); prompt = event; install.hidden = false; });
  install.onclick = async () => { if (!prompt) return; await prompt.prompt(); await prompt.userChoice; prompt = null; install.hidden = true; };
  window.addEventListener('appinstalled', () => { install.hidden = true; });
  const dialog = document.getElementById('installDialog');
  document.getElementById('installHelp').onclick = () => dialog.showModal();
  document.getElementById('closeInstall').onclick = () => dialog.close();
})();
