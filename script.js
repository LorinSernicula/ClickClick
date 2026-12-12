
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
    document.addEventListener('keydown', e => {
        if (e.key === 'Escape') clear();
    });
    tapMode.addEventListener('change', clear);
})();

// Menu search
(() => {
    const searchResults = document.getElementById('searchResults');
    const foodSearch = document.getElementById('foodSearch');
    if (!searchResults || !foodSearch) return;

    function filterMenu(value) {
        const term = value.trim().toLowerCase();
        const names = new Set();

        document.querySelectorAll('.menu-section').forEach(section => {
            let matches = 0;
            section.querySelectorAll('.food-card').forEach(card => {
                const heading = card.querySelector('h3');
                if (!heading) return;
                const name = heading.textContent.trim();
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
    if (foodSearch.form) {
        foodSearch.form.addEventListener('submit', e => e.preventDefault());
    }

    // Category sidebar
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
            const free = searching();

            sections.forEach(section => {
                const inView = veg
                    ? section.id !== 'best-sellers' && section.querySelector(VEG)
                    : section.id === current;
                section.classList.toggle('is-category-hidden', !free && !inView);
                section.querySelectorAll('.food-card').forEach(card =>
                    card.classList.toggle('is-category-hidden', !free && veg && !card.matches(VEG)));
            });

            links.forEach(a => {
                const on = a.dataset.category === current;
                a.classList.toggle('is-active', on);
                if (on) a.setAttribute('aria-current', 'true');
                else a.removeAttribute('aria-current');
            });
        }

        function select(id, scroll) {
            current = valid(id) ? id : DEFAULT;
            render();
            menu.querySelectorAll('.menu-grid').forEach(grid => {
                grid.scrollLeft = 0;
            });

            const active = sidebar.querySelector('.is-active');
            const list = sidebar.querySelector('.menu-sidebar__list');
            if (active && list && list.scrollWidth > list.clientWidth) {
                list.scrollTo({
                    left: active.offsetLeft - (list.clientWidth - active.offsetWidth) / 2,
                    behavior: 'smooth'
                });
            }
            if (scroll) {
                const first = sections.find(s => !s.classList.contains('is-category-hidden'));
                if (first && first.getBoundingClientRect().top < 0) {
                    first.scrollIntoView({ behavior: 'smooth' });
                }
            }
        }

        sidebar.addEventListener('click', e => {
            const link = e.target.closest('a[data-category]');
            if (!link) return;
            e.preventDefault();
            if (foodSearch.value) {
                foodSearch.value = '';
                foodSearch.dispatchEvent(new Event('input'));
            }
            select(link.dataset.category, true);
        });

        foodSearch.addEventListener('input', render);
        select(location.hash.slice(1), false);
    })();
})();

// Product customization and basket popups
(() => {
    const productPopup = document.getElementById('ccProductPopup');
    const basketPopup = document.getElementById('ccBasketPopup');
    if (!productPopup || !basketPopup) return;

    const $ = id => document.getElementById(id);
    let selected = null;
    let quantity = 1;
    let cart = [];

    try {
        cart = JSON.parse(localStorage.getItem('clickclick-cart') || '[]');
        if (!Array.isArray(cart)) cart = [];
    } catch (_) {
        cart = [];
    }

    const ingredientText = {
        'Matcha Latte': 'Ingredients:<br>hot water, matcha powder, milk, sweetener'
    };

    function showPopup(popup) {
        popup.classList.add('cc-popup--open');
        popup.setAttribute('aria-hidden', 'false');
        document.body.classList.add('cc-popup-lock');
    }

    function hidePopup(popup) {
        popup.classList.remove('cc-popup--open');
        popup.setAttribute('aria-hidden', 'true');
        if (!document.querySelector('.cc-popup--open')) {
            document.body.classList.remove('cc-popup-lock');
        }
    }

    function saveCart() {
        try {
            localStorage.setItem('clickclick-cart', JSON.stringify(cart));
        } catch (_) {}
        const count = cart.reduce((sum, item) => sum + Number(item.quantity || 0), 0);
        const countElement = $('ccBasketCount');
        if (countElement) countElement.textContent = count;
    }

    function peso(value) {
        return '₱' + Number(value || 0).toLocaleString('en-PH', { maximumFractionDigits: 2 });
    }

    // Clicking a product's + opens the popup with that product's details.
    document.addEventListener('click', event => {
        const addButton = event.target.closest('.food-card .add-btn');
        if (!addButton) return;

        const card = addButton.closest('.food-card');
        const name = card?.querySelector('.food-info h3')?.textContent.trim();
        const priceText = card?.querySelector('.food-info .price')?.textContent.trim();
        const image = card?.querySelector('.food-img img');

        if (!name || !priceText || !image) {
            console.warn('Product popup: menu card needs a title, price, and image.', card);
            return;
        }

        selected = {
            name,
            price: Number(priceText.replace(/[^\d.]/g, '')) || 0,
            priceText,
            image: image.getAttribute('src'),
            alt: image.alt || name
        };

        quantity = 1;
        $('ccPopupName').textContent = name;
        $('ccPopupPrice').textContent = priceText;
        $('ccPopupImage').src = selected.image;
        $('ccPopupImage').alt = selected.alt;
        $('ccPopupIngredients').innerHTML = ingredientText[name] || '';
        $('ccPopupBadge').hidden = !card.querySelector('.badge');
        $('ccPopupNote').value = '';
        $('ccQtyValue').textContent = quantity;
        showPopup(productPopup);
    });

    $('ccQtyMinus')?.addEventListener('click', () => {
        quantity = Math.max(1, quantity - 1);
        $('ccQtyValue').textContent = quantity;
    });

    $('ccQtyPlus')?.addEventListener('click', () => {
        quantity = Math.min(99, quantity + 1);
        $('ccQtyValue').textContent = quantity;
    });

    $('ccAddToBasket')?.addEventListener('click', () => {
        if (!selected) return;
        const note = $('ccPopupNote').value.trim();
        const existing = cart.find(item => item.name === selected.name && item.note === note);
        if (existing) existing.quantity += quantity;
        else cart.push({ ...selected, quantity, note });

        saveCart();
        hidePopup(productPopup);
        renderBasket();
        showPopup(basketPopup);
    });

    function renderBasketProductPhotos() {
        const layer = $('ccBasketProductPhotos');
        const more = $('ccBasketMore');
        if (!layer || !more) return;

        layer.replaceChildren();
        const visibleProducts = cart.slice(0, 4);

        visibleProducts.forEach((item, index) => {
            const photo = document.createElement('img');
            photo.className = 'cc-basket-display__product cc-basket-display__product--' + (index + 1);
            photo.src = item.image;
            photo.alt = item.name;
            photo.title = item.name + ' × ' + item.quantity;
            layer.appendChild(photo);
        });

        const remaining = Math.max(0, cart.length - visibleProducts.length);
        more.hidden = remaining === 0;
        more.textContent = remaining ? '+' + remaining : '';
    }

    function renderBasket() {
        renderBasketProductPhotos();
        const container = $('ccBasketItems');
        if (!container) return;
        container.replaceChildren();

        if (!cart.length) {
            const empty = document.createElement('p');
            empty.className = 'cc-basket-empty';
            empty.textContent = 'Your basket is empty. Add something delicious!';
            container.appendChild(empty);
        }

        cart.forEach((item, index) => {
            const row = document.createElement('article');
            row.className = 'cc-basket-item';

            const thumb = document.createElement('img');
            thumb.className = 'cc-basket-item__image';
            thumb.src = item.image;
            thumb.alt = item.alt || item.name;

            const details = document.createElement('div');
            details.className = 'cc-basket-item__details';

            const title = document.createElement('strong');
            title.textContent = item.name;

            const note = document.createElement('p');
            note.className = 'cc-basket-item__note';
            note.textContent = item.note ? 'Note: ' + item.note : '';

            const unitPrice = document.createElement('span');
            unitPrice.className = 'cc-basket-item__price';
            unitPrice.textContent = peso(item.price);
            details.append(title, note, unitPrice);

            const controls = document.createElement('div');
            controls.className = 'cc-basket-item__controls';

            const minus = document.createElement('button');
            minus.type = 'button';
            minus.textContent = '−';
            minus.setAttribute('aria-label', 'Remove one ' + item.name);

            const amount = document.createElement('span');
            amount.textContent = item.quantity;

            const plus = document.createElement('button');
            plus.type = 'button';
            plus.textContent = '+';
            plus.setAttribute('aria-label', 'Add one ' + item.name);

            const remove = document.createElement('button');
            remove.type = 'button';
            remove.className = 'cc-basket-item__remove';
            remove.textContent = 'Remove';

            minus.addEventListener('click', () => {
                item.quantity -= 1;
                if (item.quantity <= 0) cart.splice(index, 1);
                saveCart();
                renderBasket();
            });

            plus.addEventListener('click', () => {
                item.quantity += 1;
                saveCart();
                renderBasket();
            });

            remove.addEventListener('click', () => {
                cart.splice(index, 1);
                saveCart();
                renderBasket();
            });

            controls.append(minus, amount, plus, remove);
            row.append(thumb, details, controls);
            container.appendChild(row);
        });

        const total = cart.reduce((sum, item) => sum + item.price * item.quantity, 0);
        const totalElement = $('ccBasketTotal');
        if (totalElement) totalElement.textContent = peso(total);
        saveCart();
    }

    $('ccOpenBasket')?.addEventListener('click', () => {
        renderBasket();
        showPopup(basketPopup);
    });

    $('ccBasketContinue')?.addEventListener('click', () => hidePopup(basketPopup));

    productPopup.querySelectorAll('[data-cc-close]').forEach(el =>
        el.addEventListener('click', () => hidePopup(productPopup))
    );

    basketPopup.querySelectorAll('[data-cc-basket-close]').forEach(el =>
        el.addEventListener('click', () => hidePopup(basketPopup))
    );

    document.addEventListener('keydown', event => {
        if (event.key === 'Escape') {
            hidePopup(productPopup);
            hidePopup(basketPopup);
        }
    });

    saveCart();
})();

// Contact form
(() => {
    const contactForm = document.getElementById('contact-form');
    if (!contactForm) return;

    contactForm.addEventListener('submit', event => {
        event.preventDefault();

        const name = document.getElementById('name')?.value.trim() || 'Not provided';
        const notes = document.getElementById('notes')?.value.trim() || '';
        const suggestions = document.getElementById('suggestions')?.value.trim() || 'None';

        const subject = 'Click Click Café - Website Message';
        const body = 'Name: ' + name +
            '\n\nNotes:\n' + notes +
            '\n\nSuggestions:\n' + suggestions;

        window.location.href =
            'mailto:click.clickcafe.photoboothcafe@gmail.com?subject=' +
            encodeURIComponent(subject) +
            '&body=' + encodeURIComponent(body);
    });
})();
