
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