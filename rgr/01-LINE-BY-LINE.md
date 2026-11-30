# РГР построчно. НИИ бесполезных фактов

Открой исходник по ссылке в заголовке раздела и переходи к нужной строке через Ctrl+G в VS Code. В таблицах разобраны все непустые строки 16 файлов из пакета защиты. Несколько строк одной CSS-декларации могут объясняться вместе. Пустые строки разделяют блоки. Закрывающие скобки завершают объявление, условие или разметку.

## Что происходит от кнопки до базы

| Действие | Что идёт по сети | Что делает сервер | Что становится видно |
|---|---|---|---|
| На главной раскрываешь уголок и нажимаешь сову трижды | Может загрузиться отдельный модуль страницы, затем идёт `GET /api/fact-lab` | Читает последнюю карточку и банк посетителя | Пустой терминал либо восстановленные данные |
| Нажимаешь «Выдать факт» | `POST /api/fact-lab` без тела. UUID браузера уходит в заголовке | Если уже есть неоценённая запись, отдаёт её. Иначе выполняет внешний GET, проверяет JSON и делает INSERT | Карточка «На экспертизе» |
| Оцениваешь факт | `PATCH /api/fact-lab/:id` с объектом `{"verdict":"useful"}` или `{"verdict":"useless"}` | Проверяет входные данные и делает UPDATE только для своей неоценённой карточки | Штамп, а при `useful` ещё и запись в банке |
| Перезагружаешь страницу | `GET /api/fact-lab` с тем же UUID | Делает SELECT из базы | Последняя карточка и весь банк возвращаются на экран |

**Три разных ID.** `visitor_id` связывает карточки с одним браузером. `id` определяет конкретную запись нашего сайта. `source_id` пришёл от поставщика факта и хранится для происхождения записи. Текст и вердикты записаны в БД. В `localStorage` хранится только идентификатор посетителя. Кеш TanStack Query живёт в памяти приложения и даёт React свежие данные сразу после операции.

**Основные конструкции.** `async` объявляет функцию с результатом Promise. `await` приостанавливает продолжение этой функции до результата Promise. `?.` безопасно обращается к свойству при возможном null или undefined. `??` подставляет запасное значение при null или undefined. `&&` вычисляет правую часть только при истинной левой. `condition ? a : b` выбирает один из двух результатов. `{ data }` и `{ results }` извлекают свойства из объекта. В SQL знак `?` - место для значения, которое передаётся через `bind`.

## Где приложение получает браузер, роутер и кеш

Эти общие файлы работают до страницы НИИ. Открывай их из корня проекта.

