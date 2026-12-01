# MarkovWirth

**Streaming structural indexing engine based on Wirth-style finite-state automata and Markov normal algorithms.**

**Движок потокового структурного индексирования на основе конечных автоматов Вирта и нормальных алгоритмов Маркова.**

---

## English

### About the project

MarkovWirth is an experimental engineering and computer science project exploring efficient stream processing through finite-state computation, structural indexing, and explicit memory ownership.

Unlike conventional parsers, MarkovWirth does not require immediate conversion of incoming bytes into strings or language-specific objects. Instead, it constructs a structural index tape describing the location and boundaries of data within memory.

CSV is the first practical application of this architecture.

### Architecture

```text
         Stream Sources
                │
                ▼
        Cassette Protocol
                │
                ▼
       Wirth–Markov Automata
                │
                ▼
     Raw Bytes + Structural Tape
                │
                ▼
         Consumer Adapters
```

- **Source** — acquisition of incoming bytes.
- **Cassette** — shared memory, synchronization, ownership and flow control.
- **Wirth automaton** — structural recognition.
- **Markov engine** — recognition of escaped sequences through ordered rewriting rules.
- **Structural tape** — compact representation of data boundaries.
- **Consumer** — interpretation and further processing of indexed data.

### Engineering principles

- Byte-oriented computational core.
- Finite and explicitly controlled memory regions.
- Zero-copy processing wherever possible.
- Separation of computation, transport and representation.
- Explicit memory ownership and lifetime contracts.
- Independence from input fragmentation.
- Materialization only when required by the consumer.
- Experimental verification before optimization.

### Research directions

MarkovWirth combines practical software engineering with research into:

- Finite-state computation and normal Markov algorithms.
- Composition of specialized computational automata.
- Streaming computation and structural data representation.
- Concurrent execution and shared-memory protocols.
- Memory allocation, cache behavior and runtime overhead.
- Formal invariants and experimental verification.

### Development status

The project currently includes:

- A byte-oriented streaming CSV parser.
- A structural index tape.
- A shared-memory cassette protocol.
- Worker-based execution using `SharedArrayBuffer` and `Atomics`.
- An asynchronous generator.
- A Node.js `Readable` adapter under active development.
- Explicit `OWNED` and `BORROWED` memory contracts.

### Roadmap

- Complete and verify the Reader implementation.
- Extract the cassette protocol into an independent module.
- Separate stream sources from computational workers.
- Introduce TCP, HTTP and memory-based sources.
- Investigate additional structural formats, including JSON.
- Develop serialization and storage adapters.
- Establish reproducible performance and memory benchmarks.

### Documentation

- [Architecture Decision Records](docs/adr/)
- [GitHub Issues](../../issues)
- [Project Wiki](../../wiki)

---

## Русский

### О проекте

MarkovWirth — экспериментальный инженерный и научно-исследовательский проект, посвящённый эффективной обработке потоков данных посредством конечных автоматов, структурного индексирования и явного управления владением памятью.

В отличие от традиционных парсеров, MarkovWirth не требует немедленного преобразования входящих байтов в строки или объекты языка программирования. Вместо этого строится структурная индексная лента, описывающая расположение и границы данных в памяти.

CSV является первым практическим применением данной архитектуры.

### Архитектура

```text
       Источники потоков
                │
                ▼
      Кассетный протокол
                │
                ▼
     Автоматы Вирта–Маркова
                │
                ▼
  Сырые байты + структурная лента
                │
                ▼
      Адаптеры потребителей
```

- **Source** — получение входящих байтов.
- **Cassette** — общая память, синхронизация, владение и управление потоком.
- **Wirth automaton** — структурное распознавание.
- **Markov engine** — распознавание экранированных последовательностей посредством упорядоченных правил переписывания.
- **Structural tape** — компактное представление границ данных.
- **Consumer** — интерпретация и дальнейшая обработка индексированных данных.

### Инженерные принципы

- Работа вычислительного ядра непосредственно с байтами.
- Конечные и явно контролируемые области памяти.
- Минимизация копирования данных.
- Разделение вычислений, транспорта и представления.
- Явные контракты владения и времени жизни памяти.
- Независимость от фрагментации входного потока.
- Материализация данных только по необходимости.
- Экспериментальная проверка перед оптимизацией.

### Научно-исследовательские направления

Проект объединяет практическую разработку с исследованием следующих областей:

- Конечные автоматы и нормальные алгоритмы Маркова.
- Композиция специализированных вычислительных автоматов.
- Потоковые вычисления и структурное представление данных.
- Конкурентное исполнение и протоколы общей памяти.
- Аллокации, поведение процессорного кэша и накладные расходы среды исполнения.
- Формальные инварианты и экспериментальная верификация.

### Текущее состояние

В проекте реализованы:

- Потоковый побайтовый CSV-парсер.
- Структурная индексная лента.
- Кассетный протокол обмена через общую память.
- Исполнение в Worker с использованием `SharedArrayBuffer` и `Atomics`.
- Асинхронный генератор.
- Адаптер Node.js `Readable`, находящийся в разработке.
- Явные контракты памяти `OWNED` и `BORROWED`.

### Перспективы развития

- Завершение и верификация Reader.
- Выделение кассетного протокола в независимый модуль.
- Отделение источников потоков от вычислительных Worker.
- Подключение TCP, HTTP и источников в памяти.
- Исследование других структурных форматов, включая JSON.
- Разработка адаптеров сериализации и хранения.
- Воспроизводимые эксперименты по производительности и потреблению памяти.

### Документация

- [Инженерные решения — ADR](docs/adr/)
- [Задачи проекта — Issues](../../issues)
- [База знаний — Wiki](../../wiki)

---

**MarkovWirth — structural recognition without unnecessary materialization.**

**MarkovWirth — структурное распознавание без избыточной материализации данных.**
