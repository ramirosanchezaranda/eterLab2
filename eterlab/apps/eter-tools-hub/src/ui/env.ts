// Lógica para mostrar el entorno (static/live server)
export function setEnvLabel() {
  const env = document.getElementById('env');
  if (!env) return;
  env.textContent = location.protocol.startsWith('http') ? 'live server' : 'static';
}
