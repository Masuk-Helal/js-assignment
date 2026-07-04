const API_BASE = 'https://www.thecocktaildb.com/api/json/v1/1';

const dom = {
  searchForm: document.getElementById('search-form'),
  searchInput: document.getElementById('search-input'),
  drinksContainer: document.getElementById('drinks-container'),
  groupContainer: document.getElementById('group-container'),
  groupCount: document.getElementById('group-count'),
  searchStatus: document.getElementById('search-status'),
  detailsModal: document.getElementById('details-modal'),
  modalClose: document.getElementById('modal-close'),
  modalContent: document.getElementById('modal-content'),
};

const state = {
  currentDrinks: [],
  group: [],
};

const getGroupSubtotal = () => {
  return state.group.reduce((total, item) => total + Number(getPrice(item)), 0).toFixed(2);
};

const getGroupCount = () => state.group.length;

const createElement = (tag, options = {}) => {
  const element = document.createElement(tag);

  if (options.className) element.className = options.className;
  if (options.text) element.textContent = options.text;
  if (options.html) element.innerHTML = options.html;
  if (options.src) element.src = options.src;
  if (options.alt) element.alt = options.alt;
  if (options.disabled !== undefined) element.disabled = options.disabled;
  if (options.onClick) element.addEventListener('click', options.onClick);

  return element;
};

const getIngredientList = (drink) => {
  return Array.from({ length: 15 }, (_, index) => index + 1)
    .map((i) => {
      const ingredient = drink[`strIngredient${i}`];
      const measure = drink[`strMeasure${i}`];
      return ingredient ? `${measure ? measure.trim() + ' ' : ''}${ingredient.trim()}` : null;
    })
    .filter(Boolean);
};

const getPrice = (drink) => {
  const id = parseInt(drink.idDrink.slice(-3), 10) || 0;
  return ((id % 35) + 12.99).toFixed(2);
};

const updateSearchStatus = (message) => {
  dom.searchStatus.textContent = message;
};

const isInGroup = (drinkId) => state.group.some((item) => item.idDrink === drinkId);

const handleDrinkCardClick = (event) => {
  const button = event.target.closest('button[data-drink-id]');
  if (!button) return;

  const drinkId = button.getAttribute('data-drink-id');
  const drink = state.currentDrinks.find((item) => item.idDrink === drinkId);
  if (!drink) return;

  if (button.dataset.action === 'details') {
    openDetails(drink);
  }

  if (button.dataset.action === 'add') {
    addToGroup(drink);
  }
};

const handleGroupClick = (event) => {
  const button = event.target.closest('button[data-group-action]');
  if (!button) return;

  const drinkId = button.getAttribute('data-drink-id');
  const action = button.dataset.groupAction;

  if (action === 'remove') {
    removeFromGroup(drinkId);
  }

  if (action === 'decrease') {
    changeQuantity(drinkId, -1);
  }

  if (action === 'increase') {
    changeQuantity(drinkId, 1);
  }
};

const renderDrinks = () => {
  if (!state.currentDrinks.length) {
    dom.drinksContainer.innerHTML = '';
    updateSearchStatus('No drinks found.');
    return;
  }

  updateSearchStatus(`Showing ${state.currentDrinks.length} drink${state.currentDrinks.length === 1 ? '' : 's'}`);

  dom.drinksContainer.innerHTML = state.currentDrinks.map((drink) => {
    const isSelected = isInGroup(drink.idDrink);

    return `
      <div class="product-card">
        <div class="product-image">
          <img src="${drink.strDrinkThumb}" alt="${drink.strDrink}">
        </div>
        <div class="product-card-body">
          <h5 class="product-title">${drink.strDrink}</h5>
          <p class="product-meta">${drink.strCategory || 'Unknown'} • ${drink.strAlcoholic || 'N/A'}</p>
          <p class="product-desc">${(drink.strInstructions || 'No instructions available.').slice(0, 90)}${(drink.strInstructions || 'No instructions available.').length > 90 ? '...' : ''}</p>
          <div class="product-actions">
            <button type="button" class="button button-secondary" data-action="details" data-drink-id="${drink.idDrink}">Details</button>
            <button type="button" class="button button-primary" data-action="add" data-drink-id="${drink.idDrink}">${isSelected ? 'Selected' : 'Add to cart'}</button>
          </div>
        </div>
      </div>
    `;
  }).join('');
};

