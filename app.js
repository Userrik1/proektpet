const STORAGE_USERS = 'petcare_users_v2';
const STORAGE_SESSION = 'petcare_current_user_v2';

let users = JSON.parse(localStorage.getItem(STORAGE_USERS)) || [];
let currentUserId = localStorage.getItem(STORAGE_SESSION);

if (!users.length) {
  const demoId = String(Date.now());
  users.push({
    id: demoId,
    name: 'Никита',
    email: 'nikita@mail.ru',
    phone: '+7 900 000-00-00',
    password: '1234',
    pets: [
      {
        id: Date.now(),
        name: 'Барни',
        species: 'Собака',
        breed: 'Корги',
        birthDate: '2022-04-12',
        gender: 'Мальчик',
        photo: '',
        notes: 'Любит прогулки, активный, нужна регулярная вакцинация.',
        events: [
          { id: 1, date: '2026-06-12', type: 'Прививка', title: 'Плановая вакцинация', comment: 'Не забыть взять паспорт питомца.' },
          { id: 2, date: '2026-06-20', type: 'Осмотр', title: 'Ветеринарный осмотр', comment: 'Проверка общего состояния.' }
        ]
      }
    ]
  });
  currentUserId = demoId;
  localStorage.setItem(STORAGE_SESSION, currentUserId);
  saveUsers();
}

const pages = document.querySelectorAll('.page');
const navButtons = document.querySelectorAll('.nav-btn');
const quickButtons = document.querySelectorAll('[data-open]');
const navLinks = document.getElementById('navLinks');
const burger = document.getElementById('burger');
const loginForm = document.getElementById('loginForm');
const registerForm = document.getElementById('registerForm');
const petForm = document.getElementById('petForm');
const petsGrid = document.getElementById('petsGrid');
const searchInput = document.getElementById('searchInput');
const eventForm = document.getElementById('eventForm');
const eventPetSelect = document.getElementById('eventPetSelect');
const eventsList = document.getElementById('eventsList');
const recordsList = document.getElementById('recordsList');
const ownerName = document.getElementById('ownerName');
const ownerPhone = document.getElementById('ownerPhone');
const ownerEmail = document.getElementById('ownerEmail');
const saveOwner = document.getElementById('saveOwner');
const logoutBtn = document.getElementById('logoutBtn');
const loginNotice = document.getElementById('loginNotice');
const heroUserStatus = document.getElementById('heroUserStatus');

function saveUsers() {
  localStorage.setItem(STORAGE_USERS, JSON.stringify(users));
}

function getCurrentUser() {
  return users.find(user => user.id === currentUserId) || null;
}

function openPage(pageId) {
  pages.forEach(page => page.classList.toggle('active', page.id === pageId));
  navButtons.forEach(btn => btn.classList.toggle('active', btn.dataset.page === pageId));
  navLinks.classList.remove('open');
}

navButtons.forEach(btn => btn.addEventListener('click', () => openPage(btn.dataset.page)));
quickButtons.forEach(btn => btn.addEventListener('click', () => openPage(btn.dataset.open)));
burger.addEventListener('click', () => navLinks.classList.toggle('open'));

registerForm.addEventListener('submit', event => {
  event.preventDefault();
  const data = Object.fromEntries(new FormData(registerForm));
  const isExists = users.some(user => user.name.toLowerCase() === data.name.toLowerCase());

  if (isExists) {
    alert('Пользователь с таким именем уже существует');
    return;
  }

  const newUser = {
    id: String(Date.now()),
    name: data.name,
    email: data.email,
    phone: data.phone,
    password: data.password,
    pets: []
  };

  users.push(newUser);
  currentUserId = newUser.id;
  localStorage.setItem(STORAGE_SESSION, currentUserId);
  saveUsers();
  registerForm.reset();
  updateInterface();
  openPage('profile');
  alert('Профиль создан. Теперь питомцы будут привязаны к этому владельцу.');
});

loginForm.addEventListener('submit', event => {
  event.preventDefault();
  const data = Object.fromEntries(new FormData(loginForm));
  const user = users.find(item =>
    item.name.toLowerCase() === data.login.toLowerCase() && item.password === data.password
  );

  if (!user) {
    alert('Неверное имя пользователя или пароль');
    return;
  }

  currentUserId = user.id;
  localStorage.setItem(STORAGE_SESSION, currentUserId);
  loginForm.reset();
  updateInterface();
  openPage('profile');
});

logoutBtn.addEventListener('click', () => {
  currentUserId = null;
  localStorage.removeItem(STORAGE_SESSION);
  updateInterface();
  openPage('auth');
});

saveOwner.addEventListener('click', () => {
  const user = getCurrentUser();
  if (!user) return alert('Сначала войдите в профиль');

  user.name = ownerName.value.trim() || user.name;
  user.phone = ownerPhone.value.trim();
  user.email = ownerEmail.value.trim();
  saveUsers();
  updateInterface();
  alert('Профиль владельца сохранен');
});

petForm.addEventListener('submit', async event => {
  event.preventDefault();
  const user = getCurrentUser();
  if (!user) return alert('Сначала войдите в профиль');

  const formData = new FormData(petForm);
  const photoFile = formData.get('photoFile');
  const photo = photoFile && photoFile.size ? await fileToBase64(photoFile) : '';

  user.pets.push({
    id: Date.now(),
    name: formData.get('name'),
    species: formData.get('species'),
    breed: formData.get('breed'),
    birthDate: formData.get('birthDate'),
    gender: formData.get('gender'),
    photo,
    notes: formData.get('notes'),
    events: []
  });

  saveUsers();
  petForm.reset();
  renderPets();
});

