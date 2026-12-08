/* Set this to the deployed HTTPS API URL before building the Android app. */
(() => {
  const deployedApi = `${location.origin}/samar-clean-server-production.up.railway.app`;
  window.SAMAR_API_BASE = deployedApi.replace(/\/$/, '');
})();
