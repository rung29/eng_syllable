window.addEventListener('DOMContentLoaded', () => {
  const dialog = document.getElementById('family-sync-dialog');
  const form = document.getElementById('family-sync-form');
  const open = document.getElementById('btn-family-sync');
  const summary = document.getElementById('family-sync-summary');
  const status = document.getElementById('family-sync-status');
  const code = document.getElementById('family-sync-code');
  const copyValue = document.getElementById('family-sync-copy-value');
  const setup = document.getElementById('family-sync-setup');
  const connected = document.getElementById('family-sync-connected');
  let busy = false;

  function render() {
    setup.hidden = Boolean(familySync.code);
    connected.hidden = !familySync.code;
    summary.hidden = !familySync.code;
    summary.textContent = familySync.status;
    status.textContent = familySync.status;
  }

  async function run(work) {
    if (busy) return;
    busy = true;
    const controls = [...form.querySelectorAll('button, input')];
    controls.forEach(control => { control.disabled = true; });
    status.textContent = '連線中…';
    try {
      await work();
      code.value = '';
      if (!familySync.code) copyValue.value = '';
      copyValue.hidden = true;
      render();
    } catch (error) {
      status.textContent = error.message || '同步未完成，請稍後再試。';
    } finally {
      busy = false;
      controls.forEach(control => { control.disabled = false; });
    }
  }

  open.onclick = () => {
    render();
    dialog.showModal();
  };
  document.getElementById('btn-family-close').onclick = () => dialog.close();
  dialog.addEventListener('cancel', event => {
    if (busy) event.preventDefault();
  });
  dialog.addEventListener('close', () => {
    code.value = '';
    copyValue.value = '';
    copyValue.hidden = true;
  });
  form.onsubmit = event => {
    event.preventDefault();
    void run(() => familySync.connect(code.value));
  };
  document.getElementById('btn-family-create').onclick = () => run(() => familySync.connect('', true));
  document.getElementById('btn-family-now').onclick = () => run(() => familySync.sync());
  document.getElementById('btn-family-disconnect').onclick = () => run(() => familySync.disconnect());
  document.getElementById('btn-family-copy').onclick = async () => {
    try {
      await navigator.clipboard.writeText(familySync.code);
      status.textContent = '已複製家庭同步碼';
    } catch {
      copyValue.value = familySync.code;
      copyValue.hidden = false;
      copyValue.select();
      status.textContent = '請複製已選取的同步碼';
    }
  };
  window.addEventListener('family-sync-change', event => {
    render();
    if (!event.detail.refresh) return;
    window.landingController.refreshPlayerDropdown();
    const practice = window.practiceController;
    practice.best = readPracticeBest();
    practice.updateBestLabels();
    if (window.landingController.leaderboardModal.classList.contains('show')) {
      window.landingController.renderLeaderboardTable();
    }
  });
  const refresh = () => void familySync.sync().catch(() => {});
  window.addEventListener('online', refresh);
  window.addEventListener('pageshow', event => { if (event.persisted) refresh(); });
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') refresh();
    else if (familySync.code && !familyEqual(familySync.cache.base, familySync.cache.current)) refresh();
  });
  render();
  refresh();
});
