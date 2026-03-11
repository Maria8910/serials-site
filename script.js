// Данные о сериалах (загружаются из JSON файла)
let serialsData = {};
let lastUpdateTime = null;

// DOM элементы
const serialSelect = document.getElementById('serial-select');
const serialCard = document.getElementById('serial-card');
const loading = document.getElementById('loading');
const serialTitle = document.getElementById('serial-title');
const serialSubtitle = document.getElementById('serial-subtitle');
const serialDescription = document.getElementById('serial-description');
const serialDate = document.getElementById('serial-date');
const serialGenre = document.getElementById('serial-genre');
const serialPlatform = document.getElementById('serial-platform');
const actorsList = document.getElementById('actors-list');
const serialPoster = document.getElementById('serial-poster');
const exportExcelBtn = document.getElementById('export-excel-btn');
const filterCurrentDate = document.getElementById('filter-current-date');
const serialSeasons = document.getElementById('serial-seasons');
const tmdbLink = document.getElementById('tmdb-link');
const serialPremiere = document.getElementById('serial-premiere');
const serialCountry = document.getElementById('serial-country');

// Инициализация приложения
document.addEventListener('DOMContentLoaded', function() {
    loadSerialsData();
    setupEventListeners();
});

/**
 * Загрузка данных о сериалах из JSON файла
 */
async function loadSerialsData() {
    showLoading();
    
    try {
        // Пробуем загрузить финальную базу данных (serials-final.json)
        let data = null;
        try {
            const response = await fetch('data/serials-final.json');
            if (response.ok) {
                data = await response.json();
                lastUpdateTime = data.timestamp;
            }
        } catch (error) {
            console.warn('Не удалось загрузить serials-final.json, пробуем serials.json');
            // Fallback на serials.json
            try {
                const response = await fetch('data/serials.json');
                if (response.ok) {
                    data = await response.json();
                    lastUpdateTime = data.timestamp;
                }
            } catch (error2) {
                console.warn('Не удалось загрузить serials.json, пробуем all-premieres-2026.json');
            }
        }

        // Если обогащенные данные не найдены, загружаем базовые
        if (!data || !data.serials) {
            const response = await fetch('data/all-premieres-2026.json');
            if (!response.ok) {
                throw new Error('Не удалось загрузить данные о сериалах');
            }
            data = await response.json();
            lastUpdateTime = data.timestamp;
            
            // Преобразуем базовые данные в формат для отображения
            if (data.allPremieres) {
                data.serials = data.allPremieres.map(premiere => ({
                    title: premiere.title,
                    date: premiere.date,
                    description: null,
                    actors: [],
                    genres: [],
                    poster: null,
                    titleRu: null
                }));
            }
        }

        // Преобразуем массив в объект для быстрого доступа
        if (data.serials && Array.isArray(data.serials)) {
            data.serials.forEach(serial => {
                serialsData[serial.title] = serial;
            });
        }

        // Обновляем индикатор последнего обновления
        updateLastUpdateTime();
        
        // Заполняем селектор
        loadSerials();
        
        hideLoading();
        
        console.log(`✅ Загружено ${Object.keys(serialsData).length} сериалов`);
        
    } catch (error) {
        console.error('Ошибка загрузки данных:', error);
        hideLoading();
        showError('Не удалось загрузить данные о сериалах. Убедитесь, что файл data/serials.json или data/all-premieres-2026.json существует.');
    }
}

/**
 * Обновление индикатора последнего обновления
 */
function updateLastUpdateTime() {
    if (lastUpdateTime) {
        const updateElement = document.getElementById('last-update');
        if (updateElement) {
            const date = new Date(lastUpdateTime);
            const formattedDate = date.toLocaleString('ru-RU', {
                day: '2-digit',
                month: '2-digit',
                year: 'numeric',
                hour: '2-digit',
                minute: '2-digit'
            });
            updateElement.textContent = `Обновлено: ${formattedDate}`;
        }
    }
}

/**
 * Загрузка списка сериалов в select
 */
