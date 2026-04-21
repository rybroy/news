import { fetchNews } from './api.js';  

// Состояние приложения
const state = {
  category: 'all',
  search: '',
  page: 1,
  limit: 6,
  articles: [],
  isLoading: false,
  hasMore: true
};


// DOM элементы
const elements = {
  newsGrid: document.getElementById('news'),
  loading: document.getElementById('loading'),
  error: document.getElementById('error'),
  retryBtn: document.getElementById('retry-btn'),
  loadMore: document.getElementById('load-more'),
  pagination: document.getElementById('pagination'),
  searchInput: document.getElementById('search-input'),
  searchBtn: document.getElementById('search-btn'),
  categoryBtns: document.querySelectorAll('.category-btn'),
  navLinks: document.querySelectorAll('.nav-link'),
  themeToggle: document.getElementById('theme-toggle')
};

// Конфигурация для форматрирования дат
const DATE_CONFIG = {
  LOCALE: 'ru-RU',
  THRESHOLDS: {
    MINUTE: 1,
    HOUR: 60,
    DAY: 24,
    WEEK: 7
  },
  MINUTE_MS: 60000,
  OPTIONS: {
    day: 'numeric',
    month: 'short',
    year: 'numeric'
  }
};


// Утилиты
function escapeHtml(text) {
  if (!text) return '';
  const div = document.createElement('div');
  div.textContent = text;
  return div.innerHTML;
}


function isValidDate(date) {
  return date instanceof Date && !isNaN(date.getTime());
}
function formatDate(dateString) {
  if (!dateString) return '';
  const date = new Date(dateString);
  
  if (!isValidDate(date)) {
    console.warn('[formatDate] Invalid date:', dateString);
    return '';
  }
  const diffMs = Date.now() - date.getTime();
  
  if (diffMs < 0) return 'Только что';
  const diffMins = Math.floor(diffMs / DATE_CONFIG.MINUTE_MS);
  
  if (diffMins < DATE_CONFIG.THRESHOLDS.MINUTE) {
    return 'Только что';
	} 

	if (diffMins < DATE_CONFIG.THRESHOLDS.HOUR) {
    return `${diffMins} мин. назад`;
  }
  const diffHours = Math.floor(diffMins / DATE_CONFIG.THRESHOLDS.HOUR);
  
  if (diffHours < DATE_CONFIG.THRESHOLDS.DAY) {
    return `${diffHours} ч. назад`;
  }
  const diffDays = Math.floor(diffHours / DATE_CONFIG.THRESHOLDS.DAY);
  
  if (diffDays < DATE_CONFIG.THRESHOLDS.WEEK) {
    return `${diffDays} дн. назад`;
  }
  
  return date.toLocaleDateString(DATE_CONFIG.LOCALE, DATE_CONFIG.OPTIONS);
}

function debounce(func, wait) {
  let timeout;
  return function executedFunction(...args) {
    const later = () => {
      clearTimeout(timeout);
      func(...args);
    };
    clearTimeout(timeout);
    timeout = setTimeout(later, wait);
  };
}


// Компоненты
function createNewsCard(article) {
  const card = document.createElement('article');
  card.className = 'news-card';
  card.setAttribute('data-id', article.id);
  
  const image = article.image?.trim() || 'assets/images/placeholder.jpg';
  const description = article.description || 'Нет описания';
  

card.innerHTML = `
  <img src="${image}" alt="${escapeHtml(article.title)}" loading="lazy" class="card-image">
  <div class="card-content">
    <span class="card-source">${escapeHtml(article.source)}</span>
    <h3 class="card-title">${escapeHtml(article.title)}</h3>
    <p class="card-description">${escapeHtml(description)}</p>
    <div class="card-meta">
      <time datetime="${article.publishedAt}">${formatDate(article.publishedAt)}</time>
      <a href="${article.url}" target="_blank" rel="noopener noreferrer">Читать →</a>
    </div>
  </div>
`;
  
  return card;
}

function renderNews(articles, append = false) {
  const container = elements.newsGrid;
  if (!append) {
    container.innerHTML = '';
  }
  
  if (!articles?.length) {
    container.innerHTML = '<p class="no-results">Новости не найдены</p>';
    return;
  }
  
  articles.forEach(article => {
    const card = createNewsCard(article);
    container.appendChild(card);
  });
}


