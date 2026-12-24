// Телефон і комп'ютер мають окремі сценарії, а 3D-сцена, документ і пошук у них спільні
const mob = document.documentElement.classList.contains('mob')
window.MOB.addEventListener('change', () => location.reload())
if (mob) import('./mobile.js'); else import('./main.js')
