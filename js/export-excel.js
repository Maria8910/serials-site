/**
 * Экспорт в Excel на стороне клиента
 * Использует библиотеку xlsx (подключается через CDN)
 */

function formatDate(dateStr) {
    if (!dateStr) return '';
    const date = new Date(dateStr);
    if (isNaN(date.getTime())) return '';
    
    const day = String(date.getDate()).padStart(2, '0');
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const year = date.getFullYear();
    
    return `${day}.${month}.${year}`;
}

async function exportToExcel() {
    const btn = document.getElementById('export-excel-btn');
    if (!btn) return;
    
    const originalText = btn.textContent;
    btn.disabled = true;
    btn.textContent = '⏳ Экспорт...';
    
    try {
        // Загружаем библиотеку xlsx
        if (typeof XLSX === 'undefined') {
            const script = document.createElement('script');
            script.src = 'https://cdn.sheetjs.com/xlsx-0.20.1/package/dist/xlsx.full.min.js';
            document.head.appendChild(script);
            await new Promise(resolve => script.onload = resolve);
        }
        
        // Загружаем данные
        const response = await fetch('data/serials-final.json');
        const data = await response.json();
        const serials = data.serials || [];
        
        // Формируем данные для Excel
        const rows = [
            ['Дата', 'Название сериала', 'Оригинальное название', 'Описание', 'Жанр', 'Сезон', 'Канал', 'Страна', 'Премьера', 'TMDB', 'Наличие', 'Папка', 'Наша ссылка', 'Key']
        ];
        
        serials.forEach(serial => {
            const name = serial.titleRu || serial.title || '';
            const originalName = serial.tmdb?.original_name || serial.title || '';
            const description = serial.description || '';
            const genres = Array.isArray(serial.genres) ? serial.genres.join(', ') : '';
            
            // Сезон
            const seasons = serial.tmdb?.number_of_seasons;
            const season = seasons ? `${seasons} сезон` : '';
            
            // Канал (networks)
            const channel = Array.isArray(serial.networks) ? serial.networks.join(', ') : '';
            
            // Страна
            const country = Array.isArray(serial.tmdb?.origin_country) ? serial.tmdb.origin_country.join(', ') : '';
            
            // Премьера
            const premiere = formatDate(serial.tmdb?.first_air_date);
            
            // TMDB ссылка
            const tmdbId = serial.tmdb?.id;
            const tmdb = tmdbId ? `https://www.themoviedb.org/tv/${tmdbId}` : '';
            
            const key = serial.key || '';
            
            rows.push([
                formatDate(serial.date),
                name,
                originalName,
                description,
                genres,
                season,
                channel,
                country,
                premiere,
                tmdb,
                '',
                '',
                '',
                key
            ]);
        });
        
        // Создаем Excel файл
        const worksheet = XLSX.utils.aoa_to_sheet(rows);
        
        // Настраиваем ширину колонок
        worksheet['!cols'] = [
            { wch: 12 }, { wch: 35 }, { wch: 35 }, { wch: 60 }, { wch: 25 },
            { wch: 10 }, { wch: 20 }, { wch: 15 }, { wch: 12 }, { wch: 45 },
            { wch: 10 }, { wch: 15 }, { wch: 30 }, { wch: 25 }
        ];
        
        const workbook = XLSX.utils.book_new();
        XLSX.utils.book_append_sheet(workbook, worksheet, 'Сериалы');
        
        // Скачиваем файл
        XLSX.writeFile(workbook, 'serials-2026.xlsx');
        
        btn.textContent = '✅ Готово!';
        setTimeout(() => {
            btn.textContent = originalText;
            btn.disabled = false;
        }, 2000);
        
    } catch (error) {
        console.error('Ошибка экспорта:', error);
        btn.textContent = '❌ Ошибка';
        btn.disabled = false;
        alert('Не удалось выполнить экспорт: ' + error.message);
        setTimeout(() => {
            btn.textContent = originalText;
        }, 2000);
    }
}

// Автоматически подключаем обработчик при загрузке
document.addEventListener('DOMContentLoaded', function() {
    const btn = document.getElementById('export-excel-btn');
    if (btn) {
        btn.addEventListener('click', exportToExcel);
    }
});