// Управление состояниями UI
function showLoading() {
  elements.loading.hidden = false;
  elements.error.hidden = true;
  elements.newsGrid.hidden = true;
}

function showError(message) {
  elements.loading.hidden = true;
  elements.error.hidden = false;
  elements.newsGrid.hidden = true;
  
  const errorText = elements.error.querySelector('p');
  if (errorText) {
    errorText.textContent = message || 'Не удалось загрузить новости';
  }
}

function showContent() {
  elements.loading.hidden = true;
  elements.error.hidden = true;
  elements.newsGrid.hidden = false;
}

function updatePagination(hasMore) {
  state.hasMore = hasMore;
  
  const shouldShow = hasMore && state.articles.length > 0 && !state.isLoading;
  
  if (elements.loadMore) {
    elements.loadMore.hidden = !shouldShow;  
    elements.loadMore.disabled = !hasMore || state.isLoading;
  }
  
  if (elements.pagination) {
    elements.pagination.hidden = !shouldShow;
  }
}

// Загрузка данных
async function loadNews(append = false) {
  if (state.isLoading) return;
  
  state.isLoading = true;
  
  if (!append) {
    showLoading();
  }
  
  try {
    const nextPage = append ? state.page : 1;
    
    const response = await fetchNews({
      category: state.category,
      search: state.search,
      page: nextPage,
      limit: state.limit
    });
    
    if (!append) {
      state.articles = [];
    }
    
    state.articles = [...state.articles, ...response.articles];
    state.page = nextPage + 1;
    
    renderNews(response.articles, append);
    updatePagination(response.hasMore);
    showContent();
    
  } catch (error) {
    console.error('Ошибка загрузки:', error);
    showError(error.message);
    
  } finally {
    state.isLoading = false;
    updatePagination(state.hasMore);
  }
}
    


// События
function initEventListeners() {
  elements.retryBtn?.addEventListener('click', () => {
    state.page = 1;
    loadNews(false);
  });
  
  elements.loadMore?.addEventListener('click', () => {
    loadNews(true);
  });
  
  elements.categoryBtns.forEach(btn => {
    btn.addEventListener('click', (e) => {
      e.preventDefault();
      elements.categoryBtns.forEach(b => b.classList.remove('active'));
      e.currentTarget.classList.add('active');
      
      state.category = e.currentTarget.dataset.category;
      state.search = '';
      if (elements.searchInput) elements.searchInput.value = '';
      state.page = 1;
      loadNews(false);
    });
  });
  
  elements.navLinks.forEach(link => {
    link.addEventListener('click', (e) => {
    const category = e.currentTarget.dataset.category;
        if (!category) {
      return;  
    }
      elements.navLinks.forEach(l => l.classList.remove('active'));
      e.currentTarget.classList.add('active');
      
      state.category = e.currentTarget.dataset.category;
      state.search = '';
      if (elements.searchInput) elements.searchInput.value = '';
      state.page = 1;
      loadNews(false);
    });
  });
  
  const handleSearch = debounce(() => {
    state.search = elements.searchInput?.value || '';
    state.page = 1;
    loadNews(false);
  }, 300);
  
  elements.searchBtn?.addEventListener('click', handleSearch);
	elements.searchInput?.addEventListener('keypress', (e) => {
  if (e.key === 'Enter') {
    state.search = elements.searchInput?.value || '';
    state.page = 1;
    loadNews(false);
  }
});
}


// Тема
function getSavedTheme() {
  return localStorage.getItem('theme') || 'light';
}

function applyTheme(theme) {
  const html = document.documentElement;
  if (theme === 'dark') {
    html.setAttribute('data-theme', 'dark');
    if (elements.themeToggle) elements.themeToggle.textContent = '☀️';
  } else {
    html.removeAttribute('data-theme');
    if (elements.themeToggle) elements.themeToggle.textContent = '🌙';
  }
}

function toggleTheme() {
  const current = getSavedTheme();
  const next = current === 'dark' ? 'light' : 'dark';
  localStorage.setItem('theme', next);
  applyTheme(next);
}

function initTheme() {
  applyTheme(getSavedTheme());
  elements.themeToggle?.addEventListener('click', toggleTheme);
}


// Инициализация
function init() {
  initTheme();
  initEventListeners();
  loadNews(false);
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', init);
} else {
  init();
}