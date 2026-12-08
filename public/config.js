/* Set this to the deployed HTTPS API URL before building the Android app. */
(() => {
  const deployedApi = `${location.origin}/api`;
  window.SAMAR_API_BASE = deployedApi.replace(/\/$/, '');
})();
