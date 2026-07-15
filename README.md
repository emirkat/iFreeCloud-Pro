# 🚀 iFreeCloud Pro

<div align="center">

![Version](https://img.shields.io/badge/version-2.0.0-blue)
![License](https://img.shields.io/badge/license-MIT-green)
![Node](https://img.shields.io/badge/node-%3E%3D16.x-green)

**Профессиональная платформа для проверки IMEI iPhone**

[Демо](http://localhost:3000) • [Документация](#документация) • [Функции](#функции)

</div>

---

## 📱 О проекте

iFreeCloud Pro — это полнофункциональное веб-приложение для проверки IMEI номеров iPhone. Приложение предоставляет детальную информацию об устройствах, включая статус iCloud блокировки, SIM-лок, Find My iPhone и многое другое.

### ✨ Ключевые особенности

- 🔐 **Безопасная аутентификация** — JWT токены + bcrypt хеширование
- 📊 **Гибкая система тарифов** — от бесплатного до безлимитного
- 🤖 **ИИ-ассистент** — анализ устройств и чат-бот поддержки
- ⭐ **Избранное** — сохраняйте часто проверяемые IMEI
- 📜 **История проверок** — с поиском и фильтрацией
- 📈 **Детальная статистика** — аналитика использования

---

## 🎯 Функции

### Для пользователей
- ✅ Проверка IMEI с детальным отчетом
- ✅ Система тарифов (Free/Basic/Standart/Premium/Elite)
- ✅ Личный кабинет с аватаром
- ✅ Сохранение в избранное с заметками
- ✅ История проверок с поиском
- ✅ Статистика использования
- ✅ ИИ-ассистент для анализа устройств
- ✅ Чат-бот поддержки (требует OpenAI API ключ)
- ✅ FAQ и справочная информация

### Технические возможности
- 🔒 JWT аутентификация
- 🔑 Безопасное хеширование паролей (bcrypt)
- 🗄️ SQLite база данных (sql.js)
- 📤 Загрузка аватаров (multer)
- 🌐 CORS поддержка
- 🎨 Адаптивный дизайн

---

## 🛠️ Технологии

### Backend
- **Node.js** + **Express** — серверная часть
- **SQL.js** — SQLite база данных
- **JWT** — аутентификация
- **bcrypt** — хеширование паролей
- **multer** — загрузка файлов
- **dotenv** — управление переменными окружения

### Frontend
- Чистый HTML/CSS/JavaScript
- Адаптивный дизайн
- Современный UI/UX

---

## 📦 Установка

### Требования
- Node.js >= 16.x
- npm или yarn

### Шаги установки

```bash
# Клонируйте репозиторий
git clone https://github.com/emirkat/iFreeCloud-Pro.git
cd iFreeCloud-Pro

# Установите зависимости
cd backend
npm install

# Создайте файл .env на основе .env.example
cp .env.example .env

# Настройте переменные окружения в .env файле
# Откройте .env и добавьте ваш OpenAI API ключ (опционально)
nano .env

# Запустите сервер
npm start
```

Приложение будет доступно по адресу: **http://localhost:3000**

---

## ⚙️ Конфигурация

Создайте файл `.env` в папке `backend/`:

```env
# Порт сервера
PORT=3000

# JWT Secret (измените в production!)
JWT_SECRET=your_secure_jwt_secret_here

# OpenAI API Key для ИИ-ассистента
# Получить ключ: https://platform.openai.com/api-keys
OPENAI_API_KEY=sk-your-openai-api-key-here
```

---

## 📸 Скриншоты

### Главная страница
<div align="center">
  <img src="screenshots/01_main.png" alt="Главная страница" />
</div>

### Проверка IMEI
<div align="center">
  <img src="screenshots/02_check.png" alt="Проверка IMEI" />
</div>

### Результат проверки
<div align="center">
  <img src="screenshots/03_result.png" alt="Результат проверки" />
</div>

### Личный кабинет
<div align="center">
  <img src="screenshots/04_profile.png" alt="Личный кабинет" />
</div>

### Тарифы
<div align="center">
  <img src="screenshots/05_tariffs.png" alt="Тарифы" />
</div>

### История проверок
<div align="center">
  <img src="screenshots/06_history.png" alt="История проверок" />
</div>

### Статистика
<div align="center">
  <img src="screenshots/07_statistics.png" alt="Статистика" />
</div>

### FAQ
<div align="center">
  <img src="screenshots/08_faq.png" alt="FAQ" />
</div>

---

## 🚀 Запуск в production

### Использование PM2 (рекомендуется)

```bash
# Установите PM2 глобально
npm install -g pm2

# Запустите приложение
pm2 start backend/server.js --name ifreecloud

# Настройте автозапуск
pm2 startup
pm2 save
```

### Использование Docker

```bash
# Сборка образа
docker build -t ifreecloud-pro .

# Запуск контейнера
docker run -d -p 3000:3000 --name ifreecloud ifreecloud-pro
```

---

## 📁 Структура проекта

```
iFreeCloud-Pro/
├── backend/
│   ├── server.js          # Основной сервер
│   ├── main.js            # Точка входа
│   ├── package.json       # Зависимости
│   ├── .env.example       # Пример конфигурации
│   └── ifreecloud.db      # База данных
├── frontend/
│   ├── index.html         # Главная страница
│   ├── config/
│   │   └── config.json    # Конфигурация фронтенда
│   ├── css/
│   │   └── style.css      # Стили
│   ├── js/
│   │   └── main.js        # Основной JS
│   └── assets/
│       └── avatars/       # Загруженные аватары
├── screenshots/           # Скриншоты интерфейса
├── README.md
└── .gitignore
```

---

## 🔒 Безопасность

- Пароли хешируются с использованием bcrypt (10 раундов)
- JWT токены с сроком действия 30 дней
- Защита от SQL-инъекций (параметризованные запросы)
- Валидация входных данных
- Переменные окружения для чувствительных данных
- Аутентификация на всех защищенных эндпоинтах

---

## 📝 Лицензия

Этот проект распространяется под лицензией MIT. См. файл [LICENSE](LICENSE) для подробностей.

---

## 👨‍💻 Автор

**iFreeCloud Pro** — создано с ❤️ для проверки IMEI iPhone

---

## 🙏 Благодарности

- [Express.js](https://expressjs.com/) — веб-фреймворк
- [SQL.js](https://sql.js.org/) — SQLite для JavaScript
- [OpenAI](https://openai.com/) — ИИ-ассистент
- [Font Awesome](https://fontawesome.com/) — иконки

---

## 📞 Поддержка

Если у вас есть вопросы или предложения, создайте [Issue](https://github.com/emirkat/iFreeCloud-Pro/issues) на GitHub.

---

<div align="center">

**⭐ Поставьте звезду, если проект был полезен!**

[Website](http://localhost:3000) • [GitHub](https://github.com/emirkat/iFreeCloud-Pro)

</div>