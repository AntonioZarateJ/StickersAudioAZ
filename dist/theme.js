// Apply the saved appearance before the page paints. It does not affect exported media.
try {
  const saved = localStorage.getItem('sonito-theme');
  document.documentElement.dataset.theme = saved === 'dark' || saved === 'light' ? saved : 'light';
} catch {
  document.documentElement.dataset.theme = 'light';
}
