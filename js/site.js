/* High Hedge Check: the menu on small screens. Without JavaScript, the links simply show. */
(function () {
  'use strict';
  document.documentElement.classList.add('js');
  document.addEventListener('DOMContentLoaded', function () {
    var menu = document.getElementById('menu');
    document.querySelector('.menu-button').addEventListener('click', function () { menu.showModal(); });
    menu.addEventListener('click', function (event) {
      // The close button, a link, or the dark area outside the menu
      if (event.target === menu || event.target.closest('.x, a')) menu.close();
    });
    // A menu left open while the window grows would cover the wide layout
    window.matchMedia('(min-width: 48rem)').addEventListener('change', function () { menu.close(); });
  });
})();