searchInput.addEventListener('input', renderPets);
eventPetSelect.addEventListener('change', renderEvents);

eventForm.addEventListener('submit', event => {
  event.preventDefault();
  const user = getCurrentUser();
  if (!user) return alert('Сначала войдите в профиль');

  const selectedId = Number(eventPetSelect.value);
  const pet = user.pets.find(item => item.id === selectedId);
  if (!pet) return alert('Сначала добавьте питомца');

  const data = Object.fromEntries(new FormData(eventForm));
  pet.events.push({ id: Date.now(), ...data });
  saveUsers();
  eventForm.reset();
  renderPets();
});

function updateInterface() {
  const user = getCurrentUser();
  document.body.classList.toggle('locked', !user);

  ownerName.value = user?.name || '';
  ownerPhone.value = user?.phone || '';
  ownerEmail.value = user?.email || '';
  loginNotice.style.display = user ? 'none' : 'block';
  heroUserStatus.textContent = user ? user.name : 'Гость';

  renderPets();
}

function renderPets() {
  const user = getCurrentUser();

  if (!user) {
    petsGrid.innerHTML = '<p>Войдите в профиль, чтобы увидеть своих питомцев.</p>';
    eventPetSelect.innerHTML = '<option>Нет профиля</option>';
    eventsList.innerHTML = '<p>События доступны после входа.</p>';
    recordsList.innerHTML = '<p>Записи доступны после входа.</p>';
    return;
  }

  const query = searchInput.value.toLowerCase().trim();
  const filtered = user.pets.filter(pet =>
    [pet.name, pet.species, pet.breed, pet.notes].join(' ').toLowerCase().includes(query)
  );

  petsGrid.innerHTML = filtered.map(pet => `
    <article class="pet-card">
      <div class="avatar">${renderPhoto(pet.photo)}</div>
      <h3>${escapeHTML(pet.name)}</h3>
      <p class="pet-meta">${escapeHTML(pet.species || 'Вид не указан')} · ${escapeHTML(pet.breed || 'Порода не указана')}</p>
      <p><b>Особенности:</b> ${escapeHTML(pet.notes || 'не указаны')}</p>
      <button class="delete-btn" onclick="deletePet(${pet.id})">Удалить</button>
    </article>
  `).join('') || '<p>Питомцы не найдены.</p>';

  renderPetSelect();
  renderEvents();
  renderRecords();
}

function renderPhoto(value) {
  if (!value) return '🐾';
  return `<img src="${value}" alt="Фото питомца">`;
}

function renderPetSelect() {
  const user = getCurrentUser();
  if (!user || !user.pets.length) {
    eventPetSelect.innerHTML = '<option>Сначала добавьте питомца</option>';
    return;
  }
  eventPetSelect.innerHTML = user.pets.map(pet => `<option value="${pet.id}">${escapeHTML(pet.name)}</option>`).join('');
}

function renderEvents() {
  const user = getCurrentUser();
  if (!user || !user.pets.length) {
    eventsList.innerHTML = '<p>Сначала добавьте питомца.</p>';
    return;
  }

  const selectedId = Number(eventPetSelect.value || user.pets[0]?.id);
  const pet = user.pets.find(item => item.id === selectedId) || user.pets[0];

  eventsList.innerHTML = pet.events
    .sort((a, b) => new Date(a.date) - new Date(b.date))
    .map(ev => `
      <article class="event-card">
        <b>${formatDate(ev.date)}</b>
        <div><strong>${escapeHTML(ev.type)}: ${escapeHTML(ev.title)}</strong><br><span>${escapeHTML(ev.comment || 'Без комментария')}</span></div>
        <button class="delete-btn" onclick="deleteEvent(${pet.id}, ${ev.id})">Удалить</button>
      </article>
    `).join('') || '<p>Для выбранного питомца пока нет событий.</p>';
}

function renderRecords() {
  const user = getCurrentUser();
  if (!user) return;

  const records = user.pets.flatMap(pet => pet.events.map(ev => ({ ...ev, petName: pet.name })));
  recordsList.innerHTML = records
    .sort((a, b) => new Date(a.date) - new Date(b.date))
    .map(item => `
      <article class="record-card">
        <b>${formatDate(item.date)} — ${escapeHTML(item.petName)}</b>
        <p>${escapeHTML(item.type)}: ${escapeHTML(item.title)}</p>
        <small>${escapeHTML(item.comment || 'Комментарий отсутствует')}</small>
      </article>
    `).join('') || '<p>Записей пока нет.</p>';
}

function deletePet(id) {
  const user = getCurrentUser();
  if (!user) return;
  user.pets = user.pets.filter(pet => pet.id !== id);
  saveUsers();
  renderPets();
}

function deleteEvent(petId, eventId) {
  const user = getCurrentUser();
  if (!user) return;
  const pet = user.pets.find(item => item.id === petId);
  pet.events = pet.events.filter(ev => ev.id !== eventId);
  saveUsers();
  renderPets();
}

function fileToBase64(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

function formatDate(date) {
  return new Date(date).toLocaleDateString('ru-RU');
}

function escapeHTML(value) {
  return String(value).replace(/[&<>'"]/g, char => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', "'": '&#039;', '"': '&quot;'
  }[char]));
}

updateInterface();