| Файл и строки | Как участвует |
|---|---|
| [main.tsx](../src/main.tsx#L1), 1-8 | Подключаются React, React Router, общий клиент запросов, стили и App. |
| [main.tsx](../src/main.tsx#L10), 10-21 | Берётся корневой DOM-узел, проверяется его наличие. React отображает App внутри StrictMode, QueryClientProvider и BrowserRouter. Благодаря этим обёрткам доступны useQueryClient и useNavigate. |
| [Общий клиент Axios](../src/api/client.ts#L10), 10-19 | Настраивается базовый адрес текущего сайта, браузерный тайм-аут, JSON-заголовок и логирование метода и URL. Тайм-аут внешнего источника устанавливается отдельно внутри серверного fetch. |
| [Общий клиент Axios](../src/api/client.ts#L21), 21-34 | При ошибке берёт текст из message или error в JSON. При их отсутствии формирует текст по типу ошибки. Отклонённый Promise позволяет React Query показать ошибку в интерфейсе. |
| [QueryClient](../src/api/queryClient.ts#L3), 3-8 | Создаёт общий кеш. Автоматические повторы отключены, а у страницы НИИ есть своё staleTime. |
| [Playwright](../playwright.config.ts#L3), 3-16 | Берёт сценарии из e2e, поднимает свой Vite на 4173, сохраняет трассу для упавших тестов. |
| [Jest](../jest.config.cjs#L1), 1-14 | Ищет тесты TypeScript в корневой папке tests, понимает псевдоним @ и преобразует TS через Babel. Серверные JS-тесты выполняет отдельная команда node --test. |

Дальше разбираем файлы реализации. Пройди в порядке запроса по странице, HTTP-клиенту, обработчику, БД и тестам. Сценарии защиты и демонстрации лежат в [02-DEFENSE-CODE.md](02-DEFENSE-CODE.md) и [03-LIVE-DEMO.md](03-LIVE-DEMO.md).

## Сервер НИИ

Файл [fact-lab.js](code/server/fact-lab.js).

| Строка | Что она делает |
|---:|---|
| [1](code/server/fact-lab.js#L1) | URL источника. Параметр language=en просит английский текст. |
| [2](code/server/fact-lab.js#L2) | Регулярное выражение проверяет форму UUID. Оно проверяет формат строки, без проверки версии UUID. |
| [4](code/server/fact-lab.js#L4) | Экспортирует отдельную функцию проверки ответа источника. Её можно вызвать без сети и базы. |
| [5](code/server/fact-lab.js#L5) | Требует строковые id и text. Знак ?. безопасно читает id у null или undefined. Оператор \|\| прекращает проверку после первой ошибки. |
| [6](code/server/fact-lab.js#L6) | trim убирает пробелы по краям. Строка из пробелов превращается в пустую. |
| [7](code/server/fact-lab.js#L7) | Проверяет 32 шестнадцатеричных символа в ID, непустой текст и предел 2000 символов JavaScript. |
| [8](code/server/fact-lab.js#L8) | Создаёт объект с ID источника и очищенным текстом. sourceId отличает ID провайдера от ID карточки Бюро. |
| [9](code/server/fact-lab.js#L9) | Закрывает блок или выражение, начатое выше. |
| [11](code/server/fact-lab.js#L11) | Экспортирует чистую функцию проверки оценки. |
| [12](code/server/fact-lab.js#L12) | Принимает ровно две строки. Возвращает само значение, которое пойдёт в SQL. |
| [13](code/server/fact-lab.js#L13) | Возвращает null для пропущенного или неподдерживаемого вердикта. |
| [14](code/server/fact-lab.js#L14) | Закрывает блок или выражение, начатое выше. |
| [16](code/server/fact-lab.js#L16) | Общая функция ответа. Если статус опущен, используется 200. |
| [17](code/server/fact-lab.js#L17) | Сериализует данные в JSON. no-store запрещает сохранять ответ в HTTP-кеше. |
| [18](code/server/fact-lab.js#L18) | Закрывает блок или выражение, начатое выше. |
| [20](code/server/fact-lab.js#L20) | Функция поиска незавершённой карточки указанного посетителя. |
| [21](code/server/fact-lab.js#L21) | В SQL visitor_id выбирает один банк, а IS NULL ищет карточку без оценки. bind подставляет ID как значение, first берёт одну строку. |
| [22](code/server/fact-lab.js#L22) | Закрывает блок или выражение, начатое выше. |
| [24](code/server/fact-lab.js#L24) | Асинхронная сборка состояния терминала и банка. |
| [25](code/server/fact-lab.js#L25) | Достаёт массив results из результата запроса после await. |
| [26](code/server/fact-lab.js#L26) | Внешний SELECT ограничен посетителем и берёт полезные записи плюс самую новую запись, выбранную вложенным SELECT. ORDER BY rowid DESC ставит свежую запись первой. Если она полезна, условие OR всё равно даёт одну строку на карточку. |
| [27](code/server/fact-lab.js#L27) | Два параметра ? получают один UUID. all выполняет запрос и возвращает все найденные строки. |
| [28](code/server/fact-lab.js#L28) | Первая запись становится current. Если список пуст, current равен null. В bank идут записи с useful. |
| [29](code/server/fact-lab.js#L29) | Закрывает блок или выражение, начатое выше. |
| [31](code/server/fact-lab.js#L31) | Функция обращения к источнику. fetcher можно заменить при тестировании. |
| [32](code/server/fact-lab.js#L32) | Открывает блок, в котором ловятся сетевые ошибки и ошибки разбора ответа. |
| [33](code/server/fact-lab.js#L33) | Отправляет GET, просит JSON и ограничивает ожидание внешнего сервиса семью секундами. |
| [34](code/server/fact-lab.js#L34) | При успешном HTTP-ответе читает JSON и проверяет форму. При неуспешном статусе возвращает null. |
| [35](code/server/fact-lab.js#L35) | Передаёт управление сюда, если fetch или чтение JSON выбросили исключение. |
| [36](code/server/fact-lab.js#L36) | Сводит проблемы внешнего сервиса к null. Позже этот результат станет понятным HTTP 502. |
| [37](code/server/fact-lab.js#L37) | Закрывает блок или выражение, начатое выше. |
| [38](code/server/fact-lab.js#L38) | Закрывает блок или выражение, начатое выше. |
| [40](code/server/fact-lab.js#L40) | Обработка выдачи новой карточки. |
| [41](code/server/fact-lab.js#L41) | Если незавершённая карточка уже есть, возвращает снимок с HTTP 200. Дополнительный запрос провайдеру в этой ветке не нужен. |
| [42](code/server/fact-lab.js#L42) | Ждёт новый факт. |
| [43](code/server/fact-lab.js#L43) | Ошибка получения факта завершает обработку до INSERT. Клиент получает HTTP 502 и текст для интерфейса. |
| [44](code/server/fact-lab.js#L44) | Готовит запрос на создание записи. |
| [45](code/server/fact-lab.js#L45) | INSERT пишет ID карточки, владельца, ID источника и текст. verdict опущен и имеет NULL. При конфликте индекса вставка пропускается. RETURNING id сообщает о состоявшейся вставке. |
| [46](code/server/fact-lab.js#L46) | Генерирует собственный UUID карточки, привязывает четыре значения и получает строку вставки либо null. |
| [47](code/server/fact-lab.js#L47) | Повторно читает состояние. Новая запись даёт 201, конфликт при вставке возвращает имеющееся состояние с 200. |
| [48](code/server/fact-lab.js#L48) | Закрывает блок или выражение, начатое выше. |
| [50](code/server/fact-lab.js#L50) | Функция изменения оценки. Получает БД, владельца, ID карточки и объект запроса. |
| [51](code/server/fact-lab.js#L51) | Пытается прочитать тело как JSON. Некорректный JSON превращается в null, затем значение проходит factVerdict. |
| [52](code/server/fact-lab.js#L52) | Возвращает 400 при неверных входных данных. |
| [53](code/server/fact-lab.js#L53) | Готовит запрос изменения записи. |
| [54](code/server/fact-lab.js#L54) | UPDATE меняет вердикт только записи с подходящим id и visitor_id, у которой verdict пока NULL. Все условия проверяются в одном SQL-выражении, поэтому пара запросов не может оценить запись дважды. |
| [55](code/server/fact-lab.js#L55) | Связывает вердикт, ID карточки и ID владельца. При обновлении first возвращает строку с id. |
| [56](code/server/fact-lab.js#L56) | Возвращает свежее состояние с 200. Если обновления не было, идёт дальше. |
| [57](code/server/fact-lab.js#L57) | Проверяет, существует ли эта карточка в банке данного посетителя. |
| [58](code/server/fact-lab.js#L58) | Начинает выбор ответа по результату проверки. |
| [59](code/server/fact-lab.js#L59) | Своя карточка нашлась, значит при попытке обновления у неё уже был вердикт. Возвращается 409. |
| [60](code/server/fact-lab.js#L60) | Карточка отсутствует у этого посетителя. Возвращается 404. |
| [61](code/server/fact-lab.js#L61) | Закрывает блок или выражение, начатое выше. |
| [63](code/server/fact-lab.js#L63) | Основная точка входа. По умолчанию использует обычный fetch. Тест передаёт свою функцию. |
| [64](code/server/fact-lab.js#L64) | Создаёт объект URL для разбора адреса запроса. |
| [65](code/server/fact-lab.js#L65) | Читает Origin, если браузер передал такой заголовок. |
| [66](code/server/fact-lab.js#L66) | Если переданный Origin отличается от origin запроса, возвращает 403. При отсутствии Origin эта проверка пропускается. |
| [67](code/server/fact-lab.js#L67) | Читает X-Fact-Visitor, по которому сервер выбирает банк. |
| [68](code/server/fact-lab.js#L68) | Возвращает 400 при отсутствии заголовка или неверном формате UUID. |
| [69](code/server/fact-lab.js#L69) | Возвращает 503, когда нет подключения к БД в env.DB. |
| [71](code/server/fact-lab.js#L71) | Выделяет сегмент ID после /api/fact-lab/. Для базового пути отдельно срабатывает ветка ниже. |
| [72](code/server/fact-lab.js#L72) | Открывает обработку исключений в БД и в логике маршрута. |
| [73](code/server/fact-lab.js#L73) | Для точного пути /api/fact-lab выбирает операции с состоянием терминала. |
| [74](code/server/fact-lab.js#L74) | GET возвращает последнюю карточку и банк с HTTP 200. У GET нет операции изменения БД. |
| [75](code/server/fact-lab.js#L75) | POST вызывает выдачу. await позволяет catch этого блока обработать исключение асинхронной функции. |
| [76](code/server/fact-lab.js#L76) | Для пути карточки разрешает PATCH только с ID нужной формы. |
| [77](code/server/fact-lab.js#L77) | Выполняет обновление указанной записи. |
| [78](code/server/fact-lab.js#L78) | Для пути с неподходящим ID возвращает 404. |
| [79](code/server/fact-lab.js#L79) | Формирует текст ошибки для отсутствующей карточки. |
| [80](code/server/fact-lab.js#L80) | Закрывает блок или выражение, начатое выше. |
| [81](code/server/fact-lab.js#L81) | Для распознанного пути с неподдерживаемым методом возвращает 405. |
| [82](code/server/fact-lab.js#L82) | Ловит необработанное исключение в основной логике. |
| [83](code/server/fact-lab.js#L83) | Возвращает HTTP 500 с сообщением, пригодным для отображения. |
| [84](code/server/fact-lab.js#L84) | Закрывает блок или выражение, начатое выше. |
| [85](code/server/fact-lab.js#L85) | Закрывает блок или выражение, начатое выше. |

## Миграция таблицы карточек

Файл [0002_fact_cards.sql](code/drizzle/0002_fact_cards.sql).

| Строка | Что она делает |
|---:|---|
| [1](code/drizzle/0002_fact_cards.sql#L1) | Создаёт таблицу, если её ещё нет. Повторный локальный запуск не пересоздаёт существующие записи. |
| [2](code/drizzle/0002_fact_cards.sql#L2) | Собственный ID карточки. PRIMARY KEY обеспечивает уникальность, NOT NULL требует значение. |
| [3](code/drizzle/0002_fact_cards.sql#L3) | ID посетителя из запроса. Используется для разделения банков в рамках таблицы. |
| [4](code/drizzle/0002_fact_cards.sql#L4) | ID факта у внешнего сервиса. Помогает хранить происхождение факта. Уникальность для source_id не объявлена. |
| [5](code/drizzle/0002_fact_cards.sql#L5) | Текст факта. Обязательное поле. |
| [6](code/drizzle/0002_fact_cards.sql#L6) | CHECK допускает две строки с вердиктом. NULL разрешён и означает ожидание оценки. |
| [7](code/drizzle/0002_fact_cards.sql#L7) | Закрывает список полей и завершает SQL-выражение CREATE TABLE. |
| [8](code/drizzle/0002_fact_cards.sql#L8) | Разделитель инструкций для инструмента миграций. SQLite локально воспринимает строку как комментарий. |
| [9](code/drizzle/0002_fact_cards.sql#L9) | Частичный уникальный индекс. Для одного visitor_id допускается одна строка, удовлетворяющая условию verdict IS NULL. |
| [10](code/drizzle/0002_fact_cards.sql#L10) | Отделяет создание следующего индекса в журнале миграции. |
| [11](code/drizzle/0002_fact_cards.sql#L11) | Индекс по посетителю и вердикту помогает искать записи его банка. |

## Журнал миграций

Файл [_journal.json](code/drizzle/meta/_journal.json).

| Строка | Что она делает |
|---:|---|
| [1](code/drizzle/meta/_journal.json#L1) | Открывает объект JSON. |
| [2](code/drizzle/meta/_journal.json#L2) | Версия формата журнала. |
| [3](code/drizzle/meta/_journal.json#L3) | Указывает диалект SQLite, подходящий для локальной SQLite и D1. |
| [4](code/drizzle/meta/_journal.json#L4) | Начинает упорядоченный массив миграций. |
| [5](code/drizzle/meta/_journal.json#L5) | Начинает описание миграции архива. |
| [6](code/drizzle/meta/_journal.json#L6) | Индекс первой миграции. |
| [7](code/drizzle/meta/_journal.json#L7) | Версия записи архива. |
| [8](code/drizzle/meta/_journal.json#L8) | Временная метка миграции архива в миллисекундах. |
| [9](code/drizzle/meta/_journal.json#L9) | Имя SQL-файла архива без расширения. |
| [10](code/drizzle/meta/_journal.json#L10) | В миграции архива не включены разделители. |
| [11](code/drizzle/meta/_journal.json#L11) | Завершает запись архива. |
| [12](code/drizzle/meta/_journal.json#L12) | Начинает описание миграции жалоб. |
| [13](code/drizzle/meta/_journal.json#L13) | Индекс второй миграции. |
| [14](code/drizzle/meta/_journal.json#L14) | Версия записи для жалоб. |
| [15](code/drizzle/meta/_journal.json#L15) | Временная метка этой миграции. |
| [16](code/drizzle/meta/_journal.json#L16) | Имя миграции жалоб. |
| [17](code/drizzle/meta/_journal.json#L17) | В миграции жалоб разделители выключены. |
| [18](code/drizzle/meta/_journal.json#L18) | Завершает запись жалоб. |
| [19](code/drizzle/meta/_journal.json#L19) | Начинает описание миграции НИИ. |
| [20](code/drizzle/meta/_journal.json#L20) | Индекс новой миграции после двух существующих. |
| [21](code/drizzle/meta/_journal.json#L21) | Версия записи миграции НИИ. |
| [22](code/drizzle/meta/_journal.json#L22) | Временная метка миграции НИИ в миллисекундах. |
| [23](code/drizzle/meta/_journal.json#L23) | Имя 0002_fact_cards.sql без расширения. |
| [24](code/drizzle/meta/_journal.json#L24) | В этом SQL-файле используются разделители между инструкциями. |
| [25](code/drizzle/meta/_journal.json#L25) | Завершает запись НИИ. |
| [26](code/drizzle/meta/_journal.json#L26) | Закрывает список миграций. |
| [27](code/drizzle/meta/_journal.json#L27) | Закрывает блок или выражение, начатое выше. |

## Локальное подключение SQLite

Файл [local-db.js](code/server/local-db.js).

| Строка | Что она делает |
|---:|---|
| [1](code/server/local-db.js#L1) | Импортирует встроенный в Node.js синхронный драйвер SQLite. |
| [2](code/server/local-db.js#L2) | Подключает создание каталога и чтение SQL-файлов. |
| [4](code/server/local-db.js#L4) | Открывает БД. Если путь не передан, использует .data/saved.sqlite. |
| [5](code/server/local-db.js#L5) | Создаёт каталог .data при его отсутствии. |
| [6](code/server/local-db.js#L6) | Открывает указанный файл. Специальное значение :memory: создаёт временную БД в памяти. |
| [7](code/server/local-db.js#L7) | Выполняет SQL для прежней копилки советов. |
| [8](code/server/local-db.js#L8) | Выполняет SQL для прежнего раздела жалоб. |
| [9](code/server/local-db.js#L9) | Создаёт таблицу и индексы НИИ прямо при локальном запуске. |
| [10](code/server/local-db.js#L10) | Начинает возвращаемый объект-адаптер. |
| [11](code/server/local-db.js#L11) | Объявляет метод подготовки SQL. |
| [12](code/server/local-db.js#L12) | Готовит выражение SQLite. |
| [13](code/server/local-db.js#L13) | Возвращает методы для его выполнения. |
| [14](code/server/local-db.js#L14) | Запрос без параметров возвращает строки в объекте results. |
| [15](code/server/local-db.js#L15) | bind запоминает параметры. all возвращает массив строк, run выполняет инструкцию, first читает одну строку или null. Такой интерфейс совпадает с используемой частью D1 API. |
| [16](code/server/local-db.js#L16) | Закрывает объект методов выражения. |
| [17](code/server/local-db.js#L17) | Закрывает метод prepare. |
| [18](code/server/local-db.js#L18) | Закрывает соединение по явному вызову close. |
| [19](code/server/local-db.js#L19) | Завершает объект адаптера. |
| [20](code/server/local-db.js#L20) | Закрывает блок или выражение, начатое выше. |

## Запросы фронтенда и ID браузера

Файл [factLab.ts](code/src/api/factLab.ts).

| Строка | Что она делает |
|---:|---|
| [1](code/src/api/factLab.ts#L1) | Импортирует общий экземпляр Axios для HTTP-запросов. |
| [3](code/src/api/factLab.ts#L3) | TypeScript допускает в Verdict только две строки. |
| [4](code/src/api/factLab.ts#L4) | Описывает карточку. verdict равен null сразу после выдачи. |
| [5](code/src/api/factLab.ts#L5) | Описывает ответ сервера. current может отсутствовать, bank всегда массив. |
| [7](code/src/api/factLab.ts#L7) | Базовый путь нашего API. |
| [8](code/src/api/factLab.ts#L8) | Имя ключа в хранилище браузера. |
| [9](code/src/api/factLab.ts#L9) | Формат UUID, который проверяется перед повторным использованием значения. |
| [10](code/src/api/factLab.ts#L10) | Копия UUID в памяти модуля. Она инициализируется при первом запросе. |
| [12](code/src/api/factLab.ts#L12) | Функция готовит заголовок для запросов НИИ. |
| [13](code/src/api/factLab.ts#L13) | Пробует восстановить или создать UUID только пока значения нет в памяти. |
| [14](code/src/api/factLab.ts#L14) | Начинает защищённое чтение браузерного хранилища. |
| [15](code/src/api/factLab.ts#L15) | Получает сохранённый UUID или null. |
| [16](code/src/api/factLab.ts#L16) | Принимает ранее сохранённое значение, если его формат верен. |
| [17](code/src/api/factLab.ts#L17) | Если браузер ограничил доступ к localStorage, выполнение продолжится. |
| [18](code/src/api/factLab.ts#L18) | При отсутствии подходящего ID создаёт новый. |
| [19](code/src/api/factLab.ts#L19) | Генерирует UUID средствами браузера. |
| [20](code/src/api/factLab.ts#L20) | Пытается сохранить UUID. Если сохранение недоступно, он продолжит работать из памяти до перезагрузки страницы. |
| [21](code/src/api/factLab.ts#L21) | Закрывает ветку создания UUID. |
| [22](code/src/api/factLab.ts#L22) | Закрывает ветку подготовки UUID. |
| [23](code/src/api/factLab.ts#L23) | Возвращает заголовок X-Fact-Visitor. Сервер читает его независимо от ID карточки в URL. |
| [24](code/src/api/factLab.ts#L24) | Закрывает блок или выражение, начатое выше. |
| [26](code/src/api/factLab.ts#L26) | Начинает функцию чтения. Необязательный signal позволяет отменить запрос. |
| [27](code/src/api/factLab.ts#L27) | Посылает GET к нашему API, передаёт заголовок и signal. Тип FactLabSnapshot описывает ожидаемый ответ для TypeScript. |
| [28](code/src/api/factLab.ts#L28) | Возвращает полезную часть ответа Axios, data. |
| [29](code/src/api/factLab.ts#L29) | Закрывает блок или выражение, начатое выше. |
| [31](code/src/api/factLab.ts#L31) | Начинает функцию выдачи факта. |
| [32](code/src/api/factLab.ts#L32) | Посылает POST без тела. Второй аргумент undefined означает отсутствие передаваемых данных, третий задаёт заголовки. |
| [33](code/src/api/factLab.ts#L33) | Возвращает обновлённое состояние из JSON-ответа. |
| [34](code/src/api/factLab.ts#L34) | Закрывает блок или выражение, начатое выше. |
| [36](code/src/api/factLab.ts#L36) | Функция принимает ID карточки и допустимый вердикт. |
| [37](code/src/api/factLab.ts#L37) | Кодирует ID для сегмента URL, посылает PATCH с JSON-объектом verdict и заголовком посетителя. |
| [38](code/src/api/factLab.ts#L38) | Возвращает новый снимок из ответа сервера. |
| [39](code/src/api/factLab.ts#L39) | Закрывает блок или выражение, начатое выше. |

## Правила отображения статуса

Файл [factCard.ts](code/src/utils/factCard.ts).

| Строка | Что она делает |
|---:|---|
| [1](code/src/utils/factCard.ts#L1) | Импортирует только тип допустимых вердиктов. |
| [3](code/src/utils/factCard.ts#L3) | Экспортирует чистую функцию отображения состояния. |
| [4](code/src/utils/factCard.ts#L4) | Для полезного факта выбирает «В банке» и выключает кнопки голосования. |
| [5](code/src/utils/factCard.ts#L5) | Для бесполезного факта выбирает «Забраковано» и выключает кнопки. |
| [6](code/src/utils/factCard.ts#L6) | Оставшийся вариант типа - null. Он отображается как «На экспертизе» и разрешает голосовать. |
| [7](code/src/utils/factCard.ts#L7) | Закрывает блок или выражение, начатое выше. |

## Страница терминала React

Файл [FactLabPage.tsx](code/src/pages/FactLabPage.tsx).

| Строка | Что она делает |
|---:|---|
| [1](code/src/pages/FactLabPage.tsx#L1) | Подключает чтение, изменение и доступ к кешу TanStack Query. |
| [2](code/src/pages/FactLabPage.tsx#L2) | Подключает проверку типа HTTP-ошибки Axios. |
| [3](code/src/pages/FactLabPage.tsx#L3) | Подключает навигацию React Router. |
| [4](code/src/pages/FactLabPage.tsx#L4) | Импортирует три функции запросов НИИ. |
| [5](code/src/pages/FactLabPage.tsx#L5) | Импортирует типы состояния и оценки. Они нужны при проверке TypeScript. |
| [6](code/src/pages/FactLabPage.tsx#L6) | Импортирует преобразование значения вердикта в надпись и правило интерфейса. |
| [7](code/src/pages/FactLabPage.tsx#L7) | Подключает оформление страницы. |
| [9](code/src/pages/FactLabPage.tsx#L9) | Объявляет ключ кеша. as const сохраняет точный тип ключа. |
| [11](code/src/pages/FactLabPage.tsx#L11) | Начинает React-компонент страницы. |
| [12](code/src/pages/FactLabPage.tsx#L12) | Получает существующий QueryClient из контекста. |
| [13](code/src/pages/FactLabPage.tsx#L13) | useQuery грузит состояние по ключу labKey. signal передаётся в запрос. staleTime: 0 помечает данные устаревающими сразу и позволяет перечитать их при новом монтировании. Это не таймер непрерывного опроса. |
| [15](code/src/pages/FactLabPage.tsx#L15) | Объявляет обработчик результата POST и PATCH. |
| [16](code/src/pages/FactLabPage.tsx#L16) | Отменяет незавершённое чтение с тем же ключом. Старый GET не должен перезаписать уже полученное новое состояние. |
| [17](code/src/pages/FactLabPage.tsx#L17) | Записывает готовый объект current и bank из ответа сервера в один кеш. React обновляет оба блока вместе. |
| [18](code/src/pages/FactLabPage.tsx#L18) | Закрывает блок или выражение, начатое выше. |
| [20](code/src/pages/FactLabPage.tsx#L20) | Создаёт мутацию для POST и назначает refresh при успехе. |
| [21](code/src/pages/FactLabPage.tsx#L21) | Создаёт отдельную мутацию для PATCH. |
| [22](code/src/pages/FactLabPage.tsx#L22) | Выбирает voteFact в качестве операции. |
| [23](code/src/pages/FactLabPage.tsx#L23) | При успехе синхронизирует кеш тем же refresh. |
| [24](code/src/pages/FactLabPage.tsx#L24) | Объявляет обработчик ошибки оценки. |
| [25](code/src/pages/FactLabPage.tsx#L25) | Если сервер сообщил 409, перечитывает состояние через GET. Это полезно, когда карточку уже оценили в другой вкладке с тем же ID браузера. |
| [26](code/src/pages/FactLabPage.tsx#L26) | Закрывает обработчик ошибки. |
| [27](code/src/pages/FactLabPage.tsx#L27) | Закрывает настройки мутации PATCH. |
| [29](code/src/pages/FactLabPage.tsx#L29) | Пытается получить текущую карточку из данных GET или кеша после мутации. |
| [30](code/src/pages/FactLabPage.tsx#L30) | При отсутствии данных использует пустой банк. |
| [31](code/src/pages/FactLabPage.tsx#L31) | Вычисляет статус только при наличии карточки. |
| [32](code/src/pages/FactLabPage.tsx#L32) | Определяет, выполняется ли выдача или оценка. |
| [33](code/src/pages/FactLabPage.tsx#L33) | Выбирает ошибку выдачи, оценки или загрузки в этом порядке. |
| [35](code/src/pages/FactLabPage.tsx#L35) | Объявляет действие кнопки выдачи. |
| [36](code/src/pages/FactLabPage.tsx#L36) | Сбрасывает старый результат и ошибку мутации оценки. |
| [37](code/src/pages/FactLabPage.tsx#L37) | Запускает POST. |
| [38](code/src/pages/FactLabPage.tsx#L38) | Закрывает блок или выражение, начатое выше. |
| [40](code/src/pages/FactLabPage.tsx#L40) | Объявляет действие кнопок оценки. |
| [41](code/src/pages/FactLabPage.tsx#L41) | Если карточки нет, завершает функцию до запроса. |
| [42](code/src/pages/FactLabPage.tsx#L42) | Запускает PATCH с ID открытой карточки и выбранным вердиктом. |
| [43](code/src/pages/FactLabPage.tsx#L43) | Закрывает блок или выражение, начатое выше. |
| [45](code/src/pages/FactLabPage.tsx#L45) | Начинает возвращать интерфейс. |
| [46](code/src/pages/FactLabPage.tsx#L46) | Создаёт основной блок страницы и область CSS НИИ. |
| [47](code/src/pages/FactLabPage.tsx#L47) | Добавляет общий контейнер терминала. |
| [48](code/src/pages/FactLabPage.tsx#L48) | Начинает верхнюю панель. |
| [49](code/src/pages/FactLabPage.tsx#L49) | Возвращает пользователя на главную через React Router. |
| [50](code/src/pages/FactLabPage.tsx#L50) | Ссылка-якорь ведёт к банку. Число берётся из длины массива. |
| [51](code/src/pages/FactLabPage.tsx#L51) | Завершает верхнюю панель. |
| [52](code/src/pages/FactLabPage.tsx#L52) | Начинает шапку страницы. |
| [53](code/src/pages/FactLabPage.tsx#L53) | Оборачивает текстовую часть шапки. |
| [54](code/src/pages/FactLabPage.tsx#L54) | Задаёт заголовок НИИ. span и br нужны для оформления и переноса. |
| [55](code/src/pages/FactLabPage.tsx#L55) | Показывает краткую инструкцию. |
| [56](code/src/pages/FactLabPage.tsx#L56) | Закрывает текстовую часть шапки. |
| [57](code/src/pages/FactLabPage.tsx#L57) | Создаёт декоративную зону совы и исключает её из дерева доступности. |
| [58](code/src/pages/FactLabPage.tsx#L58) | Показывает файл аватара. Размер указан в разметке, alt пустой для декоративного изображения. |
| [59](code/src/pages/FactLabPage.tsx#L59) | Закрывает контейнер совы. |
| [60](code/src/pages/FactLabPage.tsx#L60) | Завершает шапку. |
| [61](code/src/pages/FactLabPage.tsx#L61) | Начинает расположение терминала и банка. |
| [62](code/src/pages/FactLabPage.tsx#L62) | Создаёт секцию терминала и связывает её с заголовком через aria-labelledby. |
| [63](code/src/pages/FactLabPage.tsx#L63) | Заголовок терминала, на который ссылается секция. |
| [64](code/src/pages/FactLabPage.tsx#L64) | Начинает консоль аппарата. |
| [65](code/src/pages/FactLabPage.tsx#L65) | Добавляет декоративную прорезь, из которой визуально выходит карточка. |
| [66](code/src/pages/FactLabPage.tsx#L66) | Создаёт область результата. aria-live polite мягко объявляет изменения средствами доступности. |
| [67](code/src/pages/FactLabPage.tsx#L67) | Показывает карточку, когда есть и запись, и вычисленный статус. |
| [68](code/src/pages/FactLabPage.tsx#L68) | article представляет одну карточку. key меняется для новой записи, поэтому монтирование запускает CSS-анимацию. |
| [69](code/src/pages/FactLabPage.tsx#L69) | Рисует пометку и статус. data-verdict используется стилями, pending соответствует null. |
| [70](code/src/pages/FactLabPage.tsx#L70) | Показывает английский текст как текст React. lang указывает язык фразы. |
| [71](code/src/pages/FactLabPage.tsx#L71) | Закрывает разметку карточки. |
| [72](code/src/pages/FactLabPage.tsx#L72) | Когда карточки нет, показывает загрузку либо пустой лоток. |
| [73](code/src/pages/FactLabPage.tsx#L73) | Закрывает область результата. |
| [74](code/src/pages/FactLabPage.tsx#L74) | При ошибке показывает сообщение и role alert. |
| [75](code/src/pages/FactLabPage.tsx#L75) | При ошибке GET позволяет перечитать состояние. Во время нового чтения кнопка отключена. |
| [76](code/src/pages/FactLabPage.tsx#L76) | Завершает консоль. |
| [77](code/src/pages/FactLabPage.tsx#L77) | Начинает блок кнопок. |
| [78](code/src/pages/FactLabPage.tsx#L78) | При canVote показывает кнопки оценки. |
| [79](code/src/pages/FactLabPage.tsx#L79) | Начинает общий React-фрагмент для двух кнопок. |
| [80](code/src/pages/FactLabPage.tsx#L80) | Отправляет verdict useless. Пока идёт мутация, кнопка выключена. |
| [81](code/src/pages/FactLabPage.tsx#L81) | Отправляет verdict useful. Пока идёт мутация, кнопка выключена. |
| [82](code/src/pages/FactLabPage.tsx#L82) | Закрывает React-фрагмент кнопок оценки. |
| [83](code/src/pages/FactLabPage.tsx#L83) | Выбирает ветку выдачи при отсутствии доступного голосования. |
| [84](code/src/pages/FactLabPage.tsx#L84) | Показывает кнопку выдачи. Она блокируется при мутации, начальной загрузке или ошибке чтения. |
| [85](code/src/pages/FactLabPage.tsx#L85) | Выбирает подпись для печати, следующего факта или первой выдачи. |
| [86](code/src/pages/FactLabPage.tsx#L86) | Закрывает кнопку выдачи. |
| [87](code/src/pages/FactLabPage.tsx#L87) | Завершает условный выбор между оценкой и выдачей. |
| [88](code/src/pages/FactLabPage.tsx#L88) | Закрывает область кнопок. |
| [89](code/src/pages/FactLabPage.tsx#L89) | Завершает секцию терминала. |
| [90](code/src/pages/FactLabPage.tsx#L90) | Создаёт секцию банка, к которой ведёт якорь. |
| [91](code/src/pages/FactLabPage.tsx#L91) | Показывает количество карточек. |
| [92](code/src/pages/FactLabPage.tsx#L92) | При чтении показывает загрузку. Дальше выбирает наличие записей, если GET не завершился ошибкой. |
| [93](code/src/pages/FactLabPage.tsx#L93) | Рисует список полезных фактов. React различает элементы по ID, язык записи указан как en. |
| [94](code/src/pages/FactLabPage.tsx#L94) | Для пустого банка выводит пояснение. Скобки завершают вложенные условия. |
| [95](code/src/pages/FactLabPage.tsx#L95) | Завершает секцию банка. |
| [96](code/src/pages/FactLabPage.tsx#L96) | Закрывает контейнер двух областей. |
| [97](code/src/pages/FactLabPage.tsx#L97) | В подвале даёт ссылку на сайт поставщика фактов. |
| [98](code/src/pages/FactLabPage.tsx#L98) | Закрывает общий контейнер страницы. |
| [99](code/src/pages/FactLabPage.tsx#L99) | Закрывает основной блок страницы. |
| [100](code/src/pages/FactLabPage.tsx#L100) | Закрывает скобки возвращаемой разметки. |
| [101](code/src/pages/FactLabPage.tsx#L101) | Закрывает блок или выражение, начатое выше. |

## Как открывается секретная страница

Файл [App.tsx](code/src/App.tsx).

| Строка | Что она делает |
|---:|---|
| [1](code/src/App.tsx#L1) | Подключает ленивую загрузку, заглушку Suspense, эффект перед перерисовкой и ссылку на DOM. |
| [2](code/src/App.tsx#L2) | Подключает поиск маршрута, навигацию, набор маршрутов и текущий адрес. |
| [3](code/src/App.tsx#L3) | Подключает главную страницу Бюро. |
| [4](code/src/App.tsx#L4) | Подключает страницу жалоб. |
| [5](code/src/App.tsx#L5) | Подключает старую копилку. |
| [6](code/src/App.tsx#L6) | Подключает нижнюю часть сайта. |
| [7](code/src/App.tsx#L7) | Подключает оболочку с секцией «За кулисами». |
| [8](code/src/App.tsx#L8) | Подключает общий компонент значков. |
| [9](code/src/App.tsx#L9) | Подключает GSAP для анимации старой оболочки. |
| [10](code/src/App.tsx#L10) | Подключает базовые стили приложения. |
| [11](code/src/App.tsx#L11) | Подключает стили сцен при прокрутке. |
| [12](code/src/App.tsx#L12) | Подключает оформление Бюро. |
| [13](code/src/App.tsx#L13) | Подключает оформление канцелярии. |
| [14](code/src/App.tsx#L14) | Подключает стили кабинетов. |
| [16](code/src/App.tsx#L16) | Готовит отдельную загрузку FactLabPage. Модуль запрашивается при первом отображении. |
| [18](code/src/App.tsx#L18) | Начинает корневой компонент. |
| [19](code/src/App.tsx#L19) | Получает текущий путь и якорь. |
| [20](code/src/App.tsx#L20) | Готовит ссылку на основной DOM-элемент старой оболочки. |
| [22](code/src/App.tsx#L22) | Регистрирует эффект смены адреса. |
| [23](code/src/App.tsx#L23) | При отсутствии якоря прокручивает страницу наверх. |
| [24](code/src/App.tsx#L24) | Пропускает анимацию, если нет элемента, GSAP или включено уменьшение движения. |
| [25](code/src/App.tsx#L25) | Задаёт анимацию появления основной области через прозрачность и смещение. |
| [26](code/src/App.tsx#L26) | Останавливает анимацию при выходе из эффекта. |
| [27](code/src/App.tsx#L27) | Привязывает эффект к пути и якорю. |
| [29](code/src/App.tsx#L29) | Проверяет точное совпадение пути с /fact-lab через React Router. |
| [30](code/src/App.tsx#L30) | Возвращает страницу НИИ отдельно. Пока её модуль загружается, показывает статус «Открываем терминал…». |
| [31](code/src/App.tsx#L31) | Закрывает блок или выражение, начатое выше. |
| [33](code/src/App.tsx#L33) | Начинает разметку обычных страниц Бюро. |
| [34](code/src/App.tsx#L34) | Оборачивает их в BackgroundWorld и передаёт подвал. |
| [35](code/src/App.tsx#L35) | Добавляет клавиатурную ссылку к содержимому. |
| [36](code/src/App.tsx#L36) | Начинает шапку Бюро. |
| [37](code/src/App.tsx#L37) | Открывает ссылку бренда на главную с доступным названием. |
| [38](code/src/App.tsx#L38) | Вставляет декоративный значок. |
| [39](code/src/App.tsx#L39) | Показывает короткое имя сайта. |
| [40](code/src/App.tsx#L40) | Закрывает ссылку бренда. |
| [41](code/src/App.tsx#L41) | Начинает обычную навигацию. Пункта НИИ здесь нет. |
| [42](code/src/App.tsx#L42) | Ведёт в приёмную. end требует точного совпадения для активного состояния ссылки. |
| [43](code/src/App.tsx#L43) | Ведёт к жалобам. |
| [44](code/src/App.tsx#L44) | Ведёт в копилку. |
| [45](code/src/App.tsx#L45) | Закрывает обычную навигацию. |
| [46](code/src/App.tsx#L46) | Ссылка-якорь ведёт к «За кулисами», где находится вход. |
| [47](code/src/App.tsx#L47) | Завершает шапку. |
| [48](code/src/App.tsx#L48) | Создаёт основную область и связывает её с content. |
| [49](code/src/App.tsx#L49) | Начинает набор маршрутов обычных страниц. |
| [50](code/src/App.tsx#L50) | Показывает приёмную по адресу /. |
| [51](code/src/App.tsx#L51) | Показывает жалобы по адресу /complaints. |
| [52](code/src/App.tsx#L52) | Показывает копилку по адресу /saved. |
| [53](code/src/App.tsx#L53) | Отображает сообщение и ссылку домой для незнакомых путей. |
| [54](code/src/App.tsx#L54) | Закрывает набор маршрутов. |
| [55](code/src/App.tsx#L55) | Завершает основную область. |
| [56](code/src/App.tsx#L56) | Завершает оболочку. |
| [57](code/src/App.tsx#L57) | Закрывает скобки разметки. |
| [58](code/src/App.tsx#L58) | Закрывает блок или выражение, начатое выше. |

## Уголок и три нажатия

Файл [BackgroundWorld.tsx](code/src/components/BackgroundWorld.tsx).

| Строка | Что она делает |
|---:|---|
| [1](code/src/components/BackgroundWorld.tsx#L1) | Импортирует состояние и эффекты React. |
| [2](code/src/components/BackgroundWorld.tsx#L2) | Импортирует тип содержимого компонентов. |
| [3](code/src/components/BackgroundWorld.tsx#L3) | Подключает программный переход по адресу. |
| [4](code/src/components/BackgroundWorld.tsx#L4) | Импортирует компонент иконок. |
| [5](code/src/components/BackgroundWorld.tsx#L5) | Подключает стили оболочки. |
| [7](code/src/components/BackgroundWorld.tsx#L7) | Начинает таблицу оформления обоев. |
| [8](code/src/components/BackgroundWorld.tsx#L8) | Задаёт обычный фон. |
| [9](code/src/components/BackgroundWorld.tsx#L9) | Задаёт тему с макаронами. |
| [10](code/src/components/BackgroundWorld.tsx#L10) | Задаёт узор с совами и символами. |
| [11](code/src/components/BackgroundWorld.tsx#L11) | Задаёт космический узор. |
| [12](code/src/components/BackgroundWorld.tsx#L12) | Закрывает таблицу обоев. |
| [13](code/src/components/BackgroundWorld.tsx#L13) | Символы пейзажа за окном. |
| [14](code/src/components/BackgroundWorld.tsx#L14) | Варианты падающего предмета. |
| [16](code/src/components/BackgroundWorld.tsx#L16) | Компонент получает содержимое страницы и отдельный подвал. |
| [17](code/src/components/BackgroundWorld.tsx#L17) | Текущая тема обоев, по умолчанию первая. |
| [18](code/src/components/BackgroundWorld.tsx#L18) | Считывает пользовательскую настройку уменьшения движений при первом рендере. |
| [19](code/src/components/BackgroundWorld.tsx#L19) | Хранит раскрытие уголка и видимость совы. |
| [20](code/src/components/BackgroundWorld.tsx#L20) | Хранит число уже сделанных нажатий на сову. |
| [21](code/src/components/BackgroundWorld.tsx#L21) | Получает функцию перехода по маршруту. |
| [22](code/src/components/BackgroundWorld.tsx#L22) | Хранит состояние фонового персонажа после нажатия. |
| [23](code/src/components/BackgroundWorld.tsx#L23) | Хранит падающий предмет с координатой или null. |
| [24](code/src/components/BackgroundWorld.tsx#L24) | Выбирает тему. При отсутствии элемента берёт первую. |
| [26](code/src/components/BackgroundWorld.tsx#L26) | Начинает эффект фоновых событий. |
| [27](code/src/components/BackgroundWorld.tsx#L27) | В тихом режиме пропускает запуск. |
| [28](code/src/components/BackgroundWorld.tsx#L28) | Объявляет действие выпадения предмета. |
| [29](code/src/components/BackgroundWorld.tsx#L29) | Случайно выбирает символ и задаёт позицию между 5 и 90 процентами ширины. |
| [30](code/src/components/BackgroundWorld.tsx#L30) | Закрывает блок или выражение, начатое выше. |
| [31](code/src/components/BackgroundWorld.tsx#L31) | Запускает первый предмет через 9 секунд. |
| [32](code/src/components/BackgroundWorld.tsx#L32) | Запускает повтор каждые 26 секунд. |
| [33](code/src/components/BackgroundWorld.tsx#L33) | Автоматически приоткрывает уголок каждые 33 секунды. |
| [34](code/src/components/BackgroundWorld.tsx#L34) | Возвращает функцию очистки эффекта. |
| [35](code/src/components/BackgroundWorld.tsx#L35) | Отменяет первый таймер выпадения. |
| [36](code/src/components/BackgroundWorld.tsx#L36) | Отменяет интервал предметов. |
| [37](code/src/components/BackgroundWorld.tsx#L37) | Отменяет интервал самопроизвольного раскрытия. |
| [38](code/src/components/BackgroundWorld.tsx#L38) | Закрывает функцию очистки. |
| [39](code/src/components/BackgroundWorld.tsx#L39) | Перезапускает эффект при изменении тихого режима. |
| [41](code/src/components/BackgroundWorld.tsx#L41) | Начинает эффект закрытия совы. |
| [42](code/src/components/BackgroundWorld.tsx#L42) | Если уголок закрыт, таймер не создаётся. |
| [43](code/src/components/BackgroundWorld.tsx#L43) | Запускает отложенное закрытие. |
| [44](code/src/components/BackgroundWorld.tsx#L44) | Прячет сову. |
| [45](code/src/components/BackgroundWorld.tsx#L45) | Сбрасывает число нажатий. |
| [46](code/src/components/BackgroundWorld.tsx#L46) | Задаёт задержку в 6 секунд. |
| [47](code/src/components/BackgroundWorld.tsx#L47) | Отменяет прежний таймер при смене состояния или выходе с этой страницы. |
| [48](code/src/components/BackgroundWorld.tsx#L48) | Раскрытие и новое нажатие заново запускают отсчёт. |
| [50](code/src/components/BackgroundWorld.tsx#L50) | Регистрирует эффект реакции фонового персонажа. |
| [51](code/src/components/BackgroundWorld.tsx#L51) | Без реакции таймер не нужен. |
| [52](code/src/components/BackgroundWorld.tsx#L52) | Через 4,5 секунды возвращает обычное состояние. |
| [53](code/src/components/BackgroundWorld.tsx#L53) | Очищает таймер при изменении эффекта. |
| [54](code/src/components/BackgroundWorld.tsx#L54) | Следит за annoyed. |
| [56](code/src/components/BackgroundWorld.tsx#L56) | Обработчик переключателя тихого режима. |
| [57](code/src/components/BackgroundWorld.tsx#L57) | Инвертирует его флаг. |
| [58](code/src/components/BackgroundWorld.tsx#L58) | Убирает падающий предмет. |
| [59](code/src/components/BackgroundWorld.tsx#L59) | Закрывает уголок. |
| [60](code/src/components/BackgroundWorld.tsx#L60) | Сбрасывает счётчик нажатий. |
| [61](code/src/components/BackgroundWorld.tsx#L61) | Закрывает блок или выражение, начатое выше. |
| [63](code/src/components/BackgroundWorld.tsx#L63) | Начинает действие кнопки «Кто тут?». |
| [64](code/src/components/BackgroundWorld.tsx#L64) | Сбрасывает счётчик при ручном открытии или закрытии. |
| [65](code/src/components/BackgroundWorld.tsx#L65) | Меняет видимость уголка на обратную. |
| [66](code/src/components/BackgroundWorld.tsx#L66) | Закрывает блок или выражение, начатое выше. |
| [68](code/src/components/BackgroundWorld.tsx#L68) | Начинает действие нажатия на показавшуюся сову. |
| [69](code/src/components/BackgroundWorld.tsx#L69) | Если до клика было два нажатия, этот клик третий. Переходит на /fact-lab. |
| [70](code/src/components/BackgroundWorld.tsx#L70) | Для первого и второго клика прибавляет один. |
| [71](code/src/components/BackgroundWorld.tsx#L71) | Закрывает блок или выражение, начатое выше. |
| [73](code/src/components/BackgroundWorld.tsx#L73) | Начинает возвращать JSX. |
| [74](code/src/components/BackgroundWorld.tsx#L74) | Выбирает классы обоев, тихого режима и эффекта падения предмета. |
| [75](code/src/components/BackgroundWorld.tsx#L75) | Для дополнительных обоев показывает декоративный слой. |
| [76](code/src/components/BackgroundWorld.tsx#L76) | Строит 120 элементов и циклически повторяет символы выбранной темы. |
| [77](code/src/components/BackgroundWorld.tsx#L77) | Закрывает условную разметку обоев. |
| [78](code/src/components/BackgroundWorld.tsx#L78) | Вставляет содержимое страницы, переданное из App. |
| [79](code/src/components/BackgroundWorld.tsx#L79) | Открывает секцию «За кулисами». id world нужен для ссылки из шапки. |
| [80](code/src/components/BackgroundWorld.tsx#L80) | Задаёт заголовок и приглашение открыть уголок. |
| [81](code/src/components/BackgroundWorld.tsx#L81) | Открывает блок управления фоном. |
| [82](code/src/components/BackgroundWorld.tsx#L82) | По кнопке берёт следующий индекс. Остаток от деления возвращает к первой теме после последней. |
| [83](code/src/components/BackgroundWorld.tsx#L83) | Переключает тихий режим и сообщает текущее состояние через aria-pressed. |
| [84](code/src/components/BackgroundWorld.tsx#L84) | Показывает название текущих обоев. |
| [85](code/src/components/BackgroundWorld.tsx#L85) | Закрывает блок управления. |
| [86](code/src/components/BackgroundWorld.tsx#L86) | Открывает дополнительную сцену. |
| [87](code/src/components/BackgroundWorld.tsx#L87) | Создаёт декоративный пейзаж, скрытый от средств доступности. |
| [88](code/src/components/BackgroundWorld.tsx#L88) | Начинает движущуюся ленту. |
| [89](code/src/components/BackgroundWorld.tsx#L89) | Создаёт два одинаковых отрезка для непрерывного движения, добавляет символы и остановку. |
| [90](code/src/components/BackgroundWorld.tsx#L90) | Завершает ленту. |
| [91](code/src/components/BackgroundWorld.tsx#L91) | Завершает контейнер пейзажа. |
| [92](code/src/components/BackgroundWorld.tsx#L92) | Рисует декоративную подпись маршрута. |
| [93](code/src/components/BackgroundWorld.tsx#L93) | Открывает блок фоновой совы и добавляет класс реакции при нажатии. |
| [94](code/src/components/BackgroundWorld.tsx#L94) | Отдельная кнопка вызывает реакцию фоновой совы. |
| [95](code/src/components/BackgroundWorld.tsx#L95) | Начинает picture для выбора изображения. |
| [96](code/src/components/BackgroundWorld.tsx#L96) | При уменьшении движения выбирает статичный PNG. |
| [97](code/src/components/BackgroundWorld.tsx#L97) | В тихом режиме использует PNG. В остальных вариантах выбирает GIF по реакции. |
| [98](code/src/components/BackgroundWorld.tsx#L98) | Закрывает picture фоновой совы. |
| [99](code/src/components/BackgroundWorld.tsx#L99) | Добавляет декоративную точку. |
| [100](code/src/components/BackgroundWorld.tsx#L100) | Закрывает кнопку фоновой совы. |
| [101](code/src/components/BackgroundWorld.tsx#L101) | Подписывает персонажа. |
| [102](code/src/components/BackgroundWorld.tsx#L102) | Закрывает его контейнер. |
| [103](code/src/components/BackgroundWorld.tsx#L103) | Выводит реплику во время реакции. |
| [104](code/src/components/BackgroundWorld.tsx#L104) | Создаёт уголок. Класс corner-open появляется при раскрытии. |
| [105](code/src/components/BackgroundWorld.tsx#L105) | Рисует кнопку совы только при открытом уголке. |
| [106](code/src/components/BackgroundWorld.tsx#L106) | Связывает кнопку совы с обработчиком тройного нажатия и задаёт доступное имя. |
| [107](code/src/components/BackgroundWorld.tsx#L107) | Начинает выбор картинки совы под обоями. |
| [108](code/src/components/BackgroundWorld.tsx#L108) | Поддерживает статичную картинку для уменьшения движения. |
| [109](code/src/components/BackgroundWorld.tsx#L109) | Показывает PNG или GIF в зависимости от тихого режима. |
| [110](code/src/components/BackgroundWorld.tsx#L110) | Закрывает picture скрытой совы. |
| [111](code/src/components/BackgroundWorld.tsx#L111) | Закрывает кнопку совы. |
| [112](code/src/components/BackgroundWorld.tsx#L112) | Завершает условную отрисовку совы. |
| [113](code/src/components/BackgroundWorld.tsx#L113) | Рисует сам уголок с подписью «Кто тут?». Передаёт toggleCorner и отражает раскрытие через aria-expanded. |
| [114](code/src/components/BackgroundWorld.tsx#L114) | Пока уголок открыт, выбирает подсказку по числу нажатий. После первого предлагает ещё два, после второго - один. |
| [115](code/src/components/BackgroundWorld.tsx#L115) | Закрывает уголок. |
| [116](code/src/components/BackgroundWorld.tsx#L116) | Завершает дополнительную сцену. |
| [117](code/src/components/BackgroundWorld.tsx#L117) | Завершает раздел «За кулисами». |
| [118](code/src/components/BackgroundWorld.tsx#L118) | Рисует падающий объект в указанной позиции и удаляет состояние после анимации. |
| [119](code/src/components/BackgroundWorld.tsx#L119) | Показывает подпись во время выпадения. |
| [120](code/src/components/BackgroundWorld.tsx#L120) | Вставляет подвал из App. |
| [121](code/src/components/BackgroundWorld.tsx#L121) | Закрывает внешнюю оболочку. |
| [122](code/src/components/BackgroundWorld.tsx#L122) | Закрывает скобки JSX. |
| [123](code/src/components/BackgroundWorld.tsx#L123) | Закрывает блок или выражение, начатое выше. |

## Маршрут в локальном Vite

Файл [vite.config.js](code/vite.config.js).

| Строка | Что она делает |
|---:|---|
| [1](code/vite.config.js#L1) | Подключает преобразование React. |
| [2](code/vite.config.js#L2) | Подключает создание конфигурации Vite и загрузку переменных среды. |
| [3](code/vite.config.js#L3) | Подключает обработку путей через URL. |
| [4](code/vite.config.js#L4) | Импортирует API совы. |
| [5](code/vite.config.js#L5) | Импортирует API копилки. |
| [6](code/vite.config.js#L6) | Импортирует API жалоб и персонажей. |
| [7](code/vite.config.js#L7) | Импортирует основной обработчик НИИ. |
| [8](code/vite.config.js#L8) | Импортирует открытие SQLite. |
| [10](code/vite.config.js#L10) | Начинает конфигурацию с учётом режима запуска. |
| [11](code/vite.config.js#L11) | Читает переменные текущего режима, включая BUREAU_DB_FILE. |
| [12](code/vite.config.js#L12) | Определяет режим прежней лабораторной работы. |
| [13](code/vite.config.js#L13) | Объявляет подключение обработки запросов к серверу. |
| [14](code/vite.config.js#L14) | Готовит переменную для обработчика старой лабораторной. |
| [15](code/vite.config.js#L15) | В режиме lab9 подключает Nest-модуль для копилки. |
| [16](code/vite.config.js#L16) | Вычисляет адрес собранного модуля Nest. |
| [17](code/vite.config.js#L17) | Динамически импортирует фабрику приложения. |
| [18](code/vite.config.js#L18) | Создаёт Nest-приложение с путём к БД и флагом сбоя записи для лабораторной. |
| [19](code/vite.config.js#L19) | Берёт обработчик Express. |
| [20](code/vite.config.js#L20) | Привязывает закрытие Nest к остановке сервера. |
| [21](code/vite.config.js#L21) | Закрывает блок или выражение, начатое выше. |
| [22](code/vite.config.js#L22) | Открывает SQLite по заданному пути или по умолчанию. |
| [23](code/vite.config.js#L23) | Привязывает закрытие соединения к остановке сервера. |
| [24](code/vite.config.js#L24) | Регистрирует промежуточный обработчик HTTP. |
| [25](code/vite.config.js#L25) | Получает путь без строки запроса. |
| [26](code/vite.config.js#L26) | Выделяет обращения к копилке в режиме Nest. |
| [27](code/vite.config.js#L27) | Проверяет origin в этой отдельной ветке. |
| [28](code/vite.config.js#L28) | Ставит HTTP 403 и JSON Content-Type для чужого origin. |
| [29](code/vite.config.js#L29) | Отправляет ошибку. |
| [30](code/vite.config.js#L30) | Завершает обработку отклонённого запроса. |
| [31](code/vite.config.js#L31) | Закрывает проверку origin. |
| [32](code/vite.config.js#L32) | Передаёт запрос обработчику Nest. |
| [33](code/vite.config.js#L33) | Закрывает блок или выражение, начатое выше. |
| [34](code/vite.config.js#L34) | Отмечает путь основного API Бюро. |
| [35](code/vite.config.js#L35) | Отмечает базовый путь и пути карточек НИИ. |
| [36](code/vite.config.js#L36) | Передаёт остальные пути дальше в Vite. Так браузер получает саму страницу /fact-lab и ресурсы. |
| [37](code/vite.config.js#L37) | Готовит буфер тела запроса. |
| [38](code/vite.config.js#L38) | Читает входящие куски тела. |
| [39](code/vite.config.js#L39) | Собирает их в строку. |
| [40](code/vite.config.js#L40) | Проверяет предел длины строки тела. |
| [41](code/vite.config.js#L41) | Формирует HTTP 400 при превышении лимита. |
| [42](code/vite.config.js#L42) | Отправляет сообщение об ошибке. |
| [43](code/vite.config.js#L43) | Завершает обработку слишком длинного тела. |
| [44](code/vite.config.js#L44) | Закрывает условие лимита. |
| [45](code/vite.config.js#L45) | Закрывает чтение тела. |
| [46](code/vite.config.js#L46) | Создаёт стандартный объект Request для общего обработчика. |
| [47](code/vite.config.js#L47) | Копирует метод и заголовки, включая X-Fact-Visitor. |
| [48](code/vite.config.js#L48) | Даёт тело только методам POST, PUT и PATCH. |
| [49](code/vite.config.js#L49) | Закрывает создание Request. |
| [50](code/vite.config.js#L50) | Выбирает обработчик по пути. Для НИИ выбран handleFactLab. |
| [51](code/vite.config.js#L51) | Вызывает обработчик и передаёт локальную БД под именем DB. |
| [52](code/vite.config.js#L52) | Переносит статус и заголовки стандартного Response в ответ Vite. |
| [53](code/vite.config.js#L53) | Отправляет текст тела, включая JSON. |
| [54](code/vite.config.js#L54) | Завершает регистрацию middleware. |
| [55](code/vite.config.js#L55) | Закрывает подключение к серверу. |
| [56](code/vite.config.js#L56) | Возвращает настройки Vite. |
| [57](code/vite.config.js#L57) | Подключает React и тот же обработчик для dev и preview. |
| [58](code/vite.config.js#L58) | Настраивает сокращение @ для каталога src. |
| [59](code/vite.config.js#L59) | Задаёт закрытые от выдачи по HTTP пути, включая локальную БД и файлы среды. |
| [60](code/vite.config.js#L60) | Закрывает настройки. |
| [61](code/vite.config.js#L61) | Закрывает вызов defineConfig. |

## Маршрут на опубликованном сайте

Файл [build-server.mjs](code/scripts/build-server.mjs).

| Строка | Что она делает |
|---:|---|
| [1](code/scripts/build-server.mjs#L1) | Подключает файловые операции сборки. |
| [2](code/scripts/build-server.mjs#L2) | Подключает проверку существования манифеста. |
| [4](code/scripts/build-server.mjs#L4) | Создаёт словарь статических ресурсов. |
| [5](code/scripts/build-server.mjs#L5) | Сопоставляет расширения файлов с типами ответов. В том числе стили и изображения страницы НИИ. |
| [7](code/scripts/build-server.mjs#L7) | Объявляет рекурсивный сбор ресурсов. |
| [8](code/scripts/build-server.mjs#L8) | Перебирает содержимое очередной папки. |
| [9](code/scripts/build-server.mjs#L9) | Пропускает серверную сборку и настройки публикации. |
| [10](code/scripts/build-server.mjs#L10) | Формирует путь к элементу. |
| [11](code/scripts/build-server.mjs#L11) | Для папки продолжает сбор внутри неё. |
| [12](code/scripts/build-server.mjs#L12) | Для файла вычисляет URL-путь, MIME-тип и содержимое в base64. |
| [13](code/scripts/build-server.mjs#L13) | Закрывает блок или выражение, начатое выше. |
| [14](code/scripts/build-server.mjs#L14) | Закрывает блок или выражение, начатое выше. |
| [16](code/scripts/build-server.mjs#L16) | Начинает сбор из dist после Vite. |
| [17](code/scripts/build-server.mjs#L17) | Читает и объединяет серверные обработчики. fact-lab включён в эту сборку. |
| [18](code/scripts/build-server.mjs#L18) | Начинает шаблон исходного текста Worker с серверными функциями. |
| [19](code/scripts/build-server.mjs#L19) | Вставляет в Worker словарь подготовленных ресурсов. |
| [20](code/scripts/build-server.mjs#L20) | Начинает экспорт обработчика платформы. |
| [21](code/scripts/build-server.mjs#L21) | Платформа вызывает fetch с Request и окружением, в котором доступна D1. |
| [22](code/scripts/build-server.mjs#L22) | Извлекает путь запроса. |
| [23](code/scripts/build-server.mjs#L23) | Маршрут к старому API совы. |
| [24](code/scripts/build-server.mjs#L24) | Маршрут к старой копилке. |
| [25](code/scripts/build-server.mjs#L25) | Маршруты основного Бюро. |
| [26](code/scripts/build-server.mjs#L26) | Оба пути API НИИ направляются в тот же handleFactLab, что и локально. |
| [27](code/scripts/build-server.mjs#L27) | Неизвестный маршрут API получает JSON 404. |
| [28](code/scripts/build-server.mjs#L28) | Ищет ресурс. Для пути страницы без расширения возвращает index.html, и дальше адрес разбирает React Router. |
| [29](code/scripts/build-server.mjs#L29) | Для отсутствующего файла возвращает 404. |
| [30](code/scripts/build-server.mjs#L30) | Для HEAD не прикладывает тело. Для остальных ответов декодирует ресурс из base64. |
| [31](code/scripts/build-server.mjs#L31) | Отдаёт статический файл с типом содержимого и политикой кеширования. |
| [32](code/scripts/build-server.mjs#L32) | Закрывает метод fetch. |
| [33](code/scripts/build-server.mjs#L33) | Закрывает экспорт Worker и строку шаблона. |
| [34](code/scripts/build-server.mjs#L34) | Создаёт каталог для итогового Worker. |
| [35](code/scripts/build-server.mjs#L35) | Записывает dist/server/index.js. |
| [36](code/scripts/build-server.mjs#L36) | Проверяет наличие манифеста хостинга. |
| [37](code/scripts/build-server.mjs#L37) | Создаёт место для его копии в dist. |
| [38](code/scripts/build-server.mjs#L38) | Копирует манифест, включая привязку DB. |
| [39](code/scripts/build-server.mjs#L39) | Закрывает блок или выражение, начатое выше. |
| [40](code/scripts/build-server.mjs#L40) | Печатает сообщение о завершении. |

## Оформление и печать карточки

Файл [FactLabPage.css](code/src/pages/FactLabPage.css).

| Строка | Что она делает |
|---:|---|
| [1](code/src/pages/FactLabPage.css#L1) | Ограничивает базовые настройки страницей НИИ. |
| [2](code/src/pages/FactLabPage.css#L2) | Определяет кислотный акцент. |
| [3](code/src/pages/FactLabPage.css#L3) | Определяет розовый акцент. |
| [4](code/src/pages/FactLabPage.css#L4) | Определяет голубой акцент. |
| [5](code/src/pages/FactLabPage.css#L5) | Задаёт цвет рамок под металл. |
| [6](code/src/pages/FactLabPage.css#L6) | Объявляет тёмный тон. В этом файле он не используется через var. |
| [7](code/src/pages/FactLabPage.css#L7) | Задаёт кривую ускорения эффекта печати и кнопок. |
| [8](code/src/pages/FactLabPage.css#L8) | Делает фон минимум высотой с видимый экран. |
| [9](code/src/pages/FactLabPage.css#L9) | Настраивает адаптивные внутренние отступы. |
| [10](code/src/pages/FactLabPage.css#L10) | Задаёт цвет текста. |
| [11](code/src/pages/FactLabPage.css#L11) | Объявляет тёмную схему для нативных элементов. |
| [12](code/src/pages/FactLabPage.css#L12) | Выбирает моноширинный шрифт с межстрочным интервалом. |
| [13](code/src/pages/FactLabPage.css#L13) | Задаёт сплошной фон. |
| [14](code/src/pages/FactLabPage.css#L14) | Накладывают три слоя точек разных цветов и с разными начальными позициями. |
| [15](code/src/pages/FactLabPage.css#L15) | Накладывают три слоя точек разных цветов и с разными начальными позициями. |
| [16](code/src/pages/FactLabPage.css#L16) | Накладывают три слоя точек разных цветов и с разными начальными позициями. |
| [17](code/src/pages/FactLabPage.css#L17) | Даёт слоям разные размеры повторения. |
| [18](code/src/pages/FactLabPage.css#L18) | Закрывает блок или выражение, начатое выше. |
| [19](code/src/pages/FactLabPage.css#L19) | Рисует видимую обводку при клавиатурном фокусе. |
| [20](code/src/pages/FactLabPage.css#L20) | Центрирует оболочку, ограничивает ширину и задаёт рельефную рамку. |
| [21](code/src/pages/FactLabPage.css#L21) | Начинает оформление верхней панели. |
| [22](code/src/pages/FactLabPage.css#L22) | Располагает ссылки по сторонам с возможностью переноса. |
| [23](code/src/pages/FactLabPage.css#L23) | Добавляет упругий горизонтальный отступ и нижнюю рамку. |
| [24](code/src/pages/FactLabPage.css#L24) | Заливает верхнюю панель трёхцветным градиентом. |
| [25](code/src/pages/FactLabPage.css#L25) | Делает надписи жирными. |
| [26](code/src/pages/FactLabPage.css#L26) | Закрывает блок или выражение, начатое выше. |
| [27](code/src/pages/FactLabPage.css#L27) | Настраивает размеры, интервалы и подчёркивание ссылок. |
| [28](code/src/pages/FactLabPage.css#L28) | Рисует числовые индикаторы в верхней панели и заголовке банка. |
| [29](code/src/pages/FactLabPage.css#L29) | Начинает стили шапки НИИ. |
| [30](code/src/pages/FactLabPage.css#L30) | Делит шапку на текст и рисунок. position relative привязывает мобильную позицию совы. |
| [31](code/src/pages/FactLabPage.css#L31) | Задаёт гибкие отступы и расстояние между элементами. |
| [32](code/src/pages/FactLabPage.css#L32) | Добавляет нижнюю рамку и обрезает выступающие детали. |
| [33](code/src/pages/FactLabPage.css#L33) | Накладывают сканлинии поверх наклонного градиента. |
| [34](code/src/pages/FactLabPage.css#L34) | Накладывают сканлинии поверх наклонного градиента. |
| [35](code/src/pages/FactLabPage.css#L35) | Закрывает блок или выражение, начатое выше. |
| [36](code/src/pages/FactLabPage.css#L36) | Начинает оформление названия НИИ. |
| [37](code/src/pages/FactLabPage.css#L37) | Настраивает масштабируемый наклонный жирный заголовок и его цвет. |
| [38](code/src/pages/FactLabPage.css#L38) | Сближает буквы и разрешает перенос длинной строки. |
| [39](code/src/pages/FactLabPage.css#L39) | Добавляет смещённую цветную тень и свечение. |
| [40](code/src/pages/FactLabPage.css#L40) | Закрывает блок или выражение, начатое выше. |
| [41](code/src/pages/FactLabPage.css#L41) | Выделяет часть названия голубым. |
| [42](code/src/pages/FactLabPage.css#L42) | Ограничивает длину строки инструкции. |
| [43](code/src/pages/FactLabPage.css#L43) | Начинает стили декоративной совы. |
| [44](code/src/pages/FactLabPage.css#L44) | Центрирует изображение в квадратной области изменяемого размера. |
| [45](code/src/pages/FactLabPage.css#L45) | Формирует круг и лучи на его фоне. |
| [46](code/src/pages/FactLabPage.css#L46) | Добавляет наружное свечение и внутреннюю тень. |
| [47](code/src/pages/FactLabPage.css#L47) | Наклоняет круг с совой. |
| [48](code/src/pages/FactLabPage.css#L48) | Закрывает блок или выражение, начатое выше. |
| [49](code/src/pages/FactLabPage.css#L49) | Перекрашивает существующий аватар фильтром и добавляет розовую тень. |
| [50](code/src/pages/FactLabPage.css#L50) | Раскладывает терминал и банк в две колонки. Первая шире второй. |
| [51](code/src/pages/FactLabPage.css#L51) | Задаёт рамки и общий фон областей. min-width: 0 позволяет колонкам сжиматься. |
| [52](code/src/pages/FactLabPage.css#L52) | Начинает общее оформление двух подзаголовков. |
| [53](code/src/pages/FactLabPage.css#L53) | Убирает растяжение букв, задаёт отступы и выводит прописные буквы. |
| [54](code/src/pages/FactLabPage.css#L54) | Добавляет голубой текст и рельефную нижнюю границу. |
| [55](code/src/pages/FactLabPage.css#L55) | Закрывает блок или выражение, начатое выше. |
| [56](code/src/pages/FactLabPage.css#L56) | Рисует полосатый фон консоли. |
| [57](code/src/pages/FactLabPage.css#L57) | Делает узкую светящуюся прорезь выдачи. |
| [58](code/src/pages/FactLabPage.css#L58) | Обрезает скрытую часть выезжающей карточки. Минимальная высота сохраняет место под результат. |
| [59](code/src/pages/FactLabPage.css#L59) | Оформляет подпись пустого лотка. |
| [60](code/src/pages/FactLabPage.css#L60) | Начинает оформление карточки. |
| [61](code/src/pages/FactLabPage.css#L61) | Выбирает адаптивные отступы и фон с видом бумаги. |
| [62](code/src/pages/FactLabPage.css#L62) | Добавляет рамку, перфорацию и цветную тень. |
| [63](code/src/pages/FactLabPage.css#L63) | Применяет анимацию на .37 секунды и задаёт сохранение граничных стилей. |
| [64](code/src/pages/FactLabPage.css#L64) | Закрывает блок или выражение, начатое выше. |
| [65](code/src/pages/FactLabPage.css#L65) | Сдвигает карточку из положения выше области видимости на её обычную позицию. |
| [66](code/src/pages/FactLabPage.css#L66) | Раскладывает метаданные карточки с переносом. |
| [67](code/src/pages/FactLabPage.css#L67) | Рисует рамку статуса и задаёт начальный фиолетовый цвет. |
| [68](code/src/pages/FactLabPage.css#L68) | Красит штамп полезной карточки зелёным. |
| [69](code/src/pages/FactLabPage.css#L69) | Красит штамп забракованной карточки красным. |
| [70](code/src/pages/FactLabPage.css#L70) | Делает текст факта заметным и переносит длинные слова. |
| [71](code/src/pages/FactLabPage.css#L71) | Раскладывает кнопки, позволяя им переходить на следующую строку. |
| [72](code/src/pages/FactLabPage.css#L72) | Начинает общие стили кнопок. |
| [73](code/src/pages/FactLabPage.css#L73) | Задаёт минимальную высоту, прямые углы и выпуклую рамку. |
| [74](code/src/pages/FactLabPage.css#L74) | Задаёт яркий фон, читаемый текст и свечение. |
| [75](code/src/pages/FactLabPage.css#L75) | Смягчает изменение цвета и смещение. |
| [76](code/src/pages/FactLabPage.css#L76) | Закрывает блок или выражение, начатое выше. |
| [77](code/src/pages/FactLabPage.css#L77) | Включает белую подсветку под мышью только на устройстве с точным указателем и hover. |
| [78](code/src/pages/FactLabPage.css#L78) | Имитирует вдавленную кнопку при нажатии. |
| [79](code/src/pages/FactLabPage.css#L79) | Снижает яркость отключённой кнопки. |
| [80](code/src/pages/FactLabPage.css#L80) | Задаёт розовый вариант кнопки «Бесполезно». |
| [81](code/src/pages/FactLabPage.css#L81) | Оформляет сообщение об ошибке и перенос его текста. |
| [82](code/src/pages/FactLabPage.css#L82) | Задаёт отдельный фон банка. |
| [83](code/src/pages/FactLabPage.css#L83) | Разводит заголовок и счётчик по краям. |
| [84](code/src/pages/FactLabPage.css#L84) | Задаёт внутренние поля списка и подписи пустого банка. |
| [85](code/src/pages/FactLabPage.css#L85) | Располагает карточки с промежутками и запускает свой CSS-счётчик. |
| [86](code/src/pages/FactLabPage.css#L86) | Начинает оформление элемента банка. |
| [87](code/src/pages/FactLabPage.css#L87) | Добавляет фон, поля и розовый цветной край. |
| [88](code/src/pages/FactLabPage.css#L88) | Переносит длинный текст и увеличивает визуальный счётчик. |
| [89](code/src/pages/FactLabPage.css#L89) | Закрывает блок или выражение, начатое выше. |
| [90](code/src/pages/FactLabPage.css#L90) | Показывает перед карточкой порядковый номер. Это оформление списка, ID записи хранится отдельно. |
| [91](code/src/pages/FactLabPage.css#L91) | Задаёт поля и цвет подвала. |
| [92](code/src/pages/FactLabPage.css#L92) | Подчёркивает ссылку поставщика. |
| [93](code/src/pages/FactLabPage.css#L93) | Начинает правила для экрана не шире 700 пикселей. |
| [94](code/src/pages/FactLabPage.css#L94) | Переставляет банк под терминал. |
| [95](code/src/pages/FactLabPage.css#L95) | Переводит шапку в одну колонку. |
| [96](code/src/pages/FactLabPage.css#L96) | Уменьшает размер названия. |
| [97](code/src/pages/FactLabPage.css#L97) | Оставляет справа место под сову. |
| [98](code/src/pages/FactLabPage.css#L98) | Ставит уменьшенную сову в угол шапки. |
| [99](code/src/pages/FactLabPage.css#L99) | Закрывает блок или выражение, начатое выше. |
| [100](code/src/pages/FactLabPage.css#L100) | Реагирует на системную настройку уменьшения движений. |
| [101](code/src/pages/FactLabPage.css#L101) | Показывает карточку без анимации печати. |
| [102](code/src/pages/FactLabPage.css#L102) | Отключает плавный переход стилей кнопки. |
| [103](code/src/pages/FactLabPage.css#L103) | Закрывает блок или выражение, начатое выше. |

## Стили входа и старого фона

Файл [BackgroundWorld.css](code/src/components/BackgroundWorld.css).

| Строка | Что она делает |
|---:|---|
| [1](code/src/components/BackgroundWorld.css#L1) | Создаёт вертикальную оболочку и отдельный контекст слоёв. |
| [2](code/src/components/BackgroundWorld.css#L2) | Задаёт порядок существующей шапке с классом site-header. |
| [3](code/src/components/BackgroundWorld.css#L3) | Определяет место основного контента. |
| [4](code/src/components/BackgroundWorld.css#L4) | Помещает подвал после содержимого и закулисья. |
| [5](code/src/components/BackgroundWorld.css#L5) | Создаёт фиксированную сетку узора, через которую проходят нажатия. |
| [6](code/src/components/BackgroundWorld.css#L6) | Центрирует и поворачивает символы узора. |
| [7](code/src/components/BackgroundWorld.css#L7) | Даёт чётным символам другой наклон. |
| [8](code/src/components/BackgroundWorld.css#L8) | Задаёт основной цвет макаронной темы. |
| [9](code/src/components/BackgroundWorld.css#L9) | Задаёт основной цвет ковровой темы. |
| [10](code/src/components/BackgroundWorld.css#L10) | Рисует две диагональные сетки ковровой темы. |
| [11](code/src/components/BackgroundWorld.css#L11) | Задаёт основной цвет космической темы. |
| [12](code/src/components/BackgroundWorld.css#L12) | Красит символы космической темы. |
| [13](code/src/components/BackgroundWorld.css#L13) | Настраивает нижнюю секцию, её порядок, границу и отступы. |
| [14](code/src/components/BackgroundWorld.css#L14) | Отделяет заголовок от пояснения. |
| [15](code/src/components/BackgroundWorld.css#L15) | Стилизует текст пояснения. |
| [16](code/src/components/BackgroundWorld.css#L16) | Раскладывает кнопки управления с переносом. |
| [17](code/src/components/BackgroundWorld.css#L17) | Настраивает вид кнопок и минимальный размер. |
| [18](code/src/components/BackgroundWorld.css#L18) | Выделяет кнопку при наведении. |
| [19](code/src/components/BackgroundWorld.css#L19) | Устанавливает размер иконок. |
| [20](code/src/components/BackgroundWorld.css#L20) | Настраивает подпись текущей темы. |
| [21](code/src/components/BackgroundWorld.css#L21) | Задаёт размер и фон сцене. |
| [22](code/src/components/BackgroundWorld.css#L22) | Обрезает проходящий пейзаж по краям сцены. |
| [23](code/src/components/BackgroundWorld.css#L23) | Анимирует ленту в горизонтальном движении. |
| [24](code/src/components/BackgroundWorld.css#L24) | Размещает символы одного участка с равным шагом. |
| [25](code/src/components/BackgroundWorld.css#L25) | Задаёт размер значков и тень. |
| [26](code/src/components/BackgroundWorld.css#L26) | Выделяет четвёртый значок размером и наклоном. |
| [27](code/src/components/BackgroundWorld.css#L27) | Располагает знак остановки и подпись вертикально. |
| [28](code/src/components/BackgroundWorld.css#L28) | Стилизует подпись остановки. |
| [29](code/src/components/BackgroundWorld.css#L29) | Ставит подпись маршрута в нижний угол сцены. |
| [30](code/src/components/BackgroundWorld.css#L30) | Позиционирует отдельную фоновую сову и включает её движение. |
| [31](code/src/components/BackgroundWorld.css#L31) | Объединяет картинку и точку в её кнопке. |
| [32](code/src/components/BackgroundWorld.css#L32) | Устанавливает размер картинки и наклон. |
| [33](code/src/components/BackgroundWorld.css#L33) | Анимирует точку под фоновой совой. |
| [34](code/src/components/BackgroundWorld.css#L34) | Рисует подпись фонового персонажа. |
| [35](code/src/components/BackgroundWorld.css#L35) | При реакции останавливает движения персонажа и точки. |
| [36](code/src/components/BackgroundWorld.css#L36) | Размещает реплику рядом с персонажем. |
| [37](code/src/components/BackgroundWorld.css#L37) | Создаёт область под уголком и задаёт порядок по слоям. |
| [38](code/src/components/BackgroundWorld.css#L38) | Ставит кнопку скрытой совы у нижнего правого края уголка. |
| [39](code/src/components/BackgroundWorld.css#L39) | Нажатие на изображение обрабатывает кнопка, а не сам рисунок. |
| [40](code/src/components/BackgroundWorld.css#L40) | Задаёт базовый размер картинки под уголком. |
| [41](code/src/components/BackgroundWorld.css#L41) | Рисует кнопку-бумагу. Верхний правый угол служит точкой поворота. |
| [42](code/src/components/BackgroundWorld.css#L42) | Рисует декоративный отогнутый край. |
| [43](code/src/components/BackgroundWorld.css#L43) | При corner-open сдвигает, поворачивает и уменьшает бумагу, открывая кнопку совы. |
| [44](code/src/components/BackgroundWorld.css#L44) | Ставит подсказку рядом с уголком. |
| [45](code/src/components/BackgroundWorld.css#L45) | Добавляет анимацию падения предмета поверх страницы. |
| [46](code/src/components/BackgroundWorld.css#L46) | Ставит подпись о падении снизу. |
| [47](code/src/components/BackgroundWorld.css#L47) | Наклоняет элемент с классом owl-animation при падении предмета. |
| [48](code/src/components/BackgroundWorld.css#L48) | Ставит фоновые анимации на паузу в тихом режиме. |
| [49](code/src/components/BackgroundWorld.css#L49) | Задаёт конец движения ленты на половину её ширины. |
| [50](code/src/components/BackgroundWorld.css#L50) | Описывает движение фонового работника туда и обратно. |
| [51](code/src/components/BackgroundWorld.css#L51) | Описывает наклон и перемещение его точки. |
| [52](code/src/components/BackgroundWorld.css#L52) | Доводит падающий предмет за нижнюю границу экрана. |
| [53](code/src/components/BackgroundWorld.css#L53) | Начинает оформление экрана до 700 пикселей. |
| [54](code/src/components/BackgroundWorld.css#L54) | Уменьшает нижний отступ секции. |
| [55](code/src/components/BackgroundWorld.css#L55) | Переносит название обоев на всю строку. |
| [56](code/src/components/BackgroundWorld.css#L56) | Увеличивает высоту сцены для мобильной раскладки. |
| [57](code/src/components/BackgroundWorld.css#L57) | Уплотняет символы пейзажа. |
| [58](code/src/components/BackgroundWorld.css#L58) | Переставляет и уменьшает фонового персонажа, выбирает короткую анимацию. |
| [59](code/src/components/BackgroundWorld.css#L59) | Уменьшает его кнопку и подпись. |
| [60](code/src/components/BackgroundWorld.css#L60) | Уменьшает изображение фонового персонажа. |
| [61](code/src/components/BackgroundWorld.css#L61) | Уменьшает точку. |
| [62](code/src/components/BackgroundWorld.css#L62) | Делает реплику компактной. |
| [63](code/src/components/BackgroundWorld.css#L63) | Ставит подпись остановки ближе к углу. |
| [64](code/src/components/BackgroundWorld.css#L64) | Уменьшает область уголка. |
| [65](code/src/components/BackgroundWorld.css#L65) | Уменьшает сову под уголком. |
| [66](code/src/components/BackgroundWorld.css#L66) | Ставит подсказку ниже уголка. |
| [67](code/src/components/BackgroundWorld.css#L67) | Закрывает блок или выражение, начатое выше. |
| [68](code/src/components/BackgroundWorld.css#L68) | Ограничивает перемещение фоновой совы на мобильном экране. |
| [69](code/src/components/BackgroundWorld.css#L69) | Прячет падение предметов и подпись при уменьшении движений. |

## Unit и интеграционные тесты бэкенда

Файл [fact-lab.test.js](code/tests/fact-lab.test.js).

| Строка | Что она делает |
|---:|---|
| [1](code/tests/fact-lab.test.js#L1) | Импортирует строгие утверждения Node.js. |
| [2](code/tests/fact-lab.test.js#L2) | Импортирует встроенный запускатель тестов. |
| [3](code/tests/fact-lab.test.js#L3) | Импортирует серверные функции, которые проверяются. |
| [4](code/tests/fact-lab.test.js#L4) | Импортирует открытие тестовой БД. |
| [6](code/tests/fact-lab.test.js#L6) | Создаёт постоянный тестовый ответ источника с ID нужного формата. |
| [8](code/tests/fact-lab.test.js#L8) | Начинает unit-тест разбора ответа. |
| [9](code/tests/fact-lab.test.js#L9) | Подставляет строку с пробелами и проверяет их удаление, сохранение текста и ID. |
| [10](code/tests/fact-lab.test.js#L10) | Перебирает отсутствие ответа, пустой объект, плохой ID, пустой текст и превышение длины. |
| [11](code/tests/fact-lab.test.js#L11) | Для каждого случая ожидает null. |
| [12](code/tests/fact-lab.test.js#L12) | Закрывает блок или выражение, начатое выше. |
| [13](code/tests/fact-lab.test.js#L13) | Закрывает блок или выражение, начатое выше. |
| [15](code/tests/fact-lab.test.js#L15) | Начинает отдельный unit-тест вердикта. |
| [16](code/tests/fact-lab.test.js#L16) | Подтверждает принятие useful. |
| [17](code/tests/fact-lab.test.js#L17) | Подтверждает принятие useless. |
| [18](code/tests/fact-lab.test.js#L18) | Проверяет отсутствие и неверные значения вердикта. |
| [19](code/tests/fact-lab.test.js#L19) | Закрывает блок или выражение, начатое выше. |
| [21](code/tests/fact-lab.test.js#L21) | Объявляет подготовку интеграционных тестов. |
| [22](code/tests/fact-lab.test.js#L22) | Открывает SQLite в памяти. |
| [23](code/tests/fact-lab.test.js#L23) | Закрывает её после теста, даже если проверка упала. |
| [24](code/tests/fact-lab.test.js#L24) | Создаёт UUID текущего посетителя теста. |
| [25](code/tests/fact-lab.test.js#L25) | Подменяет сеть функцией с фиксированным JSON. |
| [26](code/tests/fact-lab.test.js#L26) | Готовит вызов HTTP-обработчика с параметрами метода, пути, тела и настроек. |
| [27](code/tests/fact-lab.test.js#L27) | Создаёт объект Request на тестовый адрес. |
| [28](code/tests/fact-lab.test.js#L28) | Передаёт метод. |
| [29](code/tests/fact-lab.test.js#L29) | Передаёт UUID. Для проверки изоляции можно подставить другой. |
| [30](code/tests/fact-lab.test.js#L30) | Кодирует тело в JSON только при наличии тела. |
| [31](code/tests/fact-lab.test.js#L31) | Завершает создание запроса. |
| [32](code/tests/fact-lab.test.js#L32) | Передаёт настоящую SQLite в окружение обработчика. |
| [33](code/tests/fact-lab.test.js#L33) | Использует обычную заглушку источника или заданную тестом. |
| [34](code/tests/fact-lab.test.js#L34) | Завершает вызов handleFactLab. |
| [35](code/tests/fact-lab.test.js#L35) | Возвращает функцию запроса в тест. |
| [36](code/tests/fact-lab.test.js#L36) | Закрывает блок или выражение, начатое выше. |
| [38](code/tests/fact-lab.test.js#L38) | Начинает проверку хранения и защиты от повторных операций. |
| [39](code/tests/fact-lab.test.js#L39) | Подготавливает отдельную БД и запросы. |
| [40](code/tests/fact-lab.test.js#L40) | Подтверждает пустое состояние до выдачи. |
| [41](code/tests/fact-lab.test.js#L41) | Запускает два POST параллельно. |
| [42](code/tests/fact-lab.test.js#L42) | Проверяет, что одна выдача создала запись с 201, а другая вернула имеющуюся с 200. |
| [43](code/tests/fact-lab.test.js#L43) | Читает карточку из первого ответа. |
| [44](code/tests/fact-lab.test.js#L44) | Убеждается, что второй ответ содержит ту же карточку. |
| [45](code/tests/fact-lab.test.js#L45) | Сверяет текст с фикстурой. |
| [46](code/tests/fact-lab.test.js#L46) | Готовит UUID другого посетителя. |
| [47](code/tests/fact-lab.test.js#L47) | Для попытки изменить чужую запись ожидает 404. |
| [48](code/tests/fact-lab.test.js#L48) | Оценивает карточку полезной от её посетителя. |
| [49](code/tests/fact-lab.test.js#L49) | Проверяет HTTP 200. |
| [50](code/tests/fact-lab.test.js#L50) | Проверяет появление в банке с вердиктом useful. |
| [51](code/tests/fact-lab.test.js#L51) | Проверяет HTTP 409 при повторной попытке проголосовать по этой же карточке. |
| [53](code/tests/fact-lab.test.js#L53) | Выдаёт следующую карточку после завершения первой. |
| [54](code/tests/fact-lab.test.js#L54) | Сверяет различие ID. |
| [55](code/tests/fact-lab.test.js#L55) | Проверяет HTTP 400 для неизвестной оценки pending. |
| [56](code/tests/fact-lab.test.js#L56) | Вторую карточку оценивает бесполезной и ждёт 200. |
| [57](code/tests/fact-lab.test.js#L57) | Повторно читает состояние через GET. |
| [58](code/tests/fact-lab.test.js#L58) | Проверяет, что текущий факт имеет вердикт useless. |
| [59](code/tests/fact-lab.test.js#L59) | Проверяет, что в банке осталась только первая карточка. |
| [60](code/tests/fact-lab.test.js#L60) | У другого UUID ожидает пустое состояние. |
| [61](code/tests/fact-lab.test.js#L61) | Закрывает блок или выражение, начатое выше. |
| [63](code/tests/fact-lab.test.js#L63) | Начинает проверку отказа внешнего источника. |
| [64](code/tests/fact-lab.test.js#L64) | Готовит обычную тестовую БД. |
| [65](code/tests/fact-lab.test.js#L65) | Подменяет источник функцией, которая выбрасывает ошибку. |
| [66](code/tests/fact-lab.test.js#L66) | Проверяет HTTP 502 на POST. |
| [67](code/tests/fact-lab.test.js#L67) | Проверяет, что GET по-прежнему возвращает пустое состояние. |
| [68](code/tests/fact-lab.test.js#L68) | Закрывает блок или выражение, начатое выше. |

## Unit-тесты фронтенда

Файл [fact-card.test.ts](code/tests/fact-card.test.ts).

| Строка | Что она делает |
|---:|---|
| [1](code/tests/fact-card.test.ts#L1) | Импортирует функцию отображения статуса. |
| [3](code/tests/fact-card.test.ts#L3) | Начинает тест карточки до голосования. |
| [4](code/tests/fact-card.test.ts#L4) | Сверяет подпись «На экспертизе» и разрешение голосования для null. |
| [5](code/tests/fact-card.test.ts#L5) | Закрывает блок или выражение, начатое выше. |
| [7](code/tests/fact-card.test.ts#L7) | Начинает проверку состояний после оценки. |
| [8](code/tests/fact-card.test.ts#L8) | Сверяет «В банке» и выключение голосования у полезной карточки. |
| [9](code/tests/fact-card.test.ts#L9) | Сверяет «Забраковано» и выключение голосования у бесполезной карточки. |
| [10](code/tests/fact-card.test.ts#L10) | Закрывает блок или выражение, начатое выше. |

## Проверки в браузере

Файл [fact-lab.spec.ts](code/e2e/fact-lab.spec.ts).

| Строка | Что она делает |
|---:|---|
| [1](code/e2e/fact-lab.spec.ts#L1) | Импортирует Playwright и утверждения для проверки браузера. |
| [2](code/e2e/fact-lab.spec.ts#L2) | Импортирует тип карточки для тестовых данных. |
| [4](code/e2e/fact-lab.spec.ts#L4) | Описывает сценарий входа, двух вердиктов и восстановления банка. |
| [5](code/e2e/fact-lab.spec.ts#L5) | Снижает движение для стабильности теста. |
| [6](code/e2e/fact-lab.spec.ts#L6) | Подменяет запрос старого API совы на главной. |
| [7](code/e2e/fact-lab.spec.ts#L7) | Подменяет внешний ответ старой страницы про Канье. |
| [8](code/e2e/fact-lab.spec.ts#L8) | Начинает с пустого текущего факта. |
| [9](code/e2e/fact-lab.spec.ts#L9) | Создаёт пустой тестовый банк. |
| [10](code/e2e/fact-lab.spec.ts#L10) | Задаёт два предсказуемых факта. |
| [11](code/e2e/fact-lab.spec.ts#L11) | Объявляет список UUID, которые присылает браузер. |
| [12](code/e2e/fact-lab.spec.ts#L12) | Ставит номер следующего тестового факта на ноль. |
| [13](code/e2e/fact-lab.spec.ts#L13) | Перехватывает HTTP-запросы НИИ на уровне браузера. |
| [14](code/e2e/fact-lab.spec.ts#L14) | Берёт исходный запрос. |
| [15](code/e2e/fact-lab.spec.ts#L15) | Определяет его HTTP-метод. |
| [16](code/e2e/fact-lab.spec.ts#L16) | Сохраняет значение заголовка посетителя для проверки после перезагрузки. |
| [17](code/e2e/fact-lab.spec.ts#L17) | Выбирает ветку POST для выдачи. |
| [18](code/e2e/fact-lab.spec.ts#L18) | Берёт индекс очередной фикстуры и увеличивает счётчик. |
| [19](code/e2e/fact-lab.spec.ts#L19) | Создаёт тестовую карточку с пустым вердиктом. Это тестовый ID, реальная серверная проверка UUID здесь не участвует. |
| [20](code/e2e/fact-lab.spec.ts#L20) | Для PATCH с текущей карточкой выбирает ветку оценки. |
| [21](code/e2e/fact-lab.spec.ts#L21) | Копирует карточку и меняет её вердикт из JSON-тела запроса. |
| [22](code/e2e/fact-lab.spec.ts#L22) | Добавляет в тестовый банк только useful. |
| [23](code/e2e/fact-lab.spec.ts#L23) | Закрывает блок или выражение, начатое выше. |
| [24](code/e2e/fact-lab.spec.ts#L24) | Возвращает управляемый JSON. Для выдачи 201, для чтения и оценки 200. |
| [25](code/e2e/fact-lab.spec.ts#L25) | Закрывает блок или выражение, начатое выше. |
| [27](code/e2e/fact-lab.spec.ts#L27) | Открывает главную страницу. |
| [28](code/e2e/fact-lab.spec.ts#L28) | Находит кнопку уголка по доступному имени и нажимает. |
| [29](code/e2e/fact-lab.spec.ts#L29) | Создаёт локатор именно скрытой совы. |
| [30](code/e2e/fact-lab.spec.ts#L30) | Делает первое нажатие. |
| [31](code/e2e/fact-lab.spec.ts#L31) | Делает второе нажатие. |
| [32](code/e2e/fact-lab.spec.ts#L32) | Проверяет, что после двух кликов адрес ещё не /fact-lab. |
| [33](code/e2e/fact-lab.spec.ts#L33) | Нажимает третий раз. |
| [34](code/e2e/fact-lab.spec.ts#L34) | Проверяет переход к терминалу. |
| [35](code/e2e/fact-lab.spec.ts#L35) | Находит карточку по роли и имени. |
| [36](code/e2e/fact-lab.spec.ts#L36) | Находит список сохранённых фактов. |
| [37](code/e2e/fact-lab.spec.ts#L37) | Нажимает первоначальную выдачу. |
| [38](code/e2e/fact-lab.spec.ts#L38) | Проверяет состояние «На экспертизе». |
| [39](code/e2e/fact-lab.spec.ts#L39) | Голосует за полезность. |
| [40](code/e2e/fact-lab.spec.ts#L40) | Проверяет штамп «В банке». |
| [41](code/e2e/fact-lab.spec.ts#L41) | Сверяет текст первой карточки в банке. |
| [42](code/e2e/fact-lab.spec.ts#L42) | Выдаёт второй факт. |
| [43](code/e2e/fact-lab.spec.ts#L43) | Голосует «Бесполезно». |
| [44](code/e2e/fact-lab.spec.ts#L44) | Проверяет штамп «Забраковано». |
| [45](code/e2e/fact-lab.spec.ts#L45) | Перезагружает страницу. Перехваченные данные по-прежнему хранятся в тестовом процессе. |
| [46](code/e2e/fact-lab.spec.ts#L46) | Проверяет восстановление второго текущего факта. |
| [47](code/e2e/fact-lab.spec.ts#L47) | Проверяет, что в списке остался только первый факт. |
| [48](code/e2e/fact-lab.spec.ts#L48) | Проверяет, что первая отправленная метка похожа по формату на UUID. |
| [49](code/e2e/fact-lab.spec.ts#L49) | Проверяет, что все обращения использовали один ID, включая запрос после перезагрузки. |
| [50](code/e2e/fact-lab.spec.ts#L50) | Закрывает блок или выражение, начатое выше. |
| [52](code/e2e/fact-lab.spec.ts#L52) | Начинает второй сценарий - сбой и ручной повтор. |
| [53](code/e2e/fact-lab.spec.ts#L53) | Считает попытки выдачи. |
| [54](code/e2e/fact-lab.spec.ts#L54) | Перехватывает запросы к базовому маршруту. |
| [55](code/e2e/fact-lab.spec.ts#L55) | Для GET даёт пустое состояние. |
| [56](code/e2e/fact-lab.spec.ts#L56) | При первой выдаче возвращает HTTP 502 с заранее заданной ошибкой. |
| [57](code/e2e/fact-lab.spec.ts#L57) | При второй выдаче возвращает тестовую карточку с HTTP 201. |
| [58](code/e2e/fact-lab.spec.ts#L58) | Закрывает блок или выражение, начатое выше. |
| [59](code/e2e/fact-lab.spec.ts#L59) | Открывает терминал напрямую. |
| [60](code/e2e/fact-lab.spec.ts#L60) | Находит кнопку выдачи. |
| [61](code/e2e/fact-lab.spec.ts#L61) | Делает запрос, который должен завершиться ошибкой. |
| [62](code/e2e/fact-lab.spec.ts#L62) | Проверяет сообщение интерфейса с ролью alert. |
| [63](code/e2e/fact-lab.spec.ts#L63) | Нажимает выдачу снова. |
| [64](code/e2e/fact-lab.spec.ts#L64) | Проверяет появление карточки с текстом успешной попытки. |
| [65](code/e2e/fact-lab.spec.ts#L65) | Закрывает блок или выражение, начатое выше. |
