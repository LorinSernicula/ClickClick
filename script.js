// vinyl modal for small screens
(() => {
    const grid = document.getElementById('vinyl-grid');
    if (!grid) return;

    // same condition as the CSS above
    const touchMode = window.matchMedia('(max-width: 600px), (hover: none)');

    const modal = document.createElement('div');
    modal.className = 'vinyl-modal';
    modal.setAttribute('aria-hidden', 'true');
    modal.innerHTML =
        '<div class="vinyl-modal__card" role="dialog" aria-modal="true">' +
            '<button type="button" class="vinyl-modal__close" aria-label="Close">×</button>' +
            '<img class="vinyl-modal__img" src="" alt="">' +
            '<div class="vinyl-modal__text"></div>' +
        '</div>';
    document.body.appendChild(modal);

    const card  = modal.querySelector('.vinyl-modal__card');
    const img   = modal.querySelector('.vinyl-modal__img');
    const text  = modal.querySelector('.vinyl-modal__text');

    function open(vinyl) {
        const cover = vinyl.querySelector('.vinyl-card img');
        const info  = vinyl.querySelector('.vinyl-info');
        if (!cover || !info) return;
        img.src = cover.src;
        img.alt = cover.alt;
        text.innerHTML = info.innerHTML;
        card.scrollTop = 0;
        modal.classList.add('is-open');
        modal.setAttribute('aria-hidden', 'false');
        document.body.classList.add('vinyl-lock');
    }
    function close() {
        modal.classList.remove('is-open');
        modal.setAttribute('aria-hidden', 'true');
        document.body.classList.remove('vinyl-lock');
    }

    grid.addEventListener('click', e => {
        if (!touchMode.matches) return;          // desktop keeps the hover effect
        const vinyl = e.target.closest('.vinyl');
        if (vinyl) open(vinyl);
    });
    modal.addEventListener('click', e => {
        if (e.target === modal || e.target.closest('.vinyl-modal__close')) close();
    });
    document.addEventListener('keydown', e => { if (e.key === 'Escape') close(); });
    touchMode.addEventListener('change', close);
})();

const searchResults = document.getElementById('searchResults');
const foodSearch = document.getElementById('foodSearch');

function filterMenu(value) {
  const term = value.trim().toLowerCase();
  const names = new Set(); // avoids repeated names in the list

  document.querySelectorAll('.menu-section').forEach(section => {
    let matches = 0;

    section.querySelectorAll('.food-card').forEach(card => {
      const name = card.querySelector('h3').textContent.trim();
      const found = name.toLowerCase().includes(term);
      card.style.display = found ? '' : 'none';
      if (found) {
        matches++;
        names.add(name);
      }
    });

    section.style.display = matches || !term ? '' : 'none';
  });

  return [...names];
}

function showList(names) {
  searchResults.innerHTML = '';
  searchResults.hidden = !foodSearch.value.trim();

  names.forEach(name => {
    const item = document.createElement('li');
    const button = document.createElement('button');
    button.type = 'button';
    button.textContent = name;
    button.addEventListener('click', () => {
      foodSearch.value = name;
      filterMenu(name);
      searchResults.hidden = true;
    });
    item.appendChild(button);
    searchResults.appendChild(item);
  });

  if (!names.length) searchResults.innerHTML = '<li>No results found</li>';
}

foodSearch.addEventListener('input', () => showList(filterMenu(foodSearch.value)));
foodSearch.form.addEventListener('submit', e => e.preventDefault());

/* ---------- Category sidebar (added) ----------
   Shows one category at a time. Reuses the existing #foodSearch box: while the user is
   searching, the category filter steps aside so results come from the whole menu. */
(() => {
  const menu = document.querySelector('.menu-page');
  const sidebar = document.querySelector('.menu-sidebar');
  if (!menu || !sidebar) return;

  const DEFAULT = 'best-sellers';
  const VEG = '.food-card[data-dietary="vegetarian"]';
  const links = [...sidebar.querySelectorAll('a[data-category]')];
  const sections = [...menu.querySelectorAll('.menu-section')];
  const valid = id => links.some(a => a.dataset.category === id);
  const searching = () => !!foodSearch.value.trim();
  let current = DEFAULT;

  function render() {
    const veg = current === 'vegetarian';
    const free = searching();            // search shows matches from every category

    sections.forEach(section => {
      const inView = veg
        ? section.id !== 'best-sellers' && section.querySelector(VEG)   // Best Sellers repeats items listed elsewhere
        : section.id === current;
      section.classList.toggle('is-category-hidden', !free && !inView);
      section.querySelectorAll('.food-card').forEach(card =>
        card.classList.toggle('is-category-hidden', !free && veg && !card.matches(VEG)));
    });

    links.forEach(a => {
      const on = a.dataset.category === current;
      a.classList.toggle('is-active', on);
      if (on) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current');
    });
  }

  function select(id, scroll) {
    current = valid(id) ? id : DEFAULT;
    render();
    menu.querySelectorAll('.menu-grid').forEach(grid => { grid.scrollLeft = 0; });

    const active = sidebar.querySelector('.is-active');       // keep the pill visible in the mobile row
    const list = sidebar.querySelector('.menu-sidebar__list');
    if (active && list.scrollWidth > list.clientWidth) {
      list.scrollTo({ left: active.offsetLeft - (list.clientWidth - active.offsetWidth) / 2, behavior: 'smooth' });
    }
    if (scroll) {
      const first = sections.find(s => !s.classList.contains('is-category-hidden'));
      if (first && first.getBoundingClientRect().top < 0) first.scrollIntoView({ behavior: 'smooth' });
    }
  }

  sidebar.addEventListener('click', e => {
    const link = e.target.closest('a[data-category]');
    if (!link) return;
    e.preventDefault();
    if (foodSearch.value) {              // picking a category ends the current search (existing handlers do the reset)
      foodSearch.value = '';
      foodSearch.dispatchEvent(new Event('input'));
    }
    select(link.dataset.category, true);
  });

  foodSearch.addEventListener('input', render);   // runs after the existing search listener

  // open on Best Sellers; honour links such as expanded-food-options.html#pastries
  select(location.hash.slice(1), false);
})();
