import base from './playwright.config'
const gpu = { args: ['--use-gl=angle', '--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] }
export default { ...base, workers: 1, webServer: undefined, projects: [{ name: 'online', testMatch: /site-shots|cyber/, use: { baseURL: 'http://localhost:5273', launchOptions: gpu } }] }
