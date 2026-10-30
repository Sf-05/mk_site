// ============================================
// ГЛОБАЛЬНЫЕ ПЕРЕМЕННЫЕ И ЗАГРУЗКА ДАННЫХ
// ============================================

let booksData = [];

// Загрузка данных из data.json через fetch
fetch('data.json')
    .then(response => response.json())
    .then(data => {
        booksData = data;
        initApp(); // Запускаем инициализацию после загрузки данных
    })
    .catch(err => console.error("Ошибка загрузки data.json:", err));


// ============================================
// 1. SINGLETON (Одиночка)
// ============================================

class Logger {
    constructor() {
        if (Logger.instance) {
            return Logger.instance;
        }
        this.logs = [];
        Logger.instance = this;
    }

    log(message) {
        const time = new Date().toLocaleTimeString();
        this.logs.push(`[${time}] ${message}`);
        this.render();
    }

    render() {
        // Обновляем логи в разделах Command и Singleton
        const cmdLog = document.getElementById('cmd-log');
        const singLog = document.getElementById('sing-log');
        const html = this.logs.join('<br>');
        if (cmdLog) cmdLog.innerHTML = html;
        if (singLog) singLog.innerHTML = html;
    }

    static getInstance() {
        if (!Logger.instance) {
            Logger.instance = new Logger();
        }
        return Logger.instance;
    }
}

// Демонстрация единственности экземпляра Singleton
const logger1 = Logger.getInstance();
const logger2 = Logger.getInstance();
document.getElementById('sing-check').innerText =
    `logger1 === logger2: ${logger1 === logger2} (это один и тот же объект в памяти)`;
logger1.log("Экземпляр Logger создан и проверен.");


// ============================================
// 2. OBSERVER (Наблюдатель)
// ============================================

class Subject {
    constructor() {
        this.observers = [];
        this.state = {
            selectedBook: null,
            viewCount: 0
        };
    }

    subscribe(observer) {
        this.observers.push(observer);
    }

    setState(newState) {
        this.state = { ...this.state, ...newState };
        this.notify();
    }

    notify() {
        this.observers.forEach(obs => obs.update(this.state));
    }
}

const bookSubject = new Subject();

// Подписчики (Observers)
const bookCardObserver = {
    update: (state) => {
        const card = document.getElementById('obs-book-card');
        if (state.selectedBook) {
            card.innerHTML = `<b>${state.selectedBook.title}</b><br>Автор: ${state.selectedBook.author}<br>Год: ${state.selectedBook.year}<br>Жанр: ${state.selectedBook.genre}<br>Рейтинг: ${state.selectedBook.rating}`;
        }
    }
};

const viewCountObserver = {
    update: (state) => {
        document.getElementById('obs-view-count').innerText = state.viewCount;
    }
};

const observerLogObserver = {
    update: (state) => {
        if (state.selectedBook) {
            Logger.getInstance().log(`Observer: выбрана книга "${state.selectedBook.title}"`);
        }
    }
};

bookSubject.subscribe(bookCardObserver);
bookSubject.subscribe(viewCountObserver);
bookSubject.subscribe(observerLogObserver);

// Инициализация списка книг для Observer
function initObserver() {
    const list = document.getElementById('obs-book-list');
    list.innerHTML = '';
    booksData.forEach(book => {
        const li = document.createElement('li');
        li.className = 'book-item';
        li.innerText = book.title;
        li.addEventListener('click', () => {
            // ВАЖНО: обработчик НЕ обращается к DOM напрямую!
            // Он только меняет состояние, а подписчики сами обновляют UI
            bookSubject.setState({
                selectedBook: book,
                viewCount: bookSubject.state.viewCount + 1
            });
        });
        list.appendChild(li);
    });
}


// ============================================
// 3. STRATEGY (Стратегия)
// ============================================

// Конкретные стратегии (алгоритмы сортировки)
const sortStrategies = {
    year: (a, b) => a.year - b.year,
    rating: (a, b) => b.rating - a.rating, // по убыванию
    title: (a, b) => a.title.localeCompare(b.title),
    genre: (a, b) => a.genre.localeCompare(b.genre)
};

