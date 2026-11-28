# Инструкции для ИИ

Закон проекта — `docs/CONSTITUTION.md`. Эта страница говорит, как его применять в коде. Зачем нужен каталог — `README.md`. Запуск, ключи и скан — `docs/setup.md`.

Перед правкой поведения прочитай конституцию. Если правка меняет обещание из статьи, обнови статью в той же правке. Если меняется запуск, ключ или то, что видит человек в инструкции по запуску, обнови `docs/setup.md`. Если меняется смысл приложения, обнови `README.md`.

## Карта

| Путь | Роль |
| --- | --- |
| `vharvest/app/main.py` | Старт API, ночной cron, первый скан |
| `vharvest/app/api.py` | HTTP: каталог, карточка, плейлист, скан, сброс |
| `vharvest/app/scan_service.py` | Один проход скана или сброса |
| `vharvest/app/scanner.py` | Обход шары и запись файла |
| `vharvest/app/filenames.py` | Какие имена — видео и как из них читается название |
| `vharvest/app/matching.py` | Сходство названий и пороги `matched` / `ambiguous` |
| `vharvest/app/enrich.py` | Сборка карточки: длительность, TMDB, Кинопоиск |
| `vharvest/app/providers.py` | Клиенты Ollama, TMDB и Кинопоиска |
| `vharvest/app/cards.py` | Сброс полей карточки к `pending` |
| `vharvest/app/paths.py` | Пути UNC и `smb://` |
| `vharvest/app/db.py` | Таблицы фильма, жанра, страны, режиссёра и актёра |
| `vharvest/app/posters.py` | Файл постера в томе |
| `vharvest/app/config.py` | Переменные окружения |
| `web/src/Catalog.jsx` | Список и фильтры |
| `web/src/MoviePage.jsx` | Карточка и кнопки плеера |
| `web/src/ServicePage.jsx` | Скан и сброс по паролю |
| `web/vite.config.js` | Сборка страниц, манифест и service worker |
| `web/nginx.conf` | Статика, service worker, HTTPS и прокси `/api/` |
| `web/docker-entrypoint.d/40-certs.sh` | Сертификат сайта и удостоверяющий центр |
| `docker-compose.yml` | Postgres, `vharvest`, `web`, тома шар |

## Как менять

Обход диска живёт в `scanner.py`. Решение «этот файл уже был» — пара шары и относительного пути в `upsert_file`. Удаление пропавших файлов — в `scan_service._delete_missing` и только после полного обхода шары.

Разбор имени не ходит в сеть: это `filenames.py` и промпт в `providers.py`. Сеть карточки — `enrich.py` и клиенты в `providers.py`. Порог уверенности не размазывай по `enrich.py`: его считает `matching.classify`.

Путь для плеера собирает `paths.py` (`file_relative_path`, `mac_mount_path`, `SMB_HOST`, `SMB_CLIENT_HOST`). Страница: Windows — m3u и `search-ms:`; macOS Safari — `smb://`; macOS Chrome — копирование `/Volumes/…` (`openMacLocalPlayer`); Android — intent VLC, AndSMB для папки.

Новая надпись для человека — по-русски, в компоненте страницы.

## Проверки

Из каталога `vharvest`:

```powershell
python -m unittest discover -s tests
```

После изменения `filenames.py`, `matching.py`, `translit.py`, `paths.py` или `cards.py` тесты обязательны. Не удаляй проверку, чтобы тест стал зелёным.

## Чего не делать без прямой просьбы

- Не отдавать байты фильма через сайт и не монтировать шары на запись.
- Не удалять строки каталога, если обход шары оборвался или шара не смонтирована.
- Не запускать второй скан, пока идёт первый, и не обходить шары при сбросе карточек.
- Не понижать пороги `classify`, чтобы сомнительное имя стало `matched`.
- Не ставить вход на каталог. Токен закрывает только скан и сброс.
- Не переносить Ollama в Compose.
- Не коммитить `.env` и `certs/`. Не писать в лог пароль шары, ключи API, `SCAN_TOKEN` и ключ удостоверяющего центра.

## Правила Cursor

| Файл | Когда действует |
| --- | --- |
| `.cursor/rules/constitution.mdc` | Всегда: короткий пересказ закона |
| `.cursor/rules/read-docs-first.mdc` | Всегда: что прочитать перед правкой |
| `.cursor/rules/update-docs.mdc` | Всегда: какую доку обновить вместе с кодом |
