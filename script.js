// vinyl modal for small screens
(() => {
    const grid = document.getElementById('vinyl-grid');
    if (!grid) return;

    const tapMode = window.matchMedia('(max-width: 600px), (hover: none)');
    const vinyls = Array.from(grid.querySelectorAll('.vinyl'));
    const clear = () => vinyls.forEach(v => v.classList.remove('is-active'));

    document.addEventListener('click', e => {
        if (!tapMode.matches) return;
        const vinyl = e.target.closest('#vinyl-grid .vinyl');
        const wasActive = vinyl && vinyl.classList.contains('is-active');
        clear();
        if (vinyl && !wasActive) vinyl.classList.add('is-active');
    });
    document.addEventListener('keydown', e => { if (e.key === 'Escape') clear(); });
    tapMode.addEventListener('change', clear);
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

// Get the contact form from the HTML.
document.getElementById("contact-form").addEventListener("submit", function (event) {

    // Prevent the form from submitting normally.
    event.preventDefault();

    // Get the user's input and remove extra spaces.
    // Use default values if the optional fields are empty.
    const name = document.getElementById("name").value.trim() || "Not provided";
    const notes = document.getElementById("notes").value.trim();
    const suggestions = document.getElementById("suggestions").value.trim() || "None";

    // Set the email's subject.
    const subject = "Click Click Café - Website Message";

    // Combine the form inputs into one formatted email message.
    const body = "Name: " + name +
        "\n\nNotes:\n" + notes +
        "\n\nSuggestions:\n" + suggestions;

    // Open the user's email application with the recipient,
    // subject, and message already filled in.
    window.location.href =
        "mailto:click.clickcafe.photoboothcafe@gmail.com?subject=" +
        encodeURIComponent(subject) +
        "&body=" + encodeURIComponent(body);
});