function loadSerials() {
    // Очищаем селектор
    serialSelect.innerHTML = '<option value="">-- Выберите сериал --</option>';
    
    // Проверяем, включен ли фильтр по дате
    const isFilterEnabled = filterCurrentDate && filterCurrentDate.checked;
    const filterDate = isFilterEnabled ? getFilterDate() : null;
    
    if (isFilterEnabled && filterDate) {
        console.log(`🔍 Фильтр включен. Показываем сериалы с даты: ${filterDate.toISOString().split('T')[0]}`);
    }
    
    // Сортируем сериалы по дате выхода
    const sortedSerials = Object.keys(serialsData).sort((a, b) => {
        const dateA = serialsData[a].date || '';
        const dateB = serialsData[b].date || '';
        return dateA.localeCompare(dateB);
    });
    
    let addedCount = 0;
    
    sortedSerials.forEach(serialName => {
        const serial = serialsData[serialName];
        
        // Фильтрация по дате
        if (filterDate && serial.date) {
            const serialDate = new Date(serial.date);
            // Пропускаем сериалы с датой раньше чем filterDate
            if (serialDate < filterDate) {
                return;
            }
        }
        
        const option = document.createElement('option');
        option.value = serialName;
        
        // Формируем текст опции: дата - название на русском [название на английском]
        let optionText = '';
        if (serial.date) {
            const date = new Date(serial.date);
            const formattedDate = date.toLocaleDateString('ru-RU', {
                day: '2-digit',
                month: '2-digit',
                year: 'numeric'
            });
            
            if (serial.titleRu) {
                optionText = `${formattedDate} - ${serial.titleRu} [${serialName}]`;
            } else {
                optionText = `${formattedDate} - ${serialName}`;
            }
        } else {
            if (serial.titleRu) {
                optionText = `${serial.titleRu} [${serialName}]`;
            } else {
                optionText = serialName;
            }
        }
        
        option.textContent = optionText;
        serialSelect.appendChild(option);
        addedCount++;
    });
    
    if (isFilterEnabled) {
        console.log(`📺 Добавлено в список: ${addedCount} сериалов (с даты ${filterDate.toISOString().split('T')[0]})`);
    }
}

/**
 * Настройка обработчиков событий
 */
function setupEventListeners() {
    serialSelect.addEventListener('change', handleSerialChange);
    
    // Обработчик кнопки экспорта в Excel (теперь в export-excel.js)
    
    // Обработчик чекбокса фильтра по дате
    if (filterCurrentDate) {
        filterCurrentDate.addEventListener('change', () => {
            loadSerials();
        });
    }
}

/**
 * Получение даты фильтра (сегодня - 1 день)
 */
function getFilterDate() {
    const today = new Date();
    // Сегодня - 1 день
    const filterDate = new Date(today);
    filterDate.setDate(today.getDate() - 1);
    return filterDate;
}

/**
 * Обработка выбора сериала
 */
function handleSerialChange(event) {
    const selectedSerial = event.target.value;
    
    if (!selectedSerial) {
        hideSerialCard();
        return;
    }
    
    showLoading();
    
    // Имитация загрузки для плавности анимации
    setTimeout(() => {
        displaySerialInfo(selectedSerial);
        hideLoading();
        showSerialCard();
    }, 300);
}

/**
 * Отображение информации о сериале
 */