class SortContext {
    constructor(strategy) {
        this.strategy = strategy;
    }

    setStrategy(strategy) {
        this.strategy = strategy;
    }

    execute(data) {
        // Создаём копию массива, чтобы не мутировать исходные данные
        // ВАЖНО: здесь НЕТ if, просто вызов this.strategy
        return [...data].sort(this.strategy);
    }
}

const sortContext = new SortContext(sortStrategies.year);

function initStrategy() {
    const select = document.getElementById('strat-sort-select');
    const list = document.getElementById('strat-book-list');

    const renderList = () => {
        list.innerHTML = '';
        const sortedBooks = sortContext.execute(booksData);
        sortedBooks.forEach(book => {
            const li = document.createElement('li');
            li.innerText = `${book.title} (${book.year}, рейтинг: ${book.rating}, жанр: ${book.genre})`;
            list.appendChild(li);
        });
    };

    select.addEventListener('change', (e) => {
        const strategyKey = e.target.value;
        sortContext.setStrategy(sortStrategies[strategyKey]); // Подставляем стратегию
        Logger.getInstance().log(`Strategy: изменён алгоритм сортировки на "${strategyKey}"`);
        renderList();
    });

    renderList(); // Первый рендер
}


// ============================================
// 4. COMMAND (Команда)
// ============================================

class CommandManager {
    constructor() {
        this.history = [];
    }

    execute(command) {
        command.execute();
        this.history.push(command);
    }

    undo() {
        if (this.history.length > 0) {
            const lastCommand = this.history.pop();
            lastCommand.undo();
            Logger.getInstance().log(`Command: отменено действие "${lastCommand.name}"`);
            // После отмены нужно обновить UI
            renderAllLists();
        } else {
            Logger.getInstance().log(`Command: нечего отменять`);
        }
    }
}

const commandManager = new CommandManager();

class AddBookCommand {
    constructor(book) {
        this.name = "Добавление книги";
        this.book = book;
    }
    execute() {
        booksData.push(this.book);
        Logger.getInstance().log(`Command: добавлена книга "${this.book.title}"`);
    }
    undo() {
        booksData.pop(); // Удаляем последнюю добавленную
    }
}

class RemoveBookCommand {
    constructor() {
        this.name = "Удаление книги";
        this.removedBook = null;
    }
    execute() {
        if (booksData.length > 0) {
            this.removedBook = booksData.pop();
            Logger.getInstance().log(`Command: удалена книга "${this.removedBook.title}"`);
        }
    }
    undo() {
        if (this.removedBook) {
            booksData.push(this.removedBook);
        }
    }
}

function initCommand() {
    document.getElementById('cmd-add-btn').addEventListener('click', () => {
        const title = document.getElementById('cmd-new-title').value || 'Без названия';
        const newBook = {
            id: Date.now(),
            title: title,
            author: "Неизвестный",
            year: 2026,
            rating: 0,
            genre: "не указан"
        };
        const cmd = new AddBookCommand(newBook);
        commandManager.execute(cmd);
        renderAllLists();
        document.getElementById('cmd-new-title').value = '';
    });

    document.getElementById('cmd-remove-btn').addEventListener('click', () => {
        const cmd = new RemoveBookCommand();
        commandManager.execute(cmd);
        renderAllLists();
    });

    document.getElementById('cmd-undo-btn').addEventListener('click', () => {
        commandManager.undo();
    });
}

// Вспомогательная функция для обновления UI после изменений в Command
function renderAllLists() {
    // Перерисовываем список Observer
    initObserver();
    // Перерисовываем список Strategy
    const select = document.getElementById('strat-sort-select');
    select.dispatchEvent(new Event('change'));
}


// ============================================
// ИНИЦИАЛИЗАЦИЯ ПРИЛОЖЕНИЯ
// ============================================

function initApp() {
    initObserver();
    initStrategy();
    initCommand();
    Logger.getInstance().log("Приложение успешно инициализировано.");
}
