// Телефон і комп'ютер мають окремі сторінки, а документ, пошук, тарифи й 3D-моделі у них спільні
const mob = document.documentElement.classList.contains('mob')
// На сенсорному екрані поворот не перезавантажує мобільну сторінку: результат і вибір лишаються на місці
window.MOB.addEventListener('change', () => { if (!(mob && matchMedia('(pointer:coarse)').matches)) location.reload() })
if (mob) import('./mobile.js'); else import('./main.js')
