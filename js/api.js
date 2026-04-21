// api.js — прямое обращение к NewsAPI
const API_KEY = 'ac2ea7ed827e4629a2b4d10595704c9d';
const BASE_URL = 'https://newsapi.org/v2';

export async function fetchNews({
  category = 'all',
  search = '',
  page = 1,
  limit = 6
} = {}) {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 10000);
  
  try {
    const params = new URLSearchParams({
      apiKey: API_KEY,
      pageSize: limit.toString(),
      page: page.toString()
    });


    const endpoint = search && search.trim() ? 'everything' : 'top-headlines';

    
    if (endpoint === 'top-headlines') {
      params.append('country', 'us'); 

      
      if (category && category !== 'all') {
        params.append('category', category);
      }
    }

 
    if (endpoint === 'everything' && search && search.trim()) {
      params.append('q', search.trim());
      params.append('language', 'en'); // 
    }

    const response = await fetch(`${BASE_URL}/${endpoint}?${params}`, {
      signal: controller.signal
    });

    clearTimeout(timeoutId);

    if (!response.ok) {
      if (response.status === 429) {
        throw new Error('rate-limit');
      } else if (response.status === 401) {
        throw new Error('invalid-api-key');
      } else {
        throw new Error(`Ошибка сервера: ${response.status}`);
      }
    }

    const data = await response.json();

const totalAvailable = data.totalResults || 0;
const currentLastItem = page * limit;
const hasMore = currentLastItem < totalAvailable;


return {
  articles: data.articles.map(normalizeArticle),
  total: data.totalResults,
  page,
  limit,
  hasMore: hasMore  
};
  } catch (error) {
    clearTimeout(timeoutId);
    console.error('Ошибка при загрузке новостей:', error);
    throw error;
  }
}

export function normalizeArticle(apiArticle) {
  return {
    id: apiArticle.url || crypto.randomUUID?.() || Date.now().toString(),
    title: apiArticle.title || 'Без заголовка',
    description: apiArticle.description || '',
    image: apiArticle.urlToImage?.trim() || 'https://via.placeholder.com/400x200?text=No+Image',
    source: apiArticle.source?.name || 'Неизвестный источник',
    publishedAt: apiArticle.publishedAt,
    url: apiArticle.url?.trim() || '#',
    category: apiArticle.category || 'general'
  };
}