const renderGroup = () => {
  dom.groupContainer.innerHTML = '';
  dom.groupCount.textContent = `${state.group.length} / 7`;

  if (!state.group.length) {
    dom.groupContainer.innerHTML = `
      <p class="empty-state">No drinks added yet.</p>
    `;
    renderDrinks();
    return;
  }

  const summaryHeaderHtml = `
    <div class="cart-summary-header">
      <div>
        <h3 class="cart-title">Cart</h3>
        <p class="cart-subtitle">${getGroupCount()} item${getGroupCount() === 1 ? '' : 's'}</p>
      </div>
      <div class="cart-total">$${getGroupSubtotal()}</div>
    </div>
  `;

  const cartItemsHtml = state.group.map((drink) => {
    return `
      <div class="group-card">
        <div class="group-image">
          <img src="${drink.strDrinkThumb}" alt="${drink.strDrink}">
        </div>
        <div class="group-card-body">
          <h5 class="group-title">${drink.strDrink}</h5>
          <p class="group-meta">${drink.strCategory || 'Cocktail'}</p>
          <div class="group-footer-row">
            <div class="group-price">$${getPrice(drink)}</div>
          </div>
        </div>
      </div>
    `;
  }).join('');

  dom.groupContainer.innerHTML = summaryHeaderHtml + cartItemsHtml + `
    <button class="checkout-button" type="button">CHECKOUT</button>
  `;

  renderDrinks();
};

const addToGroup = (drink) => {
  if (isInGroup(drink.idDrink)) {
    renderGroup();
    return;
  }

  if (state.group.length >= 7) {
    alert('You cannot add more than 7 drinks to the group.');
    return;
  }

  state.group.push({ ...drink });
  renderGroup();
};

const changeQuantity = (drinkId, delta) => {
  state.group = state.group.map((item) => {
    if (item.idDrink !== drinkId) return item;
    return { ...item, quantity: Math.max(1, item.quantity + delta) };
  });
  renderGroup();
};

const removeFromGroup = (drinkId) => {
  state.group = state.group.filter((item) => item.idDrink !== drinkId);
  renderGroup();
};

const openDetails = (drink) => {
  const ingredients = getIngredientList(drink);

  dom.modalContent.innerHTML = `
    <div class="modal-image-wrap">
      <img class="modal-image" src="${drink.strDrinkThumb}" alt="${drink.strDrink}" />
    </div>
    <div class="details-header">
      <h4>${drink.strDrink}</h4>
      <p><strong>Category:</strong> ${drink.strCategory || 'Unknown'}</p>
      <p><strong>Alcoholic:</strong> ${drink.strAlcoholic || 'N/A'}</p>
      <p><strong>Glass:</strong> ${drink.strGlass || 'N/A'}</p>
      <p><strong>Instructions:</strong> ${drink.strInstructions || 'No instructions available.'}</p>
      <p><strong>Ingredients:</strong></p>
      <ul>${ingredients.map((item) => `<li>${item}</li>`).join('')}</ul>
    </div>
  `;

  dom.detailsModal.classList.remove('hidden');
};

const closeModal = () => dom.detailsModal.classList.add('hidden');

const fetchDrinks = async (query = 'a') => {
  updateSearchStatus('Loading…');

  try {
    const response = await fetch(`${API_BASE}/search.php?s=${encodeURIComponent(query)}`);
    const data = await response.json();
    state.currentDrinks = data.drinks || [];
    renderDrinks();
  } catch (error) {
    updateSearchStatus('Failed to load drinks. Please try again.');
    console.error(error);
  }
};

const handleSearch = (event) => {
  event.preventDefault();
  const query = dom.searchInput.value.trim();
  if (!query) return;
  fetchDrinks(query);
};

const init = () => {
  dom.searchForm.addEventListener('submit', handleSearch);
  dom.drinksContainer.addEventListener('click', handleDrinkCardClick);
  dom.groupContainer.addEventListener('click', handleGroupClick);
  dom.modalClose.addEventListener('click', closeModal);
  dom.detailsModal.addEventListener('click', (event) => {
    if (event.target === dom.detailsModal) closeModal();
  });
  fetchDrinks();
};

init();