function displaySerialInfo(serialName) {
    const serial = serialsData[serialName];
    
    if (!serial) {
        console.error('Сериал не найден:', serialName);
        return;
    }
    
    // Заполнение основной информации
    serialTitle.textContent = serialName;
    
    // Русское название или оригинальное
    if (serial.titleRu) {
    serialSubtitle.textContent = serial.titleRu;
    } else {
        serialSubtitle.textContent = '';
    }
    
    // Описание
    if (serial.description) {
    serialDescription.textContent = serial.description;
    } else {
        serialDescription.textContent = 'Описание пока недоступно';
        serialDescription.style.fontStyle = 'italic';
        serialDescription.style.color = 'var(--text-secondary)';
    }
    
    // Дата выхода
    if (serial.date) {
        const date = new Date(serial.date);
        const formattedDate = date.toLocaleDateString('ru-RU', {
            day: 'numeric',
            month: 'long',
            year: 'numeric',
            weekday: 'long'
        });
        serialDate.textContent = formattedDate;
    } else {
        serialDate.textContent = 'Дата уточняется';
    }
    
    // Жанры
    if (serial.genres && serial.genres.length > 0) {
        serialGenre.textContent = serial.genres.join(' • ');
    } else {
        serialGenre.textContent = 'Жанр не указан';
        serialGenre.style.fontStyle = 'italic';
        serialGenre.style.color = 'var(--text-secondary)';
    }
    
    // Платформа (networks - через запятую)
    if (serial.networks && serial.networks.length > 0) {
        serialPlatform.textContent = serial.networks.join(', ');
    } else if (serial.platform) {
        serialPlatform.textContent = serial.platform;
    } else {
        serialPlatform.textContent = 'Платформа не указана';
        serialPlatform.style.fontStyle = 'italic';
        serialPlatform.style.color = 'var(--text-secondary)';
    }
    
    // Всего сезонов
    if (serial.tmdb && serial.tmdb.number_of_seasons) {
        serialSeasons.textContent = serial.tmdb.number_of_seasons;
    } else {
        serialSeasons.textContent = '-';
        serialSeasons.style.fontStyle = 'italic';
        serialSeasons.style.color = 'var(--text-secondary)';
    }
    
    // Ссылка на TMDB
    if (serial.tmdb && serial.tmdb.id) {
        tmdbLink.href = `https://www.themoviedb.org/tv/${serial.tmdb.id}`;
        tmdbLink.style.display = 'inline-block';
    } else {
        tmdbLink.style.display = 'none';
    }
    
    // Премьера в мире (first_air_date)
    if (serial.tmdb && serial.tmdb.first_air_date) {
        const premiereDate = new Date(serial.tmdb.first_air_date);
        const formattedPremiere = premiereDate.toLocaleDateString('ru-RU', {
            day: 'numeric',
            month: 'long',
            year: 'numeric'
        });
        serialPremiere.textContent = formattedPremiere;
    } else {
        serialPremiere.textContent = '-';
        serialPremiere.style.fontStyle = 'italic';
        serialPremiere.style.color = 'var(--text-secondary)';
    }
    
    // Страна (origin_country через запятую)
    if (serial.tmdb && serial.tmdb.origin_country && serial.tmdb.origin_country.length > 0) {
        serialCountry.textContent = serial.tmdb.origin_country.join(', ');
    } else {
        serialCountry.textContent = '-';
        serialCountry.style.fontStyle = 'italic';
        serialCountry.style.color = 'var(--text-secondary)';
    }
    
    // Постер
    if (serialPoster) {
        if (serial.poster) {
            serialPoster.src = serial.poster;
            serialPoster.alt = serialName;
            serialPoster.style.display = 'block';
        } else {
            serialPoster.style.display = 'none';
        }
    }
    
    // Заполнение списка актеров
    actorsList.innerHTML = '';
    if (serial.actors && serial.actors.length > 0) {
    serial.actors.forEach(actor => {
            if (actor && actor.trim() !== '') {
            const actorTag = document.createElement('div');
            actorTag.className = 'actor-tag';
            actorTag.textContent = actor;
            actorsList.appendChild(actorTag);
        }
    });
    }
    
    // Если нет информации об актерах
    if (!serial.actors || serial.actors.length === 0) {
        const noActorsTag = document.createElement('div');
        noActorsTag.className = 'actor-tag';
        noActorsTag.textContent = 'Актеры уточняются';
        noActorsTag.style.background = 'linear-gradient(135deg, #6b7280, #9ca3af)';
        actorsList.appendChild(noActorsTag);
    }
}

/**
 * Показать карточку сериала
 */
function showSerialCard() {
    serialCard.style.display = 'block';
    serialCard.style.animation = 'fadeInUp 0.6s ease-out';
}

/**
 * Скрыть карточку сериала
 */
function hideSerialCard() {
    serialCard.style.display = 'none';
}

/**
 * Показать индикатор загрузки
 */
function showLoading() {
    loading.style.display = 'block';
    serialCard.style.display = 'none';
}

/**
 * Скрыть индикатор загрузки
 */
function hideLoading() {
    loading.style.display = 'none';
}

/**
 * Показать сообщение об ошибке
 */
function showError(message) {
    const errorDiv = document.createElement('div');
    errorDiv.className = 'error-message';
    errorDiv.style.cssText = `
        background: rgba(239, 68, 68, 0.2);
        border: 1px solid rgba(239, 68, 68, 0.5);
        color: #fca5a5;
        padding: 1rem;
        border-radius: 8px;
        margin: 1rem 0;
        text-align: center;
    `;
    errorDiv.textContent = message;
    
    const container = document.querySelector('.container');
    container.insertBefore(errorDiv, container.firstChild);
    
    setTimeout(() => {
        errorDiv.remove();
    }, 5000);
}

// Дополнительные эффекты при наведении
document.addEventListener('DOMContentLoaded', function() {
    // Эффект параллакса для фона
    document.addEventListener('mousemove', function(e) {
        const mouseX = e.clientX / window.innerWidth;
        const mouseY = e.clientY / window.innerHeight;
        
        document.body.style.backgroundPosition = 
            `${mouseX * 20}px ${mouseY * 20}px`;
    });
    
    // Анимация появления элементов при скролле
    const observerOptions = {
        threshold: 0.1,
        rootMargin: '0px 0px -50px 0px'
    };
    
    const observer = new IntersectionObserver(function(entries) {
        entries.forEach(entry => {
            if (entry.isIntersecting) {
                entry.target.style.opacity = '1';
                entry.target.style.transform = 'translateY(0)';
            }
        });
    }, observerOptions);
    
    // Наблюдение за элементами для анимации
    document.querySelectorAll('.info-item, .actors-section').forEach(el => {
        el.style.opacity = '0';
        el.style.transform = 'translateY(20px)';
        el.style.transition = 'opacity 0.6s ease, transform 0.6s ease';
        observer.observe(el);
    });
});
