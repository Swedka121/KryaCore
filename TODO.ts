// ============================================================================
// TODO: ARCHITECTURE REFATORING - FLEXIBLE PHASED PLUGIN SYSTEM
// ============================================================================

// TODO: [Phase 1: Foundation & Types]
// 1.1. Створити Enum `LifecyclePhase` { MOUNTING, REACTING, RUN, UNMOUNTING }
// 1.2. Реалізувати клас `Hook<TArgs>` (tap, callParallel, callWaterfall)
// 1.3. Створити `VirtualFileSystem` (VFS) в `PluginContext` для запобігання конфліктам запису у файли

// TODO: [Phase 2: Plugin Lifecycle Refactoring]
// 2.1. Оновити базовий клас `Plugin`:
//      - Прибрати жорсткі методи preAnalyse/analyse/afterAnalyse
//      - Додати єдину точку входу `register(ctx: PluginContext)`
// 2.2. Налаштувати обмеження фаз у `PluginContext`:
//      - MOUNTING:  Дозволити ТІЛЬКИ `ctx.createHook()`
//      - REACTING:  Дозволити ТІЛЬКИ `ctx.subscribeToHook()` / `hook.tap()`
//      - RUN:       Дозволити ТІЛЬКИ `hook.call()` / читання з VFS
//      - UNMOUNTING: Дозволити очищення ресурсів та відписники

// TODO: [Phase 3: PluginManager Execution Pipeline]
// 3.1. Зробити фазу `MOUNTING` синхронною (реєстрація всіх хуків)
// 3.2. Зробити фазу `REACTING` синхронною (зв'язування хуків між плагінами)
// 3.3. Реалізувати асинхронну фазу `RUN`:
//      - Запустити виконання плагінів паралельно через `Promise.all()`
// 3.4. Реалізувати фазу `UNMOUNTING`:
//      - Атомарний запис змінених файлів із VFS на диск
//      - Очищення пам'яті та закриття файлових хендлерів

// TODO: [Phase 4: Safety & DX]
// 4.1. Додати захист стейту: зробити об'єкти в хуках Readonly або заморозити через Proxy
// 4.2. Додати валідацію та обробку помилок з чітким вказуванням фази, де виникла проблема
// ============================================================================
