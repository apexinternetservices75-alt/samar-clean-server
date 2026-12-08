/* Set this to the deployed HTTPS API URL before building the Android app. */
(() => {
  const deployedApi = 'https://samar-clean-server-production.up.railway.app/api';
  window.SAMAR_API_BASE = deployedApi.replace(/\/$/, '');
})();
