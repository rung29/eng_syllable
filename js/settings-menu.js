window.addEventListener('DOMContentLoaded', () => {
  const menu = document.getElementById('settings-menu');
  document.getElementById('btn-open-settings').addEventListener('click', () => {
    if (!menu.open && !window.landingController?.isTransitioning) menu.showModal();
  });
  document.getElementById('btn-close-settings').addEventListener('click', () => menu.close());
});